import { CodeError } from "./code-error";
import { readTokens, type Token } from "./lexer";
import type {
  Capture,
  Declarator,
  Expression,
  FunctionDefinition,
  NumberKind,
  Parameter,
  SequenceKind,
  Statement,
  StructDefinition,
  Type,
} from "./syntax";

const NUMBER_TYPES = new Set(["bool", "char", "int", "unsigned", "signed", "long", "size_t", "float", "double"]);
const SEQUENCE_TYPES = new Set<string>([
  "vector", "array", "deque", "list", "stack", "queue", "priority_queue",
  "set", "multiset", "map", "unordered_set", "unordered_map",
]);
const OTHER_TYPES = new Set(["void", "auto", "string", "pair", "function", "less", "greater", "decltype"]);

/** Real C++ that this app leaves out, with what to do instead. */
const UNSUPPORTED: Record<string, string> = {
  template: "Templates of your own aren't supported here. Write the function for one type.",
  class: "`class` isn't supported here. Use `struct`.",
  union: "`union` isn't supported here.",
  enum: "`enum` isn't supported here. Use `const int`.",
  try: "Exceptions aren't supported here.",
  throw: "Exceptions aren't supported here.",
  goto: "`goto` isn't supported here. Use a loop.",
  short: "`short` isn't supported here. Use `int`.",
  virtual: "Inheritance isn't supported here.",
  namespace: "Namespaces of your own aren't supported here.",
  static: "`static` isn't supported here. Declare the variable outside the function.",
  sizeof: "`sizeof` isn't supported here. Containers know their `size()`.",
  cin: "Nobody types input here. Put the value straight into the variable.",
  printf: "`printf` isn't supported here. Use `cout`.",
  scanf: "Nobody types input here. Put the value straight into the variable.",
  malloc: "`malloc` isn't supported here. Use `new`.",
  free: "`free` isn't supported here. Use `delete`.",
  forward_list: "`forward_list` isn't supported here. Use `list`.",
  tuple: "`tuple` isn't supported here. Use a `struct`.",
  unique_ptr: "Smart pointers aren't supported here. Use a plain pointer.",
  shared_ptr: "Smart pointers aren't supported here. Use a plain pointer.",
  bitset: "`bitset` isn't supported here. Use `vector<bool>`.",
  rand: "Random numbers aren't supported here, so code gives the same result every time.",
};

/** Words with a meaning of their own, so nothing else can be called that. */
const KEYWORDS = new Set([
  "if", "else", "while", "do", "for", "switch", "case", "default", "return", "break", "continue",
  "struct", "new", "delete", "const", "auto", "true", "false", "nullptr", "this", "using", "typedef",
  "operator", "void", ...NUMBER_TYPES,
].filter((word) => word !== "size_t"));

const BINARY_LEVELS = [
  ["||"], ["&&"], ["|"], ["^"], ["&"], ["==", "!="], ["<", ">", "<=", ">="], ["<<", ">>"],
  ["+", "-"], ["*", "/", "%"],
];
const ASSIGNMENTS = new Set(["=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>="]);

export type KnownTypes = { structs: Iterable<string>; aliases: ReadonlyMap<string, Type> };

/** Names of types can come from code that ran earlier, so the caller passes them in. */
export function parseCode(code: string, source: number, known: KnownTypes) {
  const parser = new Parser(readTokens(code), source, new Set(known.structs), new Map(known.aliases));
  const statements = parser.parseAll();
  return { statements, aliases: parser.aliases };
}

class Parser {
  private position = 0;

  constructor(
    private tokens: Token[],
    private readonly source: number,
    private structs: Set<string>,
    readonly aliases: Map<string, Type>,
  ) {}

  parseAll(): Statement[] {
    const statements: Statement[] = [];
    while (this.current.kind !== "end") statements.push(this.parseStatement(true));
    return statements;
  }

  // Tokens

  private get current(): Token {
    return this.tokens[this.position];
  }

  private peek(offset = 1): Token {
    return this.tokens[Math.min(this.position + offset, this.tokens.length - 1)];
  }

  /** Text in quotes can look like a symbol, so the kind counts too. */
  private is(text: string, token = this.current): boolean {
    return token.text === text && (token.kind === "symbol" || token.kind === "name");
  }

  private accept(text: string): boolean {
    if (!this.is(text)) return false;
    this.position += 1;
    return true;
  }

  private expect(text: string, place: string): void {
    if (this.accept(text)) return;
    // A forgotten semicolon belongs to the line before.
    const line = text === ";" && this.position > 0 ? this.peek(-1).line : this.current.line;
    throw new CodeError(`\`${text}\` is missing ${place}.`, line, this.current.kind === "end");
  }

  private fail(message: string, line = this.current.line): never {
    throw new CodeError(message, line, this.current.kind === "end");
  }

  private expectName(what: string): string {
    const { kind, text } = this.current;
    if (kind !== "name") this.fail(`${what} needs a name here.`);
    if (UNSUPPORTED[text] && text !== "free") this.fail(UNSUPPORTED[text]);
    if (KEYWORDS.has(text)) this.fail(`\`${text}\` means something else in C++, so it can't be a name.`);
    this.position += 1;
    return text;
  }

  private skipStd(): void {
    while (this.is("std") && this.is("::", this.peek())) this.position += 2;
  }

  // Types

  private startsType(): boolean {
    let offset = 0;
    while (this.is("std", this.peek(offset)) && this.is("::", this.peek(offset + 1))) offset += 2;
    const { kind, text } = this.peek(offset);
    if (kind !== "name") return false;
    if (text === "const" || NUMBER_TYPES.has(text)) return true;
    if (this.is("::", this.peek(offset + 1))) return false;
    if (SEQUENCE_TYPES.has(text)) return this.is("<", this.peek(offset + 1));
    return OTHER_TYPES.has(text) || this.structs.has(text) || this.aliases.has(text);
  }

  /** Reads a type without `*` and `&`, which belong to each name after it. */
  private parseBaseType(): { type: Type; isConst: boolean } {
    let isConst = this.accept("const");
    const type = this.parseTypeName();
    if (this.accept("const")) isConst = true;
    return { type, isConst };
  }

  private parseTypeName(): Type {
    this.skipStd();
    const { text, kind } = this.current;
    if (kind !== "name") this.fail("A type is missing here.");
    if (UNSUPPORTED[text]) this.fail(UNSUPPORTED[text]);
    if (NUMBER_TYPES.has(text)) return { kind: this.parseNumberType() };
    this.position += 1;

    if (text === "void" || text === "auto") return { kind: text };
    if (text === "string") return this.parseIteratorOf(STRING);
    if (this.aliases.has(text)) return this.parseIteratorOf(this.aliases.get(text)!);
    if (this.structs.has(text)) return { kind: "struct", name: text };
    if (text === "decltype") {
      this.expect("(", "after `decltype`");
      const name = this.expectName("`decltype`");
      this.expect(")", "after the name");
      return { kind: "type-of", name };
    }
    if (text === "less" || text === "greater") {
      this.expect("<", `after \`${text}\``);
      const of = this.is(">") || this.is(">>") ? undefined : this.parseFullType();
      this.closeAngle();
      return { kind: "order", name: text, of };
    }
    if (text === "function") {
      this.expect("<", "after `function`");
      const result = this.parseFullType();
      const parameters: Type[] = [];
      this.expect("(", "after the result type");
      while (!this.is(")")) {
        parameters.push(this.parseFullType());
        this.accept("&");
        if (this.current.kind === "name" && !this.startsType()) this.position += 1;
        if (!this.accept(",")) break;
      }
      this.expect(")", "after the parameters");
      this.closeAngle();
      return { kind: "function", parameters, result };
    }
    if (text === "pair") {
      const [first, second] = this.parseTypeArguments(text, 2);
      return { kind: "pair", first, second };
    }
    if (SEQUENCE_TYPES.has(text)) return this.parseSequenceType(text as SequenceKind);
    return this.fail(`\`${text}\` isn't a type that this app knows.`, this.peek(-1).line);
  }

  private parseSequenceType(kind: SequenceKind): Type {
    if (kind === "array") {
      this.expect("<", "after `array`");
      const element = this.parseFullType();
      this.expect(",", "between the type and the size");
      const length = this.parseBinary(BINARY_LEVELS.length - 3);
      this.closeAngle();
      return { kind, element, length };
    }
    if (kind === "map" || kind === "unordered_map") {
      const [first, second, comparator] = this.parseTypeArguments(kind, 2, kind === "map" ? 3 : 2);
      return this.parseIteratorOf({ kind, element: { kind: "pair", first, second }, comparator });
    }
    if (kind === "priority_queue") {
      const [element, , comparator] = this.parseTypeArguments(kind, 1, 3);
      return { kind, element, comparator };
    }
    const canCompare = kind === "set" || kind === "multiset";
    const [element, comparator] = this.parseTypeArguments(kind, 1, canCompare ? 2 : 1);
    return this.parseIteratorOf({ kind, element, comparator });
  }

  private parseIteratorOf(container: Type): Type {
    if (!this.is("::")) return container;
    const name = this.peek().text;
    if (name === "size_type") {
      this.position += 2;
      return { kind: "size_t" };
    }
    if (name !== "iterator" && name !== "const_iterator") return container;
    this.position += 2;
    return { kind: "iterator", container };
  }

  private parseTypeArguments(name: string, least: number, most = least): Type[] {
    this.expect("<", `after \`${name}\``);
    const types = [this.parseFullType()];
    while (this.accept(",")) types.push(this.parseFullType());
    this.closeAngle();
    if (types.length < least || types.length > most) {
      this.fail(`\`${name}\` can't have ${types.length} types between \`<\` and \`>\`.`, this.peek(-1).line);
    }
    return types;
  }

  /** `vector<vector<int>>` ends with one `>>` that closes two brackets. */
  private closeAngle(): void {
    if (this.is(">>")) {
      this.tokens[this.position] = { ...this.current, text: ">" };
      return;
    }
    this.expect(">", "after the type");
  }

  private parseNumberType(): NumberKind {
    const words: string[] = [];
    while (NUMBER_TYPES.has(this.current.text) && this.current.kind === "name") {
      words.push(this.current.text);
      this.position += 1;
    }
    const isUnsigned = words.includes("unsigned");
    const longCount = words.filter((word) => word === "long").length;
    const rest = words.filter((word) => !["unsigned", "signed", "long"].includes(word));
    if (rest.length > 1) this.fail(`\`${words.join(" ")}\` isn't a type.`);
    if (longCount > 0) {
      if (rest[0] && rest[0] !== "int") this.fail(`\`${words.join(" ")}\` isn't supported here.`);
      return isUnsigned ? "size_t" : "long long";
    }
    if (isUnsigned) {
      if (rest[0] && rest[0] !== "int") this.fail(`\`${words.join(" ")}\` isn't supported here.`);
      return "unsigned";
    }
    return (rest[0] ?? "int") as NumberKind;
  }

  /** A whole type, like the ones between `<` and `>`. */
  private parseFullType(): Type {
    let { type } = this.parseBaseType();
    while (this.accept("*")) type = { kind: "pointer", to: type };
    return type;
  }

  // Statements

  private parseStatement(isTopLevel = false): Statement {
    const { line, kind, text } = this.current;
    if (kind === "name" && UNSUPPORTED[text] && !this.structs.has(text)) this.fail(UNSUPPORTED[text]);

    if (this.accept(";")) return { kind: "empty", line };
    if (this.is("{")) return this.parseBlock();
    if (kind === "name") {
      switch (text) {
        case "using":
        case "typedef":
          return this.parseAlias();
        case "struct":
          return this.parseStruct(isTopLevel);
        case "if":
          return this.parseIf();
        case "while": {
          this.position += 1;
          const condition = this.parseCondition("while");
          return { kind: "while", condition, body: this.parseBody("while"), line };
        }
        case "do": {
          this.position += 1;
          const body = this.parseStatement();
          this.expect("while", "after the body of `do`");
          const condition = this.parseCondition("while");
          this.expect(";", "after `while (…)`");
          return { kind: "do", condition, body, line };
        }
        case "for":
          return this.parseFor();
        case "switch":
          return this.parseSwitch();
        case "return": {
          this.position += 1;
          const value = this.is(";") ? undefined : this.parseInitialValue();
          this.expect(";", "at the end of this line");
          return { kind: "return", value, line };
        }
        case "break":
        case "continue":
          this.position += 1;
          this.expect(";", "at the end of this line");
          return { kind: text, line };
        case "delete": {
          this.position += 1;
          const isArray = this.accept("[");
          if (isArray) this.expect("]", "after `delete[`");
          const target = this.parseUnary();
          this.expect(";", "at the end of this line");
          return { kind: "delete", target, isArray, line };
        }
        case "else":
          this.fail("This `else` has no `if` before it.");
      }
    }
    if (this.startsDeclaration()) {
      const statement = this.parseDeclaration(isTopLevel);
      if (statement.kind !== "function") this.expect(";", "at the end of this line");
      return statement;
    }
    const isUnknownType = kind === "name" && this.peek().kind === "name" && this.peek().line === line;
    if (isUnknownType && !KEYWORDS.has(text)) {
      this.fail(`\`${text}\` isn't a type that this app knows.`);
    }
    const expression = this.parseExpression();
    this.expect(";", "at the end of this line");
    return { kind: "expression", expression, line };
  }

  /** `int(x)` and `Node{1}` start with a type too, but they are values. */
  private startsDeclaration(): boolean {
    if (!this.startsType()) return false;
    const start = this.position;
    const tokens = this.tokens.slice();
    try {
      this.parseBaseType();
      return !this.is("(") && !this.is("{") && !this.is(".") && !this.is("::");
    } catch {
      return true;
    } finally {
      this.position = start;
      this.tokens = tokens;
    }
  }

  private parseBlock(): Statement & { kind: "block" } {
    const { line } = this.current;
    this.expect("{", "here");
    const statements: Statement[] = [];
    while (!this.is("}")) {
      if (this.current.kind === "end") {
        throw new CodeError("A closing `}` is missing.", this.current.line, true);
      }
      statements.push(this.parseStatement());
    }
    const endLine = this.current.line;
    this.position += 1;
    return { kind: "block", statements, endLine, line };
  }

  private parseBody(keyword: string): Statement {
    const { line } = this.current;
    if (this.is(";")) {
      this.fail(`This \`;\` ends the \`${keyword}\` before it does anything. Remove it.`, line);
    }
    return this.parseStatement();
  }

  private parseCondition(keyword: string): Expression {
    this.expect("(", `after \`${keyword}\``);
    const condition = this.parseExpression();
    this.expect(")", "after the condition");
    return condition;
  }

  private parseIf(): Statement {
    const { line } = this.current;
    this.position += 1;
    const condition = this.parseCondition("if");
    const whenTrue = this.parseBody("if");
    const whenFalse = this.accept("else") ? this.parseStatement() : undefined;
    return { kind: "if", condition, whenTrue, whenFalse, line };
  }

  private parseFor(): Statement {
    const { line } = this.current;
    this.position += 1;
    this.expect("(", "after `for`");
    const each = this.parseForEach(line);
    if (each) return each;

    let start: Statement = { kind: "empty", line };
    if (!this.is(";")) {
      start = this.startsDeclaration()
        ? this.parseDeclaration(false)
        : { kind: "expression", expression: this.parseExpression(), line };
    }
    this.expect(";", "after the start of the loop");
    const condition = this.is(";") ? undefined : this.parseExpression();
    this.expect(";", "after the condition of the loop");
    const step = this.is(")") ? undefined : this.parseExpression();
    this.expect(")", "after the step of the loop");
    return { kind: "for", start, condition, step, body: this.parseBody("for"), line };
  }

  private parseForEach(line: number): Statement | null {
    const start = this.position;
    if (!this.startsType()) return null;
    const tokens = this.tokens.slice();
    const { type: baseType, isConst } = this.parseBaseType();
    let type = baseType;
    while (this.accept("*")) type = { kind: "pointer", to: type };
    const isReference = this.accept("&") || this.accept("&&");
    const isSingle = !this.is("[");
    const names = isSingle
      ? this.current.kind === "name" ? [this.expectName("The loop")] : []
      : this.parseUnpackedNames();
    if (names.length === 0 || !this.accept(":")) {
      this.position = start;
      this.tokens = tokens;
      return null;
    }
    const range = this.parseInitialValue();
    this.expect(")", "after what the loop goes through");
    const body = this.parseBody("for");
    return { kind: "for-each", names, isSingle, type, isReference, isConst, range, body, line };
  }

  private parseUnpackedNames(): string[] {
    this.expect("[", "before the names");
    const names = [this.expectName("This")];
    while (this.accept(",")) names.push(this.expectName("This"));
    this.expect("]", "after the names");
    return names;
  }

  private parseSwitch(): Statement {
    const { line } = this.current;
    this.position += 1;
    const value = this.parseCondition("switch");
    this.expect("{", "after `switch (…)`");
    const cases: { value: Expression | null; statements: Statement[] }[] = [];
    while (!this.accept("}")) {
      const isDefault = this.accept("default");
      if (!isDefault) this.expect("case", "in this `switch`");
      const caseValue = isDefault ? null : this.parseChoice();
      this.expect(":", "after the case");
      const statements: Statement[] = [];
      while (!this.is("case") && !this.is("default") && !this.is("}")) {
        if (this.current.kind === "end") this.fail("A closing `}` is missing.");
        statements.push(this.parseStatement());
      }
      cases.push({ value: caseValue, statements });
    }
    return { kind: "switch", value, cases, line };
  }

  private parseAlias(): Statement {
    const { line } = this.current;
    if (this.accept("typedef")) {
      const type = this.parseFullType();
      this.aliases.set(this.expectName("`typedef`"), type);
    } else {
      this.position += 1;
      if (this.accept("namespace")) {
        if (!this.accept("std")) this.fail("Only `using namespace std;` works here.");
      } else if (this.is("std")) {
        // `using std::vector;` changes nothing, because `std::` is optional here.
        this.skipStd();
        this.expectName("`using`");
      } else {
        const name = this.expectName("`using`");
        this.expect("=", "after the new name");
        this.aliases.set(name, this.parseFullType());
      }
    }
    this.expect(";", "at the end of this line");
    return { kind: "empty", line };
  }

  private parseStruct(isTopLevel: boolean): Statement {
    const { line } = this.current;
    this.position += 1;
    if (!isTopLevel) this.fail("Define a `struct` outside of functions.", line);
    const name = this.expectName("A `struct`");
    this.structs.add(name);
    if (this.accept(";")) return { kind: "empty", line };
    if (this.is(":")) this.fail("Inheritance isn't supported here.");
    const definition: StructDefinition = { name, fields: [], constructors: [], methods: [] };
    this.expect("{", `after \`struct ${name}\``);
    while (!this.accept("}")) {
      if (this.current.kind === "end") this.fail("A closing `}` is missing.");
      if (this.accept(";")) continue;
      if (this.is("public") && this.is(":", this.peek())) {
        this.position += 2;
      } else if (this.is("~")) {
        this.fail("Destructors aren't supported here.");
      } else if (this.is(name) && this.is("(", this.peek())) {
        definition.constructors.push(this.parseConstructor(name));
      } else {
        this.parseMember(definition);
      }
    }
    this.expect(";", `after the \`}\` of \`struct ${name}\``);
    return { kind: "struct", definition, line };
  }

  private parseConstructor(name: string): FunctionDefinition {
    const { line } = this.current;
    this.position += 1;
    const parameters = this.parseParameters();
    const fieldValues: { name: string; args: Expression[] }[] = [];
    if (this.accept(":")) {
      do {
        const field = this.expectName("The constructor");
        const isBraced = this.is("{");
        this.expect(isBraced ? "{" : "(", `after \`${field}\``);
        fieldValues.push({ name: field, args: this.parseArguments(isBraced ? "}" : ")") });
      } while (this.accept(","));
    }
    const body = this.parseBlock();
    return { name, parameters, result: { kind: "void" }, returnsReference: false, body, fieldValues, line, source: this.source };
  }

  private parseMember(definition: StructDefinition): void {
    if (!this.startsType()) this.fail(`\`${this.current.text}\` can't be here inside a \`struct\`.`);
    const { type, isConst } = this.parseBaseType();
    const { line } = this.current;
    let memberType = type;
    while (this.accept("*")) memberType = { kind: "pointer", to: memberType };
    const returnsReference = this.accept("&");
    if (this.accept("operator")) {
      const operator = this.current.text;
      this.position += 1;
      if (operator === "(") this.expect(")", "after `operator(`");
      else if (operator !== "<" && operator !== ">" && operator !== "==") {
        this.fail(`\`operator${operator}\` isn't supported here.`);
      }
      const name = operator === "(" ? "operator()" : `operator${operator}`;
      definition.methods.push(this.parseFunctionRest(name, memberType, returnsReference, line));
      return;
    }
    if (this.is("(", this.peek())) {
      const name = this.expectName("The function");
      definition.methods.push(this.parseFunctionRest(name, memberType, returnsReference, line));
      return;
    }
    if (returnsReference) this.fail("References inside a `struct` aren't supported here. Use a pointer.");
    definition.fields.push(...this.parseDeclarators(type, isConst, memberType));
    this.expect(";", "at the end of this line");
  }

  private parseFunctionRest(
    name: string,
    result: Type,
    returnsReference: boolean,
    line: number,
  ): FunctionDefinition {
    const parameters = this.parseParameters();
    this.accept("const");
    return { name, parameters, result, returnsReference, body: this.parseBlock(), line, source: this.source };
  }

  private parseParameters(): Parameter[] {
    this.expect("(", "before the parameters");
    const parameters: Parameter[] = [];
    while (!this.is(")")) {
      if (!this.startsType()) this.fail("Every parameter needs a type, like `int count`.");
      const { type: baseType, isConst } = this.parseBaseType();
      let type = baseType;
      while (this.accept("*")) type = { kind: "pointer", to: type };
      const isReference = this.accept("&") || this.accept("&&");
      const name = this.current.kind === "name" ? this.expectName("The parameter") : "";
      if (this.accept("[")) {
        if (!this.is("]")) this.parseExpression();
        this.expect("]", "after `[`");
        type = { kind: "pointer", to: type };
      }
      const defaultValue = this.accept("=") ? this.parseInitialValue() : undefined;
      parameters.push({ name, type, isReference, isConst, defaultValue });
      if (!this.accept(",")) break;
    }
    this.expect(")", "after the parameters");
    return parameters;
  }

  private parseDeclaration(isTopLevel: boolean): Statement {
    const { line } = this.current;
    const { type, isConst } = this.parseBaseType();
    const isReferenceToUnpack = this.is("&") && this.is("[", this.peek());
    if (type.kind === "auto" && (this.is("[") || isReferenceToUnpack)) {
      const isReference = this.accept("&");
      const names = this.parseUnpackedNames();
      this.expect("=", "after the names");
      return { kind: "unpack", names, isReference, isConst, value: this.parseInitialValue(), line };
    }

    let offset = 0;
    while (this.is("*", this.peek(offset)) || this.is("&", this.peek(offset))) offset += 1;
    if (this.peek(offset).kind === "name" && this.is("(", this.peek(offset + 1))) {
      if (this.startsParameters(offset + 2)) {
        if (!isTopLevel) this.fail("A function can't be defined inside another function.");
        let result = type;
        while (this.accept("*")) result = { kind: "pointer", to: result };
        const returnsReference = this.accept("&");
        const name = this.expectName("The function");
        const start = this.position;
        const tokens = this.tokens.slice();
        this.parseParameters();
        // Only announces the function. The definition comes later.
        if (this.is(";")) return { kind: "announce", name, line };
        this.position = start;
        this.tokens = tokens;
        const definition = this.parseFunctionRest(name, result, returnsReference, line);
        return { kind: "function", definition, line };
      }
    }
    return { kind: "declare", declarators: this.parseDeclarators(type, isConst), line };
  }

  /** Tells `int add(int a)` from `vector<int> nums(5)`. */
  private startsParameters(offset: number): boolean {
    if (this.is(")", this.peek(offset))) return true;
    const start = this.position;
    const tokens = this.tokens.slice();
    this.position += offset;
    try {
      if (!this.startsType()) return false;
      this.parseBaseType();
      return !this.is("(") && !this.is("{") && !this.is("::");
    } finally {
      this.position = start;
      this.tokens = tokens;
    }
  }

  private parseDeclarators(baseType: Type, isConst: boolean, firstType?: Type): Declarator[] {
    const declarators: Declarator[] = [];
    do {
      let type = declarators.length === 0 && firstType ? firstType : baseType;
      while (this.accept("*")) {
        type = { kind: "pointer", to: type };
        // `int* const p` would make the pointer itself constant.
        if (this.accept("const")) isConst = true;
      }
      const isReference = this.accept("&");
      const name = this.expectName("The variable");
      const lengths: (Expression | undefined)[] = [];
      while (this.accept("[")) {
        lengths.push(this.is("]") ? undefined : this.parseExpression());
        this.expect("]", "after the size");
      }
      for (const length of lengths.reverse()) type = { kind: "array", element: type, length };
      declarators.push({ name, type, isReference, isConst, initial: this.parseInitial() });
    } while (this.accept(","));
    return declarators;
  }

  private parseInitial(): Declarator["initial"] {
    if (this.accept("=")) return { kind: "copy", value: this.parseInitialValue() };
    if (this.accept("(")) return { kind: "direct", args: this.parseArguments(")"), isBraced: false };
    if (this.accept("{")) return { kind: "direct", args: this.parseArguments("}"), isBraced: true };
    return undefined;
  }

  // Expressions

  private parseInitialValue(): Expression {
    const { line } = this.current;
    return this.accept("{") ? { kind: "values", items: this.parseArguments("}"), line } : this.parseAssignment();
  }

  private parseArguments(end: string): Expression[] {
    const args: Expression[] = [];
    while (!this.is(end)) {
      args.push(this.parseInitialValue());
      if (!this.accept(",")) break;
    }
    this.expect(end, "after the values");
    return args;
  }

  private parseExpression(): Expression {
    let expression = this.parseAssignment();
    while (this.is(",")) {
      const { line } = this.current;
      this.position += 1;
      expression = { kind: "binary", operator: ",", left: expression, right: this.parseAssignment(), line };
    }
    return expression;
  }

  private parseAssignment(): Expression {
    const target = this.parseChoice();
    const { kind, text, line } = this.current;
    if (kind !== "symbol" || !ASSIGNMENTS.has(text)) return target;
    this.position += 1;
    return { kind: "assign", operator: text, target, value: this.parseInitialValue(), line };
  }

  private parseChoice(): Expression {
    const condition = this.parseBinary(0);
    const { line } = this.current;
    if (!this.accept("?")) return condition;
    const whenTrue = this.parseAssignment();
    this.expect(":", "between the two results of `?`");
    return { kind: "choice", condition, whenTrue, whenFalse: this.parseAssignment(), line };
  }

  private parseBinary(level: number): Expression {
    if (level === BINARY_LEVELS.length) return this.parseUnary();
    let left = this.parseBinary(level + 1);
    while (this.current.kind === "symbol" && BINARY_LEVELS[level].includes(this.current.text)) {
      const { text: operator, line } = this.current;
      this.position += 1;
      left = { kind: "binary", operator, left, right: this.parseBinary(level + 1), line };
    }
    return left;
  }

  private parseUnary(): Expression {
    const { text, kind, line } = this.current;
    if (kind === "symbol") {
      if (text === "++" || text === "--") {
        this.position += 1;
        return { kind: "step", operator: text, isPrefix: true, operand: this.parseUnary(), line };
      }
      if (["!", "-", "+", "~", "*", "&"].includes(text)) {
        this.position += 1;
        return { kind: "unary", operator: text, operand: this.parseUnary(), line };
      }
      if (text === "(") {
        const cast = this.parseCast();
        if (cast) return cast;
      }
    }
    if (kind === "name" && text === "new") return this.parseNew();
    return this.parsePostfix(this.parsePrimary());
  }

  /** `(double)sum`. A bracket around a value looks the same until the type. */
  private parseCast(): Expression | null {
    const start = this.position;
    const tokens = this.tokens.slice();
    const { line } = this.current;
    this.position += 1;
    if (this.startsType()) {
      const type = this.parseFullType();
      if (this.accept(")")) return { kind: "cast", type, value: this.parseUnary(), line };
    }
    this.position = start;
    this.tokens = tokens;
    return null;
  }

  private parseNew(): Expression {
    const { line } = this.current;
    this.position += 1;
    const type = this.parseFullType();
    if (this.accept("[")) {
      const count = this.parseExpression();
      this.expect("]", "after the size");
      const isFilled = this.is("(") || this.is("{");
      if (isFilled) {
        const end = this.is("(") ? ")" : "}";
        this.position += 1;
        this.expect(end, "after the size");
      }
      return { kind: "new", type, args: [], isBraced: isFilled, count, line };
    }
    if (this.accept("(")) return { kind: "new", type, args: this.parseArguments(")"), isBraced: false, line };
    if (this.accept("{")) return { kind: "new", type, args: this.parseArguments("}"), isBraced: true, line };
    return { kind: "new", type, args: [], isBraced: false, line };
  }

  private parsePostfix(target: Expression): Expression {
    let expression = target;
    while (this.current.kind === "symbol") {
      const { line, text } = this.current;
      if (this.accept("(")) {
        expression = { kind: "call", callee: expression, args: this.parseArguments(")"), line };
      } else if (this.accept("[")) {
        const index = this.parseExpression();
        this.expect("]", "after the index");
        expression = { kind: "index", target: expression, index, line };
      } else if (text === "." || text === "->") {
        this.position += 1;
        const name = this.expectName("This");
        expression = { kind: "member", target: expression, name, isArrow: text === "->", line };
      } else if (text === "++" || text === "--") {
        this.position += 1;
        expression = { kind: "step", operator: text, isPrefix: false, operand: expression, line };
      } else break;
    }
    return expression;
  }

  private parsePrimary(): Expression {
    const { kind, text, line } = this.current;
    if (kind === "integer") {
      this.position += 1;
      return parseInteger(text, line);
    }
    if (kind === "decimal") {
      this.position += 1;
      const isFloat = text.endsWith("f");
      const value = Number(isFloat ? text.slice(0, -1) : text);
      return { kind: "number", type: isFloat ? "float" : "double", value: isFloat ? Math.fround(value) : value, line };
    }
    if (kind === "character") {
      this.position += 1;
      return { kind: "number", type: "char", value: text.charCodeAt(0), line };
    }
    if (kind === "text") {
      let value = "";
      while (this.current.kind === "text") {
        value += this.current.text;
        this.position += 1;
      }
      return { kind: "text", value, line };
    }
    if (this.accept("(")) {
      const expression = this.parseExpression();
      this.expect(")", "here");
      return expression;
    }
    if (this.is("[")) return this.parseLambda();
    if (kind !== "name") {
      if (kind === "end") this.fail("The code stops in the middle of a line.");
      this.fail(`\`${text}\` can't be here.`);
    }
    return this.parseNamed();
  }

  private parseNamed(): Expression {
    const { text, line } = this.current;
    if (text === "true" || text === "false") {
      this.position += 1;
      return { kind: "number", type: "bool", value: text === "true" ? 1 : 0, line };
    }
    if (text === "nullptr" || text === "NULL") {
      this.position += 1;
      return { kind: "nullptr", line };
    }
    if (text === "this") {
      this.position += 1;
      return { kind: "this", line };
    }
    if (text === "static_cast") {
      this.position += 1;
      this.expect("<", "after `static_cast`");
      const type = this.parseFullType();
      this.closeAngle();
      this.expect("(", "after the type");
      const value = this.parseExpression();
      this.expect(")", "after the value");
      return { kind: "cast", type, value, line };
    }
    this.skipStd();
    if (this.is("numeric_limits")) return this.parseLimit(line);
    if (this.is("string") && this.is("::", this.peek())) {
      this.position += 2;
      if (!this.accept("npos")) this.fail("Only `string::npos` is supported here.");
      return { kind: "number", type: "size_t", value: 2n ** 64n - 1n, line };
    }
    if (this.startsType()) {
      const { type } = this.parseBaseType();
      const isBraced = this.is("{");
      if (!isBraced && !this.is("(")) this.fail("A variable can't be created in the middle of a line.");
      this.position += 1;
      const args = this.parseArguments(isBraced ? "}" : ")");
      return { kind: "construct", type, args, isBraced, line };
    }
    return { kind: "name", name: this.expectName("This"), line };
  }

  private parseLimit(line: number): Expression {
    this.position += 1;
    this.expect("<", "after `numeric_limits`");
    const type = this.parseFullType();
    this.closeAngle();
    this.expect("::", "after the type");
    const which = this.expectName("The limit");
    this.expect("(", "after the limit");
    this.expect(")", "after the limit");
    const value = LIMITS[`${type.kind} ${which}`];
    if (value === undefined) this.fail("This limit isn't supported here.", line);
    return { kind: "number", type: type.kind as NumberKind, value, line };
  }

  private parseLambda(): Expression {
    const { line } = this.current;
    this.position += 1;
    const captures: Capture[] = [];
    let capturesAll: "&" | "=" | null = null;
    while (!this.is("]")) {
      if (this.is("&") && this.peek().kind !== "name") {
        this.position += 1;
        capturesAll = "&";
      } else if (this.accept("=")) {
        capturesAll = "=";
      } else {
        const isReference = this.accept("&");
        const name = this.expectName("The capture");
        captures.push({ name, isReference, value: this.accept("=") ? this.parseAssignment() : undefined });
      }
      if (!this.accept(",")) break;
    }
    this.expect("]", "after the captures");
    const parameters = this.is("(") ? this.parseParameters() : [];
    this.accept("mutable");
    const result = this.accept("->") ? this.parseFullType() : null;
    const returnsReference = result !== null && this.accept("&");
    const definition = { name: "lambda", parameters, result, returnsReference, body: this.parseBlock(), line, source: this.source };
    return { kind: "lambda", captures, capturesAll, definition, line };
  }
}

const STRING: Type = { kind: "string", element: { kind: "char" } };

const LIMITS: Record<string, number | bigint> = {
  "int max": 2147483647,
  "int min": -2147483648,
  "long long max": 2n ** 63n - 1n,
  "long long min": -(2n ** 63n),
  "size_t max": 2n ** 64n - 1n,
  "double max": Number.MAX_VALUE,
  "double infinity": Infinity,
};

function parseInteger(text: string, line: number): Expression {
  const digits = text.replace(/[uUlL]+$/, "");
  const suffix = text.slice(digits.length).toLowerCase();
  const value = BigInt(digits);
  if (value >= 2n ** 64n || (!suffix.includes("u") && value >= 2n ** 63n)) {
    throw new CodeError(`${digits} is too big for any whole number type.`, line);
  }
  if (suffix.includes("u")) {
    return suffix.includes("l") || value >= 2n ** 32n
      ? { kind: "number", type: "size_t", value, line }
      : { kind: "number", type: "unsigned", value: Number(value), line };
  }
  return suffix.includes("l") || value >= 2n ** 31n
    ? { kind: "number", type: "long long", value, line }
    : { kind: "number", type: "int", value: Number(value), line };
}

export type NumberKind =
  | "bool" | "char" | "int" | "unsigned" | "long long" | "size_t" | "float" | "double";

export type SequenceKind =
  | "vector" | "array" | "string" | "deque" | "list" | "stack" | "queue" | "priority_queue"
  | "set" | "multiset" | "map" | "unordered_set" | "unordered_map";

export type Type =
  | { kind: NumberKind | "void" | "auto" | "nullptr" | "literal" | "list-of-values" }
  | {
      kind: SequenceKind;
      /** What is inside. For a map this is a pair. */
      element: Type;
      /** The size of an array, which is part of its type. */
      length?: Expression;
      comparator?: Type;
    }
  | { kind: "pair"; first: Type; second: Type }
  | { kind: "struct"; name: string }
  | { kind: "pointer"; to: Type }
  | { kind: "iterator"; container: Type; isReversed?: boolean }
  | { kind: "function"; parameters: Type[]; result: Type }
  | { kind: "order"; name: "less" | "greater"; of?: Type }
  | { kind: "type-of"; name: string };

export type Expression = { line: number } & (
  | { kind: "number"; type: NumberKind; value: number | bigint }
  | { kind: "text"; value: string }
  | { kind: "nullptr" }
  | { kind: "this" }
  | { kind: "name"; name: string }
  | { kind: "unary"; operator: string; operand: Expression }
  | { kind: "step"; operator: "++" | "--"; isPrefix: boolean; operand: Expression }
  | { kind: "binary"; operator: string; left: Expression; right: Expression }
  | { kind: "assign"; operator: string; target: Expression; value: Expression }
  | { kind: "choice"; condition: Expression; whenTrue: Expression; whenFalse: Expression }
  | { kind: "index"; target: Expression; index: Expression }
  | { kind: "member"; target: Expression; name: string; isArrow: boolean }
  | { kind: "call"; callee: Expression; args: Expression[] }
  | { kind: "construct"; type: Type; args: Expression[]; isBraced: boolean }
  | { kind: "cast"; type: Type; value: Expression }
  | { kind: "new"; type: Type; args: Expression[]; isBraced: boolean; count?: Expression }
  | { kind: "values"; items: Expression[] }
  | { kind: "lambda"; captures: Capture[]; capturesAll: "&" | "=" | null; definition: FunctionDefinition }
);

export type Capture = { name: string; isReference: boolean; value?: Expression };

export type Parameter = {
  name: string;
  type: Type;
  isReference: boolean;
  isConst: boolean;
  defaultValue?: Expression;
};

export type Declarator = {
  name: string;
  type: Type;
  isReference: boolean;
  isConst: boolean;
  /** `= value`, `(…)` or `{…}`. Missing for `int count;`. */
  initial?: { kind: "copy"; value: Expression } | { kind: "direct"; args: Expression[]; isBraced: boolean };
};

export type FunctionDefinition = {
  name: string;
  parameters: Parameter[];
  /** Null when a lambda leaves the result type out. */
  result: Type | null;
  returnsReference: boolean;
  body: Statement;
  /** Only for constructors: `Node(int v) : value(v) {}`. */
  fieldValues?: { name: string; args: Expression[] }[];
  line: number;
  /** Which piece of code it was written in. Lines count from the start of that piece. */
  source: number;
};

export type StructDefinition = {
  name: string;
  fields: Declarator[];
  constructors: FunctionDefinition[];
  methods: FunctionDefinition[];
};

export type Statement = { line: number } & (
  | { kind: "empty" }
  | { kind: "block"; statements: Statement[]; endLine: number }
  | { kind: "expression"; expression: Expression }
  | { kind: "declare"; declarators: Declarator[] }
  | { kind: "unpack"; names: string[]; isReference: boolean; isConst: boolean; value: Expression }
  | { kind: "if"; condition: Expression; whenTrue: Statement; whenFalse?: Statement }
  | { kind: "while"; condition: Expression; body: Statement }
  | { kind: "do"; condition: Expression; body: Statement }
  | { kind: "for"; start: Statement; condition?: Expression; step?: Expression; body: Statement }
  | {
      kind: "for-each";
      names: string[];
      /** False for `auto [key, value]`. */
      isSingle: boolean;
      type: Type;
      isReference: boolean;
      isConst: boolean;
      range: Expression;
      body: Statement;
    }
  | { kind: "switch"; value: Expression; cases: { value: Expression | null; statements: Statement[] }[] }
  | { kind: "return"; value?: Expression }
  | { kind: "break" }
  | { kind: "continue" }
  | { kind: "delete"; target: Expression; isArray: boolean }
  | { kind: "function"; definition: FunctionDefinition }
  /** `int add(int a, int b);` promises a function that is defined later. */
  | { kind: "announce"; name: string }
  | { kind: "struct"; definition: StructDefinition }
);

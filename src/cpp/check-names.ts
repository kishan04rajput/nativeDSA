import { CodeError } from "./code-error";
import { STANDARD_FUNCTIONS } from "./standard-library/algorithms";
import type { Expression, FunctionDefinition, Statement } from "./syntax";
import type { Program } from "./values";

const BUILT_IN_NAMES = new Set([
  "cout", "cerr", "endl", "fixed", "setprecision", "setw", "boolalpha",
  "INT_MAX", "INT_MIN", "LLONG_MAX", "LLONG_MIN",
]);

/** Finds names that don't exist before anything runs, like a compiler does. */
export function checkNames(statements: Statement[], program: Program): void {
  const functions = new Set(program.functions.keys());
  const laterFunctions = new Set<string>();
  for (const statement of statements) {
    if (statement.kind === "function") laterFunctions.add(statement.definition.name);
  }
  const scopes: Set<string>[] = [new Set(program.globals.keys())];
  const declare = (name: string) => scopes[scopes.length - 1].add(name);

  const withScope = (work: () => void) => {
    scopes.push(new Set());
    work();
    scopes.pop();
  };

  const checkName = (name: string, line: number, isCalled: boolean) => {
    if (scopes.some((scope) => scope.has(name)) || functions.has(name) || BUILT_IN_NAMES.has(name)) return;
    if (isCalled && name in STANDARD_FUNCTIONS) return;
    if (laterFunctions.has(name)) {
      throw new CodeError(`\`${name}\` is defined further down. Move it above this function.`, line);
    }
    throw new CodeError(
      isCalled
        ? `There is no function \`${name}\`. Check the spelling, or write it first.`
        : `\`${name}\` doesn't exist here. Check the spelling, or create it first.`,
      line,
    );
  };

  const checkAll = (expressions: (Expression | undefined)[]) => {
    for (const expression of expressions) if (expression) check(expression);
  };

  const check = (expression: Expression): void => {
    const { line } = expression;
    switch (expression.kind) {
      case "name":
        return checkName(expression.name, line, false);
      case "unary":
      case "step":
        return check(expression.operand);
      case "binary":
        return checkAll([expression.left, expression.right]);
      case "assign":
        return checkAll([expression.value, expression.target]);
      case "choice":
        return checkAll([expression.condition, expression.whenTrue, expression.whenFalse]);
      case "index":
        return checkAll([expression.target, expression.index]);
      case "member":
        return check(expression.target);
      case "call":
        if (expression.callee.kind === "name") checkName(expression.callee.name, line, true);
        else check(expression.callee);
        return checkAll(expression.args);
      case "construct":
        return checkAll(expression.args);
      case "new":
        return checkAll([...expression.args, expression.count]);
      case "cast":
        return check(expression.value);
      case "values":
        return checkAll(expression.items);
      case "lambda":
        return checkLambda(expression);
    }
  };

  const checkLambda = ({ captures, capturesAll, definition, line }: Extract<Expression, { kind: "lambda" }>) => {
    for (const { name, value } of captures) {
      if (value) check(value);
      else if (name !== "this") checkName(name, line, false);
    }
    if (capturesAll) return checkFunction(definition, captures.map(({ name }) => name));
    const outer = scopes.slice();
    // Names outside of every function are visible without capturing them.
    const hidden = scopes.slice(1).flatMap((scope) => [...scope]);
    scopes.length = 1;
    try {
      checkFunction(definition, captures.map(({ name }) => name));
    } catch (error) {
      const missing = error instanceof CodeError && hidden.find((name) => error.message.includes(`\`${name}\``));
      if (!missing) throw error;
      throw new CodeError(`The lambda doesn't know \`${missing}\`. Write \`[&]\` to let it in.`, error.line);
    } finally {
      scopes.length = 0;
      scopes.push(...outer);
    }
  };

  const checkFunction = (
    { parameters, body, fieldValues }: FunctionDefinition,
    extraNames: string[] = [],
  ) => {
    withScope(() => {
      extraNames.forEach(declare);
      for (const { name, defaultValue } of parameters) {
        if (defaultValue) check(defaultValue);
        declare(name);
      }
      for (const { args } of fieldValues ?? []) checkAll(args);
      checkStatement(body);
    });
  };

  const checkStatement = (statement: Statement): void => {
    switch (statement.kind) {
      case "block":
        return withScope(() => statement.statements.forEach(checkStatement));
      case "expression":
        return check(statement.expression);
      case "declare":
        for (const { name, initial } of statement.declarators) {
          // A lambda can call itself through its own `function` variable.
          declare(name);
          if (initial?.kind === "copy") check(initial.value);
          else if (initial) checkAll(initial.args);
        }
        return;
      case "unpack":
        check(statement.value);
        return statement.names.forEach(declare);
      case "if":
        check(statement.condition);
        withScope(() => checkStatement(statement.whenTrue));
        return statement.whenFalse && withScope(() => checkStatement(statement.whenFalse!));
      case "while":
      case "do":
        check(statement.condition);
        return withScope(() => checkStatement(statement.body));
      case "for":
        return withScope(() => {
          checkStatement(statement.start);
          checkAll([statement.condition, statement.step]);
          withScope(() => checkStatement(statement.body));
        });
      case "for-each":
        check(statement.range);
        return withScope(() => {
          statement.names.forEach(declare);
          withScope(() => checkStatement(statement.body));
        });
      case "switch":
        check(statement.value);
        return withScope(() => {
          for (const { value, statements: inner } of statement.cases) {
            if (value) check(value);
            inner.forEach(checkStatement);
          }
        });
      case "return":
        return checkAll([statement.value]);
      case "delete":
        return check(statement.target);
      case "announce":
        functions.add(statement.name);
        return;
      case "function":
        functions.add(statement.definition.name);
        return checkFunction(statement.definition);
      case "struct": {
        const { fields, methods, constructors } = statement.definition;
        return withScope(() => {
          for (const { name, initial } of fields) {
            declare(name);
            if (initial?.kind === "copy") check(initial.value);
            else if (initial) checkAll(initial.args);
          }
          for (const { name } of methods) declare(name);
          for (const definition of [...constructors, ...methods]) checkFunction(definition);
        });
      }
    }
  };

  statements.forEach(checkStatement);
}

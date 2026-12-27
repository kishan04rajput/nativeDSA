import { CodeError } from "./code-error";

export type Token = {
  kind: "name" | "integer" | "decimal" | "character" | "text" | "symbol" | "end";
  text: string;
  line: number;
};

/** Longer symbols come first, so `<=` isn't read as `<` and `=`. */
const SYMBOLS = [
  "<<=", ">>=", "...", "::", "->", "++", "--", "<<", ">>", "<=", ">=", "==", "!=", "&&", "||",
  "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=",
  "{", "}", "(", ")", "[", "]", "<", ">", ";", ":", ",", ".", "?", "~", "!",
  "+", "-", "*", "/", "%", "=", "&", "|", "^",
];

const ESCAPES: Record<string, string> = {
  n: "\n", t: "\t", "0": "\0", r: "\r", "\\": "\\", "'": "'", '"': '"',
};

export function readTokens(code: string): Token[] {
  const tokens: Token[] = [];
  let position = 0;
  let line = 1;

  /** Reads what is between two quotes and returns it without the escapes. */
  const readQuoted = (quote: string): string => {
    let text = "";
    position += 1;
    while (code[position] !== quote) {
      if (position >= code.length || code[position] === "\n") {
        throw new CodeError(`A closing ${quote} is missing.`, line, position >= code.length);
      }
      if (code[position] === "\\") {
        const escaped = ESCAPES[code[position + 1]];
        if (escaped === undefined) {
          throw new CodeError(`\`\\${code[position + 1] ?? ""}\` isn't supported here.`, line);
        }
        text += escaped;
        position += 2;
      } else {
        text += code[position];
        position += 1;
      }
    }
    position += 1;
    return text;
  };

  while (position < code.length) {
    const rest = code.slice(position, position + 80);
    const character = code[position];
    if (character === "\n") {
      line += 1;
      position += 1;
    } else if (/\s/.test(character)) {
      position += 1;
    } else if (rest.startsWith("//")) {
      while (position < code.length && code[position] !== "\n") position += 1;
    } else if (rest.startsWith("/*")) {
      const end = code.indexOf("*/", position + 2);
      if (end === -1) throw new CodeError("This comment is missing its `*/`.", line, true);
      line += code.slice(position, end).split("\n").length - 1;
      position = end + 2;
    } else if (character === "#") {
      const end = code.indexOf("\n", position);
      const directive = code.slice(position, end === -1 ? code.length : end);
      if (!/^#\s*include\b/.test(directive)) {
        throw new CodeError("Only `#include` is supported here. Use `const` instead of `#define`.", line);
      }
      position += directive.length;
    } else if (/[A-Za-z_]/.test(character)) {
      const [name] = /^\w+/.exec(code.slice(position))!;
      tokens.push({ kind: "name", text: name, line });
      position += name.length;
    } else if (/\d/.test(character) || /^\.\d/.test(rest)) {
      const [number] = /^(0[xX][\da-fA-F']+|[\d']*\.?\d*([eE][+-]?\d+)?)\w*/.exec(rest)!;
      const isDecimal = !/^0[xX]/.test(number) && /[.eE]/.test(number);
      const isValid = isDecimal
        ? /^[\d']*\.?\d*([eE][+-]?\d+)?f?$/.test(number)
        : /^(0[xX][\da-fA-F']+|[\d']+)([uU]|[lL]{1,2}|[uU][lL]{1,2}|[lL]{1,2}[uU])?$/.test(number);
      if (!isValid) throw new CodeError(`\`${number}\` isn't a number.`, line);
      if (/^0\d/.test(number) && !isDecimal) {
        throw new CodeError(
          `C++ reads a number that starts with 0 as base 8. Write \`${number.replace(/^0+(?=\d)/, "")}\`.`,
          line,
        );
      }
      tokens.push({ kind: isDecimal ? "decimal" : "integer", text: number.replaceAll("'", ""), line });
      position += number.length;
    } else if (character === '"') {
      tokens.push({ kind: "text", text: readQuoted('"'), line });
    } else if (character === "'") {
      const text = readQuoted("'");
      if (text.length !== 1) {
        throw new CodeError('Single quotes hold one character. Use "double quotes" for text.', line);
      }
      tokens.push({ kind: "character", text, line });
    } else {
      const symbol = SYMBOLS.find((candidate) => rest.startsWith(candidate));
      if (!symbol) throw new CodeError(`\`${character}\` doesn't belong in C++ code.`, line);
      tokens.push({ kind: "symbol", text: symbol, line });
      position += symbol.length;
    }
  }
  tokens.push({ kind: "end", text: "", line });
  return tokens;
}

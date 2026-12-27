/** Something that stops the code. A compiler would refuse it, or it would go wrong while running. */
export class CodeError extends Error {
  constructor(
    message: string,
    readonly line: number,
    /** The code ends in the middle of something, like an open bracket. */
    readonly isUnfinished = false,
  ) {
    super(message);
  }
}

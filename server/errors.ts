// Errors whose message may be shown in the UI as is; all others are answered with a generic 500.
export class UserError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

/** The `code` of a Node.js system error (e.g. ENOENT), if there is one. */
export const errorCode = (err: unknown): string | undefined =>
  err instanceof Error && 'code' in err && typeof err.code === 'string' ? err.code : undefined;

export const errorMessage = (err: unknown): string => (err instanceof Error ? err.message : String(err));

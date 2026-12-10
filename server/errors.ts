import type { ErrorCode, ErrorParams, ErrorResponse } from '#shared/errors.ts';

// Errors the UI may show: answered with their code and parameters; all others get a generic 500.
// The message is the code, so logs and tests can read it.
export class UserError extends Error {
  status: number;
  code: ErrorCode;
  params: ErrorParams;

  constructor(code: ErrorCode, params: ErrorParams = {}, status = 400) {
    super(code);
    this.code = code;
    this.params = params;
    this.status = status;
  }
}

export const errorBody = (code: ErrorCode, params?: ErrorParams): ErrorResponse => ({
  error: params && Object.keys(params).length ? { code, params } : { code },
});

/** The `code` of a Node.js system error (e.g. ENOENT), if there is one. */
export const errorCode = (err: unknown): string | undefined =>
  err instanceof Error && 'code' in err && typeof err.code === 'string' ? err.code : undefined;

export const errorMessage = (err: unknown): string => (err instanceof Error ? err.message : String(err));

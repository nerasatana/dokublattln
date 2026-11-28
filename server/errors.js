// Errors whose message may be shown in the UI as is.
// All other errors are logged and answered with a generic 500.
export class UserError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

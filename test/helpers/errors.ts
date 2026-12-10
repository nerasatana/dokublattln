import { UserError } from '../../server/errors.ts';

/** Code, parameters and status of the UserError the action throws. */
export const errorOf = (action: () => unknown) => {
  try {
    action();
  } catch (err) {
    if (err instanceof UserError) return { code: err.code, params: err.params, status: err.status };
    throw err;
  }
  throw new Error('Expected a UserError');
};

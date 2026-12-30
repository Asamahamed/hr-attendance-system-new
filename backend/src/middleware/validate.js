import { badRequest } from '../utils/AppError.js';

/** Validates req.body / req.query / req.params with a zod schema.
 *  The clean, parsed values are stored in req.valid.body / .query / .params. */
export const validate = (schema, where = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[where] ?? {});
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ field: i.path.join('.') || where, message: i.message }));
    throw badRequest(details[0]?.message || 'Invalid input.', details);
  }
  req.valid = { ...(req.valid || {}), [where]: result.data };
  next();
};

import { objectId } from '../lib/validation.js';
import { ApiError } from '../lib/ApiError.js';

const invalid = (issues) => {
  const errors = {};
  for (const issue of issues) errors[issue.path.join('.') || 'form'] ??= issue.message;
  return new ApiError(400, 'VALIDATION_ERROR', 'Check the highlighted fields and try again.', errors);
};

/** Parses the given request parts with zod and exposes only the parsed result on req.valid. */
export const validate = (schemas) => (req, _res, next) => {
  const valid = {};
  const issues = [];
  for (const [part, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[part] ?? {});
    if (result.success) valid[part] = result.data;
    else issues.push(...result.error.issues);
  }
  if (issues.length) throw invalid(issues);
  req.valid = { ...req.valid, ...valid };
  next();
};

/** The book id comes from the path or the body. The `bookid` header is the old client's way. */
export const requireBookId = (req, _res, next) => {
  const result = objectId.safeParse(req.params.bookid ?? req.body?.bookid ?? req.get('bookid'));
  if (!result.success) throw invalid([{ path: ['bookid'], message: 'A valid book id is required' }]);
  req.valid = { ...req.valid, bookId: result.data };
  next();
};

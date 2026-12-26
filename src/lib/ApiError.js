export class ApiError extends Error {
  constructor(status, code, message, errors) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

export const notFound = (message) => new ApiError(404, 'NOT_FOUND', message);
export const conflict = (code, message, errors) => new ApiError(409, code, message, errors);

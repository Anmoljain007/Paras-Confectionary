export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function assertFound(value, message = "The requested resource was not found.") {
  if (!value) throw new ApiError(404, "NOT_FOUND", message);
  return value;
}

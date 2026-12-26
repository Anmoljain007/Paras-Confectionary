import { ApiError } from "../utils/apiError.js";

export function validate(schema, source = "body") {
  return (request, _response, next) => {
    const parsed = schema.safeParse(request[source]);
    if (!parsed.success) {
      next(new ApiError(400, "VALIDATION_ERROR", "Request validation failed.", parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }))));
      return;
    }
    if (source === "query") request.validatedQuery = parsed.data;
    else request[source] = parsed.data;
    next();
  };
}

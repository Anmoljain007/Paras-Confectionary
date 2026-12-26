import mongoose from "mongoose";
import { ApiError } from "../utils/apiError.js";

export function notFound(request, _response, next) {
  next(new ApiError(404, "NOT_FOUND", `No route matches ${request.method} ${request.path}.`));
}

export function errorHandler(error, request, response, _next) {
  void _next;
  let apiError = error;
  if (error instanceof mongoose.Error.ValidationError) {
    apiError = new ApiError(400, "VALIDATION_ERROR", "The submitted data is invalid.");
  } else if (error instanceof mongoose.Error.CastError) {
    apiError = new ApiError(400, "INVALID_IDENTIFIER", "The requested identifier is invalid.");
  } else if (error?.code === 11000) {
    apiError = new ApiError(409, "DUPLICATE_RESOURCE", "A record with those details already exists.");
  } else if (error?.name === "MulterError" && error.code === "LIMIT_FILE_SIZE") {
    apiError = new ApiError(413, "FILE_TOO_LARGE", "Image files must be 5 MB or smaller.");
  } else if (!(error instanceof ApiError)) {
    console.error(JSON.stringify({
      level: "error",
      message: "Unhandled backend request error.",
      requestId: request.id,
      errorName: error?.name || "Error",
      errorCode: error?.code || "UNKNOWN",
    }));
    apiError = new ApiError(500, "INTERNAL_ERROR", "The request could not be completed. Try again.");
  }
  const status = Number.isInteger(apiError.status) ? apiError.status : 500;
  response.status(status).json({
    error: {
      code: apiError.code || "INTERNAL_ERROR",
      message: apiError.message,
      ...(apiError.details ? { details: apiError.details } : {}),
      requestId: request.id,
    },
  });
}

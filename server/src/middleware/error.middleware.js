import { ApiError } from "../utils/apiError.js";

export const notFound = (_req, _res, next) => {
  next(new ApiError(404, "Route not found"));
};

export const errorHandler = (err, _req, res, _next) => {
  const status = err.statusCode || 500;
  const message = err.message || "Internal server error";
  res.status(status).json({ message });
};

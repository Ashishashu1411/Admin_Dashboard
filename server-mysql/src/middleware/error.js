export const errorHandler = (err, _req, res, _next) => {
  const status = err.status || 500;
  res.status(status).json({ message: err.message || "Internal server error" });
};

export const notFound = (_req, _res, next) => {
  const error = new Error("Route not found");
  error.status = 404;
  next(error);
};

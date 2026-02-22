export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    const error = new Error("Forbidden");
    error.status = 403;
    return next(error);
  }
  return next();
};

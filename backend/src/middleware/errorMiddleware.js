function errorMiddleware(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const statusCode = error.statusCode || error.status || 500;
  const message = error.expose === true || statusCode === 502
    ? error.message
    : statusCode >= 500
      ? 'Internal server error'
      : error.message;

  res.status(statusCode).json({
    status: 'error',
    message,
  });
}

export default errorMiddleware;
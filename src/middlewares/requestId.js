export function requestId(req, res, next) {
  req.traceId = Math.random().toString(16).slice(2, 8);
  res.set('X-Request-Id', req.traceId);
  next();
}
export function logger(req, res, next) {
  const time = Date.now();
    console.log(req.traceId, req.method, req.originalUrl);
    res.on('finish', () => console.log(req.traceId, res.statusCode, Date.now() - time, 'ms'));
    next();
}
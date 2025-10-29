export function notFound(req, res) {
  res.status(404).json({
    status: 404,
    title: 'Recurso no encontrado',
    detail: `Ruta inexistente: ${req.method} ${req.originalUrl}`,
    traceId: req.traceId,
  });
}


export function errorHandler(err, req, res, _next) {
  const status = err.status || 500;
  console.error('ERROR', req.traceId, err);
  res.status(status).json({
    status,
    title: err.title || 'Error interno del servidor',
    detail: err.message || 'Algo falló',
    traceId: req.traceId,
  });
}
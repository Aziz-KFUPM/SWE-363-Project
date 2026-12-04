// Placeholder handler for endpoints a teammate has not built yet; delete when every route is done
export default function notImplemented(req, res) {
  res.status(501).json({ error: { message: `Not implemented yet: ${req.method} ${req.originalUrl}` } });
}

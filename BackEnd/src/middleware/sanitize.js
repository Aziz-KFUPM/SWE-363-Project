// Remove keys starting with "$" or containing "." from the body to block NoSQL operator injection
function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).filter(([k]) => !k.startsWith("$") && !k.includes(".")).map(([k, v]) => [k, clean(v)]));
  }
  return value;
}

export default function sanitize(req, res, next) {
  if (req.body) req.body = clean(req.body);
  next();
}

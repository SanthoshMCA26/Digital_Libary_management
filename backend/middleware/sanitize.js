/**
 * Recursively strip MongoDB operator keys ($-prefixed or dotted) and trim string inputs.
 */
function cleanValue(value) {
  if (typeof value === "string") {
    return value.trim();
  }
  if (Array.isArray(value)) {
    return value.map(cleanValue);
  }
  if (value && typeof value === "object") {
    const sanitized = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith("$") || key.includes(".")) {
        continue;
      }
      sanitized[key] = cleanValue(val);
    }
    return sanitized;
  }
  return value;
}

function sanitizeRequest(req, res, next) {
  if (req.body && typeof req.body === "object") {
    req.body = cleanValue(req.body);
  }
  if (req.query && typeof req.query === "object") {
    req.query = cleanValue(req.query);
  }
  if (req.params && typeof req.params === "object") {
    req.params = cleanValue(req.params);
  }
  next();
}

module.exports = sanitizeRequest;

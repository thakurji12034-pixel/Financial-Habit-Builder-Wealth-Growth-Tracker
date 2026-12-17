function cleanValue(val) {
  if (typeof val === 'string') {
    // Strip dangerous script tags while preserving normal characters
    return val.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '').trim();
  }
  if (Array.isArray(val)) {
    return val.map(cleanValue);
  }
  if (val && typeof val === 'object') {
    const sanitized = {};
    for (const [key, v] of Object.entries(val)) {
      // Prevent MongoDB operator injection ($gt, $ne, etc.) and prototype pollution
      if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor') {
        continue;
      }
      sanitized[key] = cleanValue(v);
    }
    return sanitized;
  }
  return val;
}

export function sanitizeInput(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = cleanValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = cleanValue(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = cleanValue(req.params);
  }
  next();
}

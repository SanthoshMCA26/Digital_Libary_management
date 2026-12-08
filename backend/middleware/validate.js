const { AppError } = require("./errorHandler");

/**
 * Validate request body, query, or params against a Zod schema.
 */
function validate(schema, target = "body") {
  return (req, res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }));
      const firstMsg = details[0]?.message || "Validation error";
      return next(new AppError(firstMsg, 400, details));
    }
    req[target] = result.data;
    return next();
  };
}

module.exports = validate;

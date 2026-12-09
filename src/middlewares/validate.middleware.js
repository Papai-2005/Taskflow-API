import AppError from "../utils/app-error.js";

const validate = (schema, source = "body") => {
  const allowedSources = ["body", "params", "query"];

  if (!allowedSources.includes(source)) {
    throw new Error(`Unsupported validation source: ${source}`);
  }

  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));

      return next(new AppError("Request validation failed", 400, details));
    }

    if (source === "query") {
      req.validatedQuery = result.data;
    } else {
      req[source] = result.data;
    }

    next();
  };
};

export default validate;

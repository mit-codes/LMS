import { errorResponse }  from '../utils/apiResponse.js';

/**
 * Reusable middleware to validate request data using Zod schemas.
 * @param {import('zod').ZodSchema} schema - The Zod schema to validate against.
 * @param {string} source - The source of data to validate ('body', 'query', or 'params'). Defaults to 'body'.
 */
const validate = (schema, source = "body") => (req, res, next) => {
  try {
    const dataToValidate = req[source];
    schema.parse(dataToValidate);
    next();
  } catch (error) {
    // Zod 4 removed `error.errors`; use `error.issues`. Unions carry their own
    // message (e.g. "Invalid date format"), so use the issues as-is.
    const issues = Array.isArray(error?.issues) ? error.issues : [];
    const formattedErrors = issues.map((issue) => ({
      field: Array.isArray(issue.path) ? issue.path.join(".") : "",
      message: issue.message,
    }));

    if (formattedErrors.length === 0) {
      return errorResponse(res, "Invalid request data", "VALIDATION_ERROR", 400);
    }

    return errorResponse(
      res,
      formattedErrors[0].message, // Return the first error message as the main message
      "VALIDATION_ERROR",
      400,
      formattedErrors
    );
  }
};

export default validate;

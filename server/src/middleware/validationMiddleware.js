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
    const formattedErrors = error.errors.map((err) => ({
      field: err.path.join("."),
      message: err.message,
    }));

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

const successResponse = (res, message, data = null, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

const errorResponse = (res, message, errorCode = "ERROR", statusCode = 400) => {
  return res.status(statusCode).json({
    success: false,
    message,
    error: errorCode,
  });
};

const listResponse = (res, message, data, total, page, limit) => {
  const pages = Math.ceil(total / limit);
  return res.status(200).json({
    success: true,
    message,
    data,
    pagination: {
      total,
      page,
      limit,
      pages,
    },
  });
};

export {
  successResponse,
  errorResponse,
  listResponse,
};
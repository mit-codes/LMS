const { upload } = require("../config/cloudinary");

const uploadPhoto = upload.single("photo");
const uploadDocument = upload.single("document");
const uploadMultiple = upload.array("files", 5);

const handleUploadError = (err, req, res, next) => {
  if (err && err.name === "MulterError") {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
  if (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
  next();
};

module.exports = { uploadPhoto, uploadDocument, uploadMultiple, handleUploadError };
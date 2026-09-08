import { upload } from '../config/cloudinary.js';
import multer from 'multer';
import XLSX from 'xlsx';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const uploadPhoto = upload.single("photo");

// Documents are uploaded with memory storage and then pushed to Cloudinary via
// uploader.upload_stream directly (same proven path as fee receipts). The
// multer-storage-cloudinary adapter rejects PDF/raw files (see its open issues),
// so it is not used for documents.
const ALLOWED_DOC_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const documentFileFilter = (req, file, cb) => {
  const allowedByMime = ALLOWED_DOC_TYPES.includes(file.mimetype);
  const allowedByExt = /\.(pdf|png|jpe?g)$/i.test(file.originalname);
  if (allowedByMime || allowedByExt) {
    return cb(null, true);
  }
  cb(new Error("Only PDF, PNG, JPG or JPEG files are allowed"));
};
const documentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: documentFileFilter,
});
const uploadDocument = documentUpload.single("document");
const uploadMultiple = upload.array("files", 5);

const csvUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_FILE_SIZE } });
const uploadCsv = csvUpload.single("file");

const excelUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_FILE_SIZE } });
const uploadExcel = excelUpload.single("file");

const handleUploadError = (err, req, res, next) => {
  if (err && err.name === "MulterError") {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
  if (err) {
    // Cloudinary rejects with a plain object { error: { message } } — no .message
    // property, which would otherwise produce a message-less {"success":false} body.
    console.error("[UPLOAD ERROR]", err);
    const message = err.message || err.error?.message || err.msg || "File upload failed";
    return res.status(400).json({
      success: false,
      message,
    });
  }
  next();
};

export { uploadPhoto, uploadDocument, uploadMultiple, uploadCsv, uploadExcel, handleUploadError };
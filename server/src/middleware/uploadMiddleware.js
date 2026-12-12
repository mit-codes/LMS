import multer from 'multer';
import { uploadBuffer } from '../utils/cloudinaryUpload.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const PHOTO_FOLDER = "toptel-skill-academy";
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const photoFileFilter = (req, file, cb) => {
  const allowedByMime = ALLOWED_PHOTO_TYPES.includes(file.mimetype);
  const allowedByExt = /\.(pdf|png|jpe?g)$/i.test(file.originalname);
  if (allowedByMime || allowedByExt) {
    return cb(null, true);
  }
  cb(new Error("Only PDF, PNG, JPG or JPEG files are allowed"));
};

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const imageFileFilter = (req, file, cb) => {
  const allowedByMime = ALLOWED_IMAGE_TYPES.includes(file.mimetype);
  const allowedByExt = /\.(png|jpe?g|webp)$/i.test(file.originalname);
  if (allowedByMime && allowedByExt) {
    return cb(null, true);
  }
  cb(new Error("Only PNG, JPG, JPEG or WEBP images are allowed"));
};

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: imageFileFilter,
});

const photoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: photoFileFilter,
});

const isPdfFile = (file) =>
  file.mimetype === "application/pdf" ||
  file.originalname.toLowerCase().endsWith(".pdf");

// Upload the in-memory buffer to Cloudinary and expose the result on req.file
// using the same fields the old multer-storage-cloudinary adapter provided
// (`path` = secure_url, `filename` = public_id), so controllers are unchanged.
const uploadPhotoToCloudinary = async (req, res, next) => {
  if (!req.file) return next();

  try {
    const result = await uploadBuffer(req.file.buffer, {
      folder: PHOTO_FOLDER,
      resource_type: isPdfFile(req.file) ? "raw" : "image",
    });
    req.file.path = result.secure_url;
    req.file.filename = result.public_id;
    req.file.cloudinary = result;
    next();
  } catch (err) {
    next(err);
  }
};

const uploadPhoto = [photoUpload.single("photo"), uploadPhotoToCloudinary];

// Memory-only single upload for routes that upload to Cloudinary themselves
// (e.g. the profile photo route, which has the user id available).
const uploadPhotoBuffer = imageUpload.single("photo");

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

// Lead import: accept only .xlsx or .csv, capped at 2 MB.
const MAX_LEAD_FILE_SIZE = 2 * 1024 * 1024;
const LEAD_FILE_EXT = /\.(csv|xlsx)$/i;
const LEAD_FILE_MIMES = new Set([
  "text/csv",
  "application/csv",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/octet-stream",
]);
const leadFileFilter = (req, file, cb) => {
  const extOk = LEAD_FILE_EXT.test(file.originalname || "");
  const mimeOk = LEAD_FILE_MIMES.has(file.mimetype);
  if (extOk && mimeOk) {
    return cb(null, true);
  }
  cb(new Error("Only .xlsx or .csv files are allowed"));
};
const leadUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_LEAD_FILE_SIZE },
  fileFilter: leadFileFilter,
});
const uploadLeadFile = leadUpload.single("file");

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

export {
  uploadPhoto,
  uploadPhotoBuffer,
  uploadDocument,
  uploadLeadFile,
  handleUploadError,
};

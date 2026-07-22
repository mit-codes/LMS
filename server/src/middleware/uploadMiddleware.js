import { upload } from '../config/cloudinary.js';
import multer from 'multer';
import XLSX from 'xlsx';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const uploadPhoto = upload.single("photo");
const uploadDocument = upload.single("document");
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
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
  next();
};

export { uploadPhoto, uploadDocument, uploadMultiple, uploadCsv, uploadExcel, handleUploadError };
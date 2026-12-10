const multer = require("multer");
const AppError = require("../utils/AppError");
const { MIME_TO_EXT } = require("../services/upload.service");

const memoryStorage = multer.memoryStorage();

function imageFileFilter(_req, file, cb) {
  if (!MIME_TO_EXT[file.mimetype]) {
    return cb(
      new AppError("Only JPEG, PNG, and WebP images are allowed", 400, {
        errorCode: "INVALID_FILE_TYPE",
      })
    );
  }
  return cb(null, true);
}

const uploadImage = multer({
  storage: memoryStorage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB
  },
});

const CSV_MIMES = new Set([
  "text/csv",
  "application/csv",
  "application/vnd.ms-excel",
  "text/plain",
]);

function csvFileFilter(_req, file, cb) {
  const isCsvExt = (file.originalname || "").toLowerCase().endsWith(".csv");
  if (!isCsvExt && !CSV_MIMES.has(file.mimetype)) {
    return cb(
      new AppError("Only .csv files are allowed for bulk import", 400, {
        errorCode: "INVALID_FILE_TYPE",
      })
    );
  }
  return cb(null, true);
}

const uploadCsv = multer({
  storage: memoryStorage,
  fileFilter: csvFileFilter,
  limits: {
    fileSize: 1 * 1024 * 1024, // 1MB
  },
});

module.exports = { uploadImage, uploadCsv };

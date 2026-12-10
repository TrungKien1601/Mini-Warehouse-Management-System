const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const AppError = require("../utils/AppError");

const UPLOAD_DIR = path.resolve(__dirname, "../../public/images");

const MIME_TO_EXT = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    cb(null, UPLOAD_DIR);
  },
  filename(_req, file, cb) {
    const ext = MIME_TO_EXT[file.mimetype] || ".bin";
    const uniqueName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    cb(null, uniqueName);
  },
});

function fileFilter(_req, file, cb) {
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
  storage,
  fileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB
  },
});

module.exports = { uploadImage, UPLOAD_DIR };

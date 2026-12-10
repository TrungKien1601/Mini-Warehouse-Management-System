const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { env, isCloudinaryConfigured } = require("../config/env");
const AppError = require("../utils/AppError");

const UPLOAD_DIR = path.resolve(__dirname, "../../public/images");

const MIME_TO_EXT = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

function signCloudinaryParams(params, apiSecret) {
  const sorted = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return crypto.createHash("sha1").update(sorted + apiSecret).digest("hex");
}

async function uploadToCloudinary(file) {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "mini-wms/products";
  const signature = signCloudinaryParams({ folder, timestamp }, apiSecret);

  const formData = new FormData();
  const blob = new Blob([file.buffer], { type: file.mimetype });
  formData.append("file", blob, file.originalname || "product-image");
  formData.append("api_key", apiKey);
  formData.append("timestamp", String(timestamp));
  formData.append("folder", folder);
  formData.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: "POST", body: formData }
  );

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new AppError(
      `Cloudinary upload failed (${response.status}): ${body || "unknown error"}`,
      502,
      { errorCode: "UPLOAD_PROVIDER_ERROR" }
    );
  }

  const data = await response.json();
  return data.secure_url;
}

async function saveToLocalDisk(file) {
  await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
  const ext = MIME_TO_EXT[file.mimetype] || ".bin";
  const filename = `${Date.now()}-${crypto.randomUUID()}${ext}`;
  const fullPath = path.join(UPLOAD_DIR, filename);
  await fs.promises.writeFile(fullPath, file.buffer);
  return `/images/${filename}`;
}

async function persistProductImage(file) {
  if (!file) return "";
  if (isCloudinaryConfigured()) {
    return uploadToCloudinary(file);
  }
  return saveToLocalDisk(file);
}

function removeStoredImage(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith("/images/")) return;
  const filename = path.basename(imageUrl);
  const fullPath = path.join(UPLOAD_DIR, filename);
  fs.unlink(fullPath, () => {});
}

module.exports = {
  UPLOAD_DIR,
  MIME_TO_EXT,
  persistProductImage,
  removeStoredImage,
  signCloudinaryParams,
};

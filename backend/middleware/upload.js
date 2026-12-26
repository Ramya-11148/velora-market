const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const { AppError } = require("./errorHandler");

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function makeUploader(folderName = "general") {
  const uploadDir = path.resolve(__dirname, "../uploads", folderName);
  fs.mkdirSync(uploadDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || ".jpg").toLowerCase() || ".jpg";
      const safeExt = [".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(ext) ? ext : ".jpg";
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${safeExt}`);
    },
  });

  return multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED_TYPES.has(file.mimetype)) {
        return cb(new AppError("Only JPG, PNG, WebP, and GIF images are allowed.", 400));
      }
      cb(null, true);
    },
  });
}

function fileUrlFromMulter(file, folderName = "general") {
  if (!file) return null;
  return `/uploads/${folderName}/${file.filename}`;
}

module.exports = { makeUploader, fileUrlFromMulter };

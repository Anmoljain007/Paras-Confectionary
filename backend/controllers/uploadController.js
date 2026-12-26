import multer from "multer";
import { getConfig } from "../config/env.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendData } from "../utils/response.js";
import { uploadProductImage } from "../services/uploadService.js";
import { ApiError } from "../utils/apiError.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(_request, file, callback) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      callback(new ApiError(415, "UNSUPPORTED_IMAGE_TYPE", "Upload a JPEG, PNG, or WebP image."));
      return;
    }
    callback(null, true);
  },
});

export const requireUploadConfiguration = (_request, _response, next) => {
  if (!getConfig().cloudinaryEnabled) {
    next(new ApiError(503, "UPLOAD_CONFIGURATION_REQUIRED", "Product image uploads are not configured."));
    return;
  }
  next();
};

export const parseImageUpload = upload.single("image");

export const uploadProductImageController = asyncHandler(async (request, response) => {
  const image = await uploadProductImage(request.file);
  sendData(response, { image }, 201);
});

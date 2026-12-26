import { v2 as cloudinary } from "cloudinary";
import { fileTypeFromBuffer } from "file-type";
import { getConfig } from "../config/env.js";
import { ApiError } from "../utils/apiError.js";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function uploadProductImage(file, config = getConfig()) {
  if (!config.cloudinaryEnabled) {
    throw new ApiError(503, "UPLOAD_CONFIGURATION_REQUIRED", "Product image uploads are not configured.");
  }
  if (!file?.buffer?.length) throw new ApiError(400, "IMAGE_REQUIRED", "Choose an image to upload.");
  const detected = await fileTypeFromBuffer(file.buffer);
  if (!detected || !ALLOWED_IMAGE_TYPES.has(detected.mime)) {
    throw new ApiError(415, "UNSUPPORTED_IMAGE_TYPE", "Upload a valid JPEG, PNG, or WebP image.");
  }
  cloudinary.config({
    cloud_name: config.CLOUDINARY_CLOUD_NAME,
    api_key: config.CLOUDINARY_API_KEY,
    api_secret: config.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "paras-confectionary/products", resource_type: "image", allowed_formats: ["jpg", "png", "webp"] },
      (error, result) => {
        if (error) {
          reject(new ApiError(502, "IMAGE_UPLOAD_FAILED", "The image provider could not store this upload."));
          return;
        }
        resolve({ url: result.secure_url, publicId: result.public_id, width: result.width, height: result.height });
      },
    );
    stream.end(file.buffer);
  });
}

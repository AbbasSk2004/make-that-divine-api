import { cloudinary, isCloudinaryConfigured } from "../../config/cloudinary";
import { env } from "../../config/env";
import { AppError, asyncHandler } from "../../middleware/errorHandler";

const DATA_URI = /^data:image\/(png|jpe?g|webp|gif|avif|svg\+xml);base64,[A-Za-z0-9+/=]+$/;

/**
 * POST /api/admin/uploads
 * Body: `{ file: "data:image/png;base64,...", folder?: "portfolio" }`
 *
 * The dashboard sends a base64 data URI, which Cloudinary accepts directly —
 * no multipart parser needed.
 */
export const uploadImage = asyncHandler(async (req, res) => {
  if (!isCloudinaryConfigured) {
    throw new AppError(
      503,
      "Image uploads are not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.",
    );
  }

  const file = req.body?.file;
  if (typeof file !== "string" || !DATA_URI.test(file)) {
    throw new AppError(400, "Provide `file` as a base64 image data URI.");
  }

  const subfolder = typeof req.body?.folder === "string" ? req.body.folder.replace(/[^a-z0-9_-]/gi, "") : "";
  const folder = subfolder ? `${env.cloudinary.folder}/${subfolder}` : env.cloudinary.folder;

  const result = await cloudinary.uploader.upload(file, {
    folder,
    resource_type: "image",
    overwrite: false,
  });

  res.status(201).json({
    url: result.secure_url,
    publicId: result.public_id,
    width: result.width,
    height: result.height,
  });
});

/** DELETE /api/admin/uploads/:publicId — cleans up an asset in Cloudinary. */
export const deleteImage = asyncHandler(async (req, res) => {
  if (!isCloudinaryConfigured) {
    throw new AppError(503, "Image uploads are not configured.");
  }

  const publicId = String(req.params.publicId ?? "").trim();
  if (!publicId) {
    throw new AppError(400, "A Cloudinary publicId is required.");
  }

  const result = await cloudinary.uploader.destroy(publicId);
  res.json({ publicId, result: result.result });
});

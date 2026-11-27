import "server-only";

import { v2 as cloudinary } from "cloudinary";

export function cloudinaryReady() {
  return Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
}

function config() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

export function uploadSignature() {
  const client = config();
  const timestamp = Math.round(Date.now() / 1000);
  const folder = "niko";
  const signature = client.utils.api_sign_request({ timestamp, folder }, process.env.CLOUDINARY_API_SECRET ?? "");
  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME ?? "",
    apiKey: process.env.CLOUDINARY_API_KEY ?? "",
    timestamp,
    folder,
    signature,
  };
}

export async function uploadVideoFromUrl(fileUrl: string, publicId: string) {
  const client = config();
  const result = await client.uploader.upload(fileUrl, {
    resource_type: "video",
    folder: "niko/recordings",
    public_id: publicId,
    overwrite: true,
  });
  return result.public_id;
}

export function signedVideoUrl(publicId: string) {
  const client = config();
  return client.url(publicId, {
    resource_type: "video",
    format: "mp4",
    sign_url: true,
    secure: true,
    expires_at: Math.round(Date.now() / 1000) + 3 * 60 * 60,
  });
}

export function signedFileUrl(publicId: string, resourceType: string) {
  const client = config();
  return client.url(publicId, {
    resource_type: resourceType || "auto",
    sign_url: true,
    secure: true,
    expires_at: Math.round(Date.now() / 1000) + 120,
  });
}

/**
 * Cloudinary Service
 * Handles image uploads and transformations
 */

const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY;
const CLOUDINARY_UPLOAD_PRESET = process.env.CLOUDINARY_UPLOAD_PRESET;

if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_UPLOAD_PRESET) {
  console.warn("Cloudinary credentials not fully configured. Image uploads may fail.");
}

const cloudinaryUploadUrl = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;

export async function uploadImageToCloudinary(base64Data: string, folder?: string): Promise<string> {
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
    throw new Error("Missing Cloudinary configuration");
  }

  const formData = new FormData();
  formData.append("file", `data:image/png;base64,${base64Data}`);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  if (folder) {
    formData.append("folder", folder);
  }

  try {
    const res = await fetch(cloudinaryUploadUrl, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      throw new Error(`Cloudinary upload failed: ${res.statusText}`);
    }

    const data = (await res.json()) as { secure_url: string };
    return data.secure_url;
  } catch (err: any) {
    throw new Error(`Cloudinary upload error: ${err.message}`);
  }
}

export function getCloudinaryUrl(publicId: string, width?: number, height?: number): string {
  if (!CLOUDINARY_CLOUD_NAME) {
    throw new Error("Missing Cloudinary cloud name");
  }

  let url = `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/fetch/${publicId}`;
  if (width && height) {
    url = `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/fetch/w_${width},h_${height},c_fill/${publicId}`;
  }
  return url;
}

export function deleteCloudinaryImage(publicId: string): Promise<void> {
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY) {
    throw new Error("Missing Cloudinary credentials for deletion");
  }

  // Note: Direct deletion from client is not secure; this should be called from backend only
  // Implementation would require signing requests with your API secret
  console.warn("Direct image deletion not implemented. Use Cloudinary dashboard or backend signed requests.");
  return Promise.resolve();
}

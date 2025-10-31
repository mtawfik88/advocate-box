/**
 * Storage utility for uploading files to S3
 */

const API_URL = "/api/storage";

export interface StorageUploadResult {
  key: string;
  url: string;
}

/**
 * Upload a file to S3 storage
 * @param relKey - Relative key/path for the file in S3
 * @param data - File data as ArrayBuffer or Blob
 * @param contentType - MIME type of the file
 * @returns Promise with the uploaded file's key and URL
 */
export async function storagePut(
  relKey: string,
  data: ArrayBuffer | Blob,
  contentType?: string
): Promise<StorageUploadResult> {
  const formData = new FormData();
  
  const blob = data instanceof ArrayBuffer ? new Blob([data], { type: contentType }) : data;
  formData.append("file", blob, relKey.split("/").pop() || "file");
  formData.append("key", relKey);
  
  if (contentType) {
    formData.append("contentType", contentType);
  }

  const response = await fetch(`${API_URL}/upload`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Upload failed: ${response.statusText}`);
  }

  const result = await response.json();
  return result;
}

/**
 * Get a presigned URL for downloading a file from S3
 * @param relKey - Relative key/path for the file in S3
 * @param expiresIn - Expiration time in seconds (default: 3600)
 * @returns Promise with the file's key and presigned URL
 */
export async function storageGet(
  relKey: string,
  expiresIn: number = 3600
): Promise<StorageUploadResult> {
  const response = await fetch(
    `${API_URL}/get?key=${encodeURIComponent(relKey)}&expiresIn=${expiresIn}`
  );

  if (!response.ok) {
    throw new Error(`Get URL failed: ${response.statusText}`);
  }

  const result = await response.json();
  return result;
}


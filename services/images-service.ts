import axios from "axios";

const cloudName = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
const uploadPreset = "expense-tracker-image";
const maxImageBytes = 10 * 1024 * 1024;
const allowedFolders = new Set([
  "transactions",
  "wallets",
  "expense-tracker-users",
  "users",
]);
const mimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const extensionMimeTypes: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export const uploadFileToCloudinary = async (
  file:
    | { uri?: string; mimeType?: string | null; fileSize?: number | null }
    | string,
  folderName: string
): Promise<{ success: boolean; data?: string | null; msg?: string }> => {
  if (typeof __DEV__ !== "undefined" && __DEV__ && process.env.EXPO_PUBLIC_FINOTE_LAN)
    return { success: false, msg: "Local testing disables uploads." };
  try {
    if (!file) return { success: true, data: null };
    if (typeof file === "string") {
      return { success: true, data: file };
    }
    if (!file.uri) return { success: false, msg: "Select a valid image." };
    if (
      !cloudName ||
      !/^[A-Za-z0-9_-]+$/.test(cloudName) ||
      !allowedFolders.has(folderName)
    ) {
      return { success: false, msg: "Image upload is not configured safely." };
    }
    if (
      file.fileSize != null &&
      (!Number.isSafeInteger(file.fileSize) || file.fileSize > maxImageBytes)
    ) {
      return { success: false, msg: "Images must be 10 MB or smaller." };
    }
    if (!/^(file|content|ph):\/\//.test(file.uri)) {
      return { success: false, msg: "Select an image stored on this device." };
    }

    const extension = file.uri.split(".").pop()?.toLowerCase() ?? "";
    const mimeType = file.mimeType ?? extensionMimeTypes[extension] ?? "image/jpeg";
    if (!mimeTypes.has(mimeType)) {
      return { success: false, msg: "Use a JPEG, PNG, or WebP image." };
    }

    const formData = new FormData();
    formData.append("file", {
        uri: file.uri,
        type: mimeType,
        name: file.uri.split("/").pop() || `image.${extension || "jpg"}`,
    } as any);

    formData.append("upload_preset", uploadPreset);
    formData.append("folder", folderName);
    const response = await axios.post(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    const secureUrl = response.data?.secure_url;
    if (
      typeof secureUrl !== "string" ||
      !secureUrl.startsWith("https://res.cloudinary.com/")
    ) {
      return { success: false, msg: "Image upload returned an invalid URL." };
    }
    return { success: true, data: secureUrl };
  } catch {
    return { success: false, msg: "Cloudinary image upload failed." };
  }
};

export const getProfileImage = (file: any) => {
  if (file && typeof file === "string") return file;
  if (file && typeof file === "object") return file.uri;

  return require("../public/images/defaultAvatar.png");
};

export const getFilePath = (file: any) => {
  if (file && typeof file === "string") return file;
  if (file && typeof file === "object") return file.uri;

  return null;
};

import apiClient from "./client";

export const IMAGE_TYPES = "image/jpeg,image/png,image/webp";

export const uploadImage = async (destination, file) => {
  if (!IMAGE_TYPES.split(",").includes(file.type) || file.size > 5 * 1024 * 1024 || !file.size) {
    throw new Error("Choose a JPEG, PNG, or WebP image up to 5 MB.");
  }
  const { data } = await apiClient.post(`/api/images/${destination}`, file, {
    headers: { "Content-Type": file.type },
    timeout: 25000,
  });
  return data.url;
};

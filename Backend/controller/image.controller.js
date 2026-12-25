import { v2 as cloudinary } from "cloudinary";

export const uploadImage = (folder) => async (req, res) => {
  if (!Buffer.isBuffer(req.body) || !req.body.length) {
    return res.status(400).json({ message: "Choose an image to upload." });
  }

  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    return res.status(503).json({ message: "Image uploads are not configured." });
  }

  try {
    const image = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({
        cloud_name: CLOUDINARY_CLOUD_NAME,
        api_key: CLOUDINARY_API_KEY,
        api_secret: CLOUDINARY_API_SECRET,
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        folder,
        timeout: 15000,
      }, (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
      stream.on("error", reject);
      stream.end(req.body);
    });
    return res.status(201).json({ url: image.secure_url });
  } catch (error) {
    if (error?.http_code === 400) {
      return res.status(400).json({ message: "Choose a valid JPEG, PNG, or WebP image." });
    }
    console.error("Cloudinary upload failed", { status: error?.http_code });
    return res.status(502).json({ message: "Image upload failed. Please try again." });
  }
};

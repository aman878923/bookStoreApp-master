import express from "express";
import { authenticateJWT, requireAdmin } from "../middleware/auth.js";
import { uploadImage } from "../controller/image.controller.js";

const router = express.Router();
const formats = ["image/jpeg", "image/png", "image/webp"];
const parseImage = express.raw({ type: formats, limit: "5mb", inflate: false });
const requireImage = (req, res, next) => {
  if (!req.is(formats)) {
    return res.status(415).json({ message: "Choose a JPEG, PNG, or WebP image." });
  }
  next();
};

router.post("/book-cover", authenticateJWT, requireAdmin, requireImage, parseImage, uploadImage("bookwonder/covers"));
router.post("/profile-photo", authenticateJWT, requireImage, parseImage, uploadImage("bookwonder/profiles"));
router.use((error, req, res, next) => {
  if (error.type === "entity.too.large") {
    return res.status(413).json({ message: "Images must be 5 MB or smaller." });
  }
  next(error);
});

export default router;

import { Router } from "express";
import multer from "multer";
import cloudinary from "../config/cloudinary.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (file.mimetype.startsWith("image/")) {
      callback(null, true);
    } else {
      callback(new Error("Only image files are allowed"));
    }
  },
});

router.post("/image", upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Choose an image to upload." });
  }

  cloudinary.uploader
    .upload(
      `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`,
      {
        folder: "pulseworks/tasks",
        resource_type: "image",
      }
    )
    .then((result) =>
      res.status(201).json({
        url: result.secure_url,
        publicId: result.public_id,
      })
    )
    .catch((error) =>
      res.status(500).json({ message: "Unable to upload image.", error: error.message })
    );
});

router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError || error.message === "Only image files are allowed") {
    return res.status(400).json({ message: error.message });
  }
  next(error);
});

export default router;

import express, { Request, Response } from "express";
import { upload } from "../../config/storage";
import mediaController from "./media";
import { json } from "../../middleware/src/middlewareFactory";

const router = express.Router({ mergeParams: true });

// Upload single file
router.post(
  "/single",
  upload.single("file"),
  async (req: Request, res: Response) => {
    return await mediaController.uploadFile(req, res);
  }
);

// Upload multiple files
router.post(
  "/multiple",
  upload.array("files", 10), // Max 10 files
  async (req: Request, res: Response) => {
    return await mediaController.uploadMultiple(req, res);
  }
);

// Delete file by URL (using POST since DELETE with body can be problematic)
router.post("/delete", json(mediaController.delete));

export { router };


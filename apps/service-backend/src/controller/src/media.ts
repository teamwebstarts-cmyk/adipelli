import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { IMedia } from "../../models/src/media";

const router = express.Router();

const add = async (req: Request) => {
  const { filename, mimeType, url, uploadedBy, size, tags } = req.body;
  const Media = (req as any).models.media;

  // Validate required fields
  if (!filename) {
    throw new Exception("Filename is required", Exception.Type.InvalidParam);
  }

  if (!url) {
    throw new Exception("URL is required", Exception.Type.InvalidParam);
  }

  const newMedia: Partial<IMedia> = {
    filename,
    mimeType,
    url,
    uploadedBy,
    size,
    tags: tags || [],
    createdAt: new Date(),
  };

  try {
    // Save the media to the database
    const mediaInstance = new Media(newMedia);
    const savedMedia = await mediaInstance.save();

    return {
      media: {
        _id: savedMedia._id,
        filename: savedMedia.filename,
        mimeType: savedMedia.mimeType,
        url: savedMedia.url,
        size: savedMedia.size,
        tags: savedMedia.tags,
      }
    };
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Media creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};


const find = async (req: Request) => {
  const Media = (req as any).models.media;
  const { filename, mimeType, uploadedBy, tag, startDate, endDate } = req.query;

  // Build filter object
  const filter: any = {};
  if (filename) filter.filename = { $regex: new RegExp(filename as string, 'i') };
  if (mimeType) filter.mimeType = mimeType;
  if (uploadedBy) filter.uploadedBy = uploadedBy;
  if (tag) filter.tags = tag;

  // Date range filter
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate as string);
    if (endDate) filter.createdAt.$lte = new Date(endDate as string);
  }

  const mediaFiles = await Media.find(filter)
    .populate('uploadedBy', 'name email')
    .sort({ createdAt: -1 });

  return mediaFiles;
};

const get = async (req: Request) => {
  const { id } = req.params;
  const Media = (req as any).models.media;
  const media = await Media.findById(id)
    .populate('uploadedBy', 'name email');

  if (!media) {
    throw new Exception("Media not found", Exception.Type.NotFound);
  }

  return media;
};

const update = async (req: Request) => {
  const { id } = req.params;
  const { filename, mimeType, url, tags } = req.body;
  const Media = (req as any).models.media;

  const media = await Media.findById(id);
  if (!media) {
    throw new Exception("Media not found", Exception.Type.NotFound);
  }

  // Update allowed fields
  if (filename !== undefined) media.filename = filename;
  if (mimeType !== undefined) media.mimeType = mimeType;
  if (url !== undefined) media.url = url;
  if (tags !== undefined) media.tags = tags;

  const updatedMedia = await media.save();
  return updatedMedia;
};

const addTags = async (req: Request) => {
  const { id } = req.params;
  const { tags } = req.body;
  const Media = (req as any).models.media;

  if (!tags || !Array.isArray(tags) || tags.length === 0) {
    throw new Exception("Valid tags array is required", Exception.Type.InvalidParam);
  }

  const media = await Media.findById(id);
  if (!media) {
    throw new Exception("Media not found", Exception.Type.NotFound);
  }

  // Add new tags (avoid duplicates)
  const existingTags = new Set(media.tags || []);
  tags.forEach(tag => existingTags.add(tag));
  media.tags = Array.from(existingTags);

  await media.save();

  return media;
};

const removeTags = async (req: Request) => {
  const { id } = req.params;
  const { tags } = req.body;
  const Media = (req as any).models.media;

  if (!tags || !Array.isArray(tags) || tags.length === 0) {
    throw new Exception("Valid tags array is required", Exception.Type.InvalidParam);
  }

  const media = await Media.findById(id);
  if (!media) {
    throw new Exception("Media not found", Exception.Type.NotFound);
  }

  // Remove specified tags
  media.tags = (media.tags || []).filter((tag: string) => !tags.includes(tag));

  await media.save();

  return media;
};

const getByTags = async (req: Request) => {
  const Media = (req as any).models.media;
  const { tags } = req.query;

  if (!tags) {
    throw new Exception("Tags parameter is required", Exception.Type.InvalidParam);
  }

  // Split tags if provided as comma-separated string
  const tagArray = typeof tags === 'string' ? tags.split(',') : tags;

  const mediaFiles = await Media.find({
    tags: { $in: tagArray }
  })
    .populate('uploadedBy', 'name email')
    .sort({ createdAt: -1 });

  return mediaFiles;
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const Media = (req as any).models.media;

  const media = await Media.findByIdAndDelete(id);
  if (!media) {
    throw new Exception("Media not found", Exception.Type.NotFound);
  }

  return media;
};

const bulkDelete = async (req: Request) => {
  const { ids } = req.body;
  const Media = (req as any).models.media;

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    throw new Exception("Valid ids array is required", Exception.Type.InvalidParam);
  }

  const result = await Media.deleteMany({
    _id: { $in: ids }
  });

  return { deletedCount: result.deletedCount };
};

router.post("/", json(add));
router.get("/", json(find));
router.get("/by-tags", json(getByTags));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.post("/:id/tags", json(addTags));
router.delete("/:id/tags", json(removeTags));
router.delete("/bulk", json(bulkDelete));
router.delete("/:id", json(remove));

export { router, add };


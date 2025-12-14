import { Request, Response } from 'express';
import { uploadToGCS, deleteFromGCS } from '../../config/storage';
import { Exception } from "../../utils/src/exception";

// Helper function to map Exception types to HTTP status codes
function getStatusCode(exceptionType: Exception.Type): number {
  switch (exceptionType) {
    case Exception.Type.InvalidParam:
      return 400;
    case Exception.Type.AlreadyExists:
      return 409;
    case Exception.Type.NotFound:
      return 404;
    case Exception.Type.AuthFailed:
      return 403;
    case Exception.Type.InvalidData:
      return 401;
    case Exception.Type.SessionConflict:
      return 409;
    case Exception.Type.InternalError:
    default:
      return 500;
  }
}

/**
 * Upload a single file (image or document)
 */
const uploadFile = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (!user || !user._id) {
      throw new Exception('Authentication required', Exception.Type.AuthFailed);
    }

    if (!req.file) {
      throw new Exception('No file provided', Exception.Type.InvalidParam);
    }

    const file = req.file;
    
    // Determine folder based on file type
    const folder = file.mimetype.startsWith('image/') ? 'store-photos' : 'documents';

    // Upload to Google Cloud Storage
    const publicUrl = await uploadToGCS(file, folder);

    // Return just the URL (no need to save Media record)
    return res.status(201).json({
      url: publicUrl,
      originalName: file.originalname,
    });
  } catch (err: any) {
    console.error('[Media] Upload error:', err);
    if (err instanceof Exception) {
      const statusCode = getStatusCode(err.type);
      return res.status(statusCode).json({ message: err.message });
    }
    return res.status(500).json({ 
      message: err.message || 'Failed to upload file' 
    });
  }
};

/**
 * Upload multiple files
 */
const uploadMultiple = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (!user || !user._id) {
      throw new Exception('Authentication required', Exception.Type.AuthFailed);
    }

    if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
      throw new Exception('No files provided', Exception.Type.InvalidParam);
    }

    const files = req.files as Express.Multer.File[];
    const uploadedMedia = [];

    for (const file of files) {
      // Determine folder based on file type
      const folder = file.mimetype.startsWith('image/') ? 'store-photos' : 'documents';

      try {
        // Upload to Google Cloud Storage
        const publicUrl = await uploadToGCS(file, folder);

        // Return just the URL (no need to save Media record)
        uploadedMedia.push({
          url: publicUrl,
          originalName: file.originalname,
        });
      } catch (uploadErr: any) {
        console.error(`Failed to upload file ${file.originalname}:`, uploadErr);
        // Continue with other files
      }
    }

    if (uploadedMedia.length === 0) {
      throw new Exception('No files were uploaded successfully', Exception.Type.InternalError);
    }

    return res.status(201).json(uploadedMedia);
  } catch (err: any) {
    console.error('[Media] Multiple upload error:', err);
    if (err instanceof Exception) {
      const statusCode = getStatusCode(err.type);
      return res.status(statusCode).json({ message: err.message });
    }
    return res.status(500).json({ 
      message: err.message || 'Failed to upload files' 
    });
  }
};

/**
 * Delete file by URL
 * Since we're not storing Media records, we delete directly from GCS using the URL
 */
const deleteMedia = async (req: Request) => {
  const user = (req as any).user;
  const { url } = req.body; // Accept URL in request body instead of ID

  if (!user || !user._id) {
    throw new Exception('Authentication required', Exception.Type.AuthFailed);
  }

  if (!url) {
    throw new Exception('File URL is required', Exception.Type.InvalidParam);
  }

  // Delete from Google Cloud Storage
  try {
    await deleteFromGCS(url);
    return { message: 'File deleted successfully', url };
  } catch (err: any) {
    console.error('Failed to delete file from GCS:', err);
    throw new Exception(`Failed to delete file: ${err?.message || err}`, Exception.Type.InternalError);
  }
};

export default {
  uploadFile,
  uploadMultiple,
  delete: deleteMedia,
};


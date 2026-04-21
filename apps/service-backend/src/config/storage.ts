import { Storage } from '@google-cloud/storage';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { config } from '../utils/src/config';

// Initialize Google Cloud Storage
// Supports both JSON key file path OR credentials via environment variables
const getStorageConfig = () => {
  const projectId = process.env.GCS_PROJECT_ID;
  const bucketName = process.env.GCS_BUCKET_NAME;

  if (!projectId || !bucketName) {
    throw new Error('GCS_PROJECT_ID and GCS_BUCKET_NAME must be set in environment variables');
  }

  // Option 1: Use JSON key file path (recommended)
  const keyFile = process.env.GCS_KEY_FILE;
  if (keyFile) {
    // Resolve path relative to project root (apps/service-backend/)
    let keyFilePath: string;
    if (path.isAbsolute(keyFile)) {
      keyFilePath = keyFile;
    } else {
      // Resolve relative to apps/service-backend/ directory
      keyFilePath = path.resolve(__dirname, '../../', keyFile);
    }

    // Verify the file exists
    if (!fs.existsSync(keyFilePath)) {
      console.error(`GCS key file not found at: ${keyFilePath}`);
      console.error(`Resolved from: ${keyFile} (relative to ${__dirname})`);
      throw new Error(`GCS key file not found at: ${keyFilePath}`);
    }

    console.log(`Loading GCS credentials from: ${keyFilePath}`);
    console.log(`Using bucket: ${bucketName}, project: ${projectId}`);

    return {
      storage: new Storage({
        projectId,
        keyFilename: keyFilePath,
      }),
      bucketName,
    };
  }

  // Option 2: Use credentials from environment variables
  const clientEmail = process.env.GCS_CLIENT_EMAIL;
  const privateKey = process.env.GCS_PRIVATE_KEY;

  if (clientEmail && privateKey) {
    // Replace escaped newlines in private key
    const formattedPrivateKey = privateKey.replace(/\\n/g, '\n');

    return {
      storage: new Storage({
        projectId,
        credentials: {
          client_email: clientEmail,
          private_key: formattedPrivateKey,
        },
      }),
      bucketName,
    };
  }

  throw new Error('Either GCS_KEY_FILE or (GCS_CLIENT_EMAIL and GCS_PRIVATE_KEY) must be set');
};

let storage: Storage;
let bucketName: string;
let bucket: any;

try {
  const config = getStorageConfig();
  storage = config.storage;
  bucketName = config.bucketName;
  bucket = storage.bucket(bucketName);
  console.log(`GCS Storage initialized successfully with bucket: ${bucketName}`);
} catch (error: any) {
  console.error('Failed to initialize GCS Storage:', error);
  console.error('Error details:', {
    message: error?.message,
    stack: error?.stack,
    GCS_PROJECT_ID: process.env.GCS_PROJECT_ID,
    GCS_BUCKET_NAME: process.env.GCS_BUCKET_NAME,
    GCS_KEY_FILE: process.env.GCS_KEY_FILE,
  });
  throw error;
}

// Multer configuration for memory storage
// Files will be stored in memory temporarily before uploading to GCS
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const mimeType = String(file.mimetype || '').toLowerCase();
    const extension = path.extname(file.originalname || '').toLowerCase();

    // Allow common image mimes (including modern mobile formats), plus PDF/DOC/DOCX.
    const allowedMimes = new Set([
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]);

    const allowedByExtension = new Set([
      '.jpg',
      '.jpeg',
      '.png',
      '.gif',
      '.webp',
      '.heic',
      '.heif',
      '.pdf',
      '.doc',
      '.docx',
    ]);

    const isImageMime = mimeType.startsWith('image/');
    const isAllowedMime = isImageMime || allowedMimes.has(mimeType);
    const isFallbackOctetStream = mimeType === 'application/octet-stream' && allowedByExtension.has(extension);

    if (isAllowedMime || isFallbackOctetStream) {
      cb(null, true);
    } else {
      cb(
        new Error(
          `Invalid file type (${mimeType || 'unknown'}). Allowed: images, PDF, DOC, DOCX.`
        )
      );
    }
  },
});

/**
 * Upload file to Google Cloud Storage
 * @param file - Multer file object
 * @param folder - Folder name in bucket (e.g., 'store-photos', 'documents')
 * @returns Public URL of uploaded file
 */
export const uploadToGCS = async (
  file: Express.Multer.File,
  folder: string = 'uploads'
): Promise<string> => {
  if (!file) {
    throw new Error('No file provided');
  }

  // Generate unique filename
  const timestamp = Date.now();
  const ext = path.extname(file.originalname);
  const filename = `${folder}/${timestamp}-${Math.random().toString(36).substring(7)}${ext}`;

  // Create a blob in the bucket
  const blob = bucket.file(filename);

  // Check if bucket has uniform bucket-level access
  // If it does, we don't need to set ACL per file
  let uploadOptions: any = {
    resumable: false,
    metadata: {
      contentType: file.mimetype,
    },
  };

  // Only set predefinedAcl if bucket doesn't have uniform access
  // If uniform access is enabled, bucket-level IAM handles permissions
  try {
    const [metadata] = await bucket.getMetadata();
    const uniformBucketLevelAccess = metadata.iamConfiguration?.uniformBucketLevelAccess?.enabled;

    if (!uniformBucketLevelAccess) {
      // Bucket uses ACLs - set file as public during upload
      uploadOptions.predefinedAcl = 'publicRead';
    } else {
      console.log('Bucket has uniform bucket-level access enabled - using bucket-level permissions');
    }
  } catch (err) {
    // If we can't check metadata, try with predefinedAcl anyway
    console.warn('Could not check bucket metadata, attempting with predefinedAcl:', err);
    uploadOptions.predefinedAcl = 'publicRead';
  }

  return new Promise((resolve, reject) => {
    const blobStream = blob.createWriteStream(uploadOptions);

    blobStream.on('error', (err: any) => {
      console.error('GCS upload error:', err);
      console.error('Error details:', {
        message: err?.message,
        code: err?.code,
        errors: err?.errors,
        bucket: bucketName,
        filename,
      });
      
      // Provide helpful error message for permission issues
      if (err?.code === 403) {
        const serviceAccount = process.env.GCS_CLIENT_EMAIL || 'your-service-account';
        const errorMsg = `Permission denied. The service account needs Storage Admin or Storage Object Admin role on bucket '${bucketName}'. ` +
          `Grant permissions to: ${serviceAccount} in Google Cloud Console → Cloud Storage → Buckets → ${bucketName} → Permissions`;
        console.error(errorMsg);
        reject(new Error(errorMsg));
      } else {
        reject(new Error(`Failed to upload file to cloud storage: ${err?.message || String(err)}`));
      }
    });

    blobStream.on('finish', async () => {
      try {
        // Verify file was uploaded successfully
        const [exists] = await blob.exists();
        if (!exists) {
          reject(new Error('File upload completed but file does not exist'));
          return;
        }

        // Generate Signed URL instead of relying on public access
        // This ensures the file is accessible even if the bucket is private
        try {
          const [signedUrl] = await blob.getSignedUrl({
            action: 'read',
            expires: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
          });

          console.log(`File uploaded successfully (Signed URL): ${signedUrl}`);
          resolve(signedUrl);
        } catch (signErr: any) {
          console.error('Failed to generate signed URL:', signErr);
          // Fallback to public URL construction if signing fails (e.g. no credentials for signing)
          const publicUrl = `https://storage.googleapis.com/${bucketName}/${filename}`;
          console.log(`Fallback to public URL: ${publicUrl}`);
          resolve(publicUrl);
        }

      } catch (err: any) {
        console.error('Error in upload finish handler:', err);
        const errorMessage = err?.message || String(err);
        reject(new Error(`Failed to generate URL: ${errorMessage}`));
      }
    });

    // Write file buffer to stream
    blobStream.end(file.buffer);
  });
};

/**
 * Delete file from Google Cloud Storage
 * @param fileUrl - Public or signed URL of the file (e.g. from upload)
 */
export const deleteFromGCS = async (fileUrl: string): Promise<void> => {
  try {
    if (!fileUrl || typeof fileUrl !== 'string') {
      throw new Error('Invalid file URL');
    }

    // Extract object path from URL (handles both public and signed URLs)
    // Signed URLs: https://storage.googleapis.com/BUCKET/path/to/file?X-Goog-...
    // Public URLs: https://storage.googleapis.com/BUCKET/path/to/file
    const urlParts = fileUrl.split(`${bucketName}/`);
    if (urlParts.length < 2) {
      throw new Error(`Invalid file URL: must contain bucket name '${bucketName}'`);
    }

    // Get path after bucket; signed URLs have query params that must be stripped
    let objectName = urlParts[1].trim();
    const queryIndex = objectName.indexOf('?');
    if (queryIndex !== -1) {
      objectName = objectName.substring(0, queryIndex);
    }
    // Decode in case path had encoded characters
    try {
      objectName = decodeURIComponent(objectName);
    } catch {
      // keep as-is if decode fails
    }

    if (!objectName) {
      throw new Error('Could not extract object name from file URL');
    }

    const file = bucket.file(objectName);

    const [exists] = await file.exists();
    if (!exists) {
      console.log(`File ${objectName} already deleted or not found in GCS - treating as success`);
      return;
    }

    await file.delete();
    console.log(`File ${objectName} deleted successfully`);
  } catch (err: any) {
    // 404 from GCS means file already gone - treat as success so remove document doesn't fail
    if (err?.code === 404 || err?.message?.includes('No such object')) {
      console.log('File not found in GCS (already deleted) - treating as success');
      return;
    }
    console.error('Error deleting file from GCS:', err);
    throw new Error(`Failed to delete file from cloud storage: ${err?.message || err}`);
  }
};

export { bucket, storage, bucketName };


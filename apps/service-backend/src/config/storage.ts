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
    // Allow images and documents
    const allowedMimes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];

    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images and PDF documents are allowed.'));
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

        // Try to make the file public
        // If this fails, we'll still return the URL (bucket might have public access policy)
        try {
          await blob.makePublic();
          console.log(`File ${filename} made public successfully`);
        } catch (makePublicErr: any) {
          // Log but don't fail - file might already be public or bucket might have public access policy
          const errorMessage = makePublicErr?.message || String(makePublicErr);
          console.warn(`Could not make file public (this is OK if bucket has public access): ${errorMessage}`);

          // Check if file is already public by trying to get metadata
          try {
            const [metadata] = await blob.getMetadata();
            console.log('File uploaded successfully, metadata retrieved');

            // Check if file is already public
            const acl = await blob.acl.get({ entity: 'allUsers' }).catch(() => null);
            if (acl) {
              console.log('File is already publicly accessible');
            }
          } catch (metaErr: any) {
            console.warn('Could not verify file metadata:', metaErr?.message || metaErr);
            // Continue anyway - file exists, URL should work if bucket allows public access
          }
        }

        // Get public URL (works even if makePublic() failed, as long as bucket allows public access)
        const publicUrl = `https://storage.googleapis.com/${bucketName}/${filename}`;
        console.log(`File uploaded successfully: ${publicUrl}`);
        resolve(publicUrl);
      } catch (err: any) {
        console.error('Error in upload finish handler:', err);
        const errorMessage = err?.message || String(err);
        reject(new Error(`Failed to generate public URL: ${errorMessage}`));
      }
    });

    // Write file buffer to stream
    blobStream.end(file.buffer);
  });
};

/**
 * Delete file from Google Cloud Storage
 * @param fileUrl - Public URL of the file
 */
export const deleteFromGCS = async (fileUrl: string): Promise<void> => {
  try {
    // Extract filename from URL
    const urlParts = fileUrl.split(`${bucketName}/`);
    if (urlParts.length < 2) {
      throw new Error('Invalid file URL');
    }

    const filename = urlParts[1];
    const file = bucket.file(filename);

    await file.delete();
    console.log(`File ${filename} deleted successfully`);
  } catch (err) {
    console.error('Error deleting file from GCS:', err);
    throw new Error('Failed to delete file from cloud storage');
  }
};

export { bucket, storage, bucketName };


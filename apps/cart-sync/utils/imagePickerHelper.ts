import Alert from './figmaAlert';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';

export interface PickedFile {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

/** Current expo-image-picker media type (replaces deprecated MediaTypeOptions). */
const PHOTO_MEDIA_TYPES: ImagePicker.MediaType[] = ['images'];

const GALLERY_QUALITY = 0.4;
const CAMERA_QUALITY = 0.8;

const getMimeTypeFromName = (name?: string | null): string | null => {
  if (!name) return null;
  const ext = name.split(".").pop()?.toLowerCase();
  if (!ext) return null;

  const mimeByExt: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    gif: "image/gif",
    webp: "image/webp",
    heic: "image/heic",
    heif: "image/heif",
    pdf: "application/pdf",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  };

  return mimeByExt[ext] || null;
};

const assetToPickedFile = (asset: ImagePicker.ImagePickerAsset, prefix = 'photo'): PickedFile => ({
  uri: asset.uri,
  name: asset.fileName || `${prefix}_${Date.now()}.jpg`,
  type: asset.mimeType || getMimeTypeFromName(asset.fileName) || 'image/jpeg',
  size: asset.fileSize,
});

/**
 * Take a photo with the device camera.
 */
export const pickPhotoFromCamera = async (options?: { allowsEditing?: boolean; aspect?: [number, number] }): Promise<PickedFile | null> => {
  try {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Camera permission is required');
      return null;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: PHOTO_MEDIA_TYPES,
      quality: CAMERA_QUALITY,
      allowsEditing: options?.allowsEditing ?? false,
      aspect: options?.aspect,
    });

    if (result.canceled || !result.assets?.[0]) {
      return null;
    }

    return assetToPickedFile(result.assets[0]);
  } catch (error) {
    console.error('Camera picker error:', error);
    Alert.alert('Error', 'Failed to open camera. Please try again.');
    return null;
  }
};

/**
 * Pick a photo from the gallery. Falls back to DocumentPicker when ImagePicker
 * is unavailable (same approach as store setup).
 */
export const pickPhotoFromGallery = async (options?: { allowsEditing?: boolean; aspect?: [number, number] }): Promise<PickedFile | null> => {
  try {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Gallery permission is required to select photos.');
      return null;
    }

    const imgResult = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: PHOTO_MEDIA_TYPES,
      quality: GALLERY_QUALITY,
      allowsEditing: options?.allowsEditing ?? false,
      aspect: options?.aspect,
    });

    if (!imgResult.canceled && imgResult.assets?.[0]) {
      return assetToPickedFile(imgResult.assets[0]);
    }
    if (imgResult.canceled) {
      return null;
    }
  } catch (error) {
    console.warn('ImagePicker failed, falling back to DocumentPicker', error);
  }

  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'image/*',
      copyToCacheDirectory: true,
      multiple: false,
    });

    if (result.canceled || !result.assets?.[0]) {
      return null;
    }

    const asset = result.assets[0];
    if (!asset.uri || !asset.name) {
      return null;
    }

    return {
      uri: asset.uri,
      name: asset.name,
      type: asset.mimeType || 'image/jpeg',
      size: asset.size,
    };
  } catch (error: any) {
    if (error?.code === 'DOCUMENT_PICKER_CANCELED') {
      return null;
    }
    console.error('Document picker error:', error);
    Alert.alert('Error', error?.message || 'Failed to pick photo. Please try again.');
    return null;
  }
};

/**
 * Pick image from camera or gallery (Figma bottom-sheet chooser).
 */
export const pickImage = async (options?: { allowsEditing?: boolean; aspect?: [number, number] }): Promise<PickedFile | null> => {
  return new Promise((resolve) => {
    let settled = false;
    const settle = (file: PickedFile | null) => {
      if (settled) return;
      settled = true;
      resolve(file);
    };

    Alert.alert(
      'Select Photo',
      'Choose an option',
      [
        {
          text: 'Camera',
          onPress: () => {
            void pickPhotoFromCamera(options).then(settle);
          },
        },
        {
          text: 'Gallery',
          onPress: () => {
            void pickPhotoFromGallery(options).then(settle);
          },
        },
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => settle(null),
        },
      ],
      { cancelable: true, onDismiss: () => settle(null) }
    );
  });
};

/**
 * Pick a single photo for store upload (e.g. store setup).
 * Opens the gallery picker directly with DocumentPicker fallback.
 */
export const pickPhotoForStore = async (options?: { allowsEditing?: boolean; aspect?: [number, number] }): Promise<PickedFile | null> => {
  return pickPhotoFromGallery(options);
};

/**
 * Pick multiple images from gallery
 */
export const pickMultipleImages = async (maxFiles: number = 10): Promise<PickedFile[]> => {
  try {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Gallery permission is required');
      return [];
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: PHOTO_MEDIA_TYPES,
      quality: CAMERA_QUALITY,
      allowsEditing: false,
      allowsMultipleSelection: true,
      selectionLimit: maxFiles,
    });

    if (result.canceled || !result.assets) {
      return [];
    }

    return result.assets.map((asset) => assetToPickedFile(asset));
  } catch (error) {
    console.error('Multiple images picker error:', error);
    Alert.alert('Error', 'Failed to pick images');
    return [];
  }
};

/**
 * Pick a document only (no gallery, no camera). For GST and business license uploads.
 * Opens the system document picker for PDF, JPG, or PNG.
 */
export const pickDocumentOnly = async (): Promise<PickedFile | null> => {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: [
        'application/pdf',
        'image/jpeg',
        'image/png',
      ],
      copyToCacheDirectory: true,
      multiple: false,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    const doc = result.assets[0];
    if (!doc.uri || !doc.name) {
      return null;
    }

    return {
      uri: doc.uri,
      name: doc.name,
      type: doc.mimeType || 'application/pdf',
      size: doc.size,
    };
  } catch (error: any) {
    if (error?.code === 'DOCUMENT_PICKER_CANCELED') {
      return null;
    }
    console.error('Document picker error:', error);
    Alert.alert('Error', error?.message || 'Failed to pick document. Please try again.');
    return null;
  }
};

/**
 * Pick a document (PDF, DOC, etc.) or image
 * For images, uses ImagePicker (same as photo upload) to ensure consistent behavior
 * For documents, uses DocumentPicker
 */
export const pickDocument = async (): Promise<PickedFile | null> => {
  return new Promise((resolve) => {
    let settled = false;
    const settle = (file: PickedFile | null) => {
      if (settled) return;
      settled = true;
      resolve(file);
    };

    Alert.alert(
      'Select Document',
      'Choose an option',
      [
        {
          text: 'Take Photo',
          onPress: () => {
            void pickPhotoFromCamera().then((file) =>
              settle(
                file
                  ? {
                      ...file,
                      name: file.name.replace(/^photo_/, 'document_'),
                    }
                  : null
              )
            );
          },
        },
        {
          text: 'Choose from Gallery',
          onPress: () => {
            void pickPhotoFromGallery().then((file) =>
              settle(
                file
                  ? {
                      ...file,
                      name: file.name.replace(/^photo_/, 'document_'),
                    }
                  : null
              )
            );
          },
        },
        {
          text: 'Choose Document',
          onPress: async () => {
            try {
              const permissionResult = await DocumentPicker.getDocumentAsync({
                type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
                copyToCacheDirectory: true,
                multiple: false,
              });

              if (permissionResult.canceled || !permissionResult.assets?.[0]) {
                settle(null);
                return;
              }

              const doc = permissionResult.assets[0];

              if (!doc.uri || !doc.name) {
                Alert.alert('Error', 'Invalid document selected');
                settle(null);
                return;
              }

              settle({
                uri: doc.uri,
                name: doc.name,
                type: doc.mimeType || 'application/pdf',
                size: doc.size,
              });
            } catch (error: any) {
              console.error('Document picker error:', error);

              if (error.code === 'DOCUMENT_PICKER_CANCELED') {
                settle(null);
                return;
              }

              Alert.alert('Error', error.message || 'Failed to pick document. Please try again.');
              settle(null);
            }
          },
        },
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => settle(null),
        },
      ],
      { cancelable: true, onDismiss: () => settle(null) }
    );
  });
};

/**
 * Validate file size (in bytes)
 */
export const validateFileSize = (file: PickedFile, maxSizeMB: number = 5): boolean => {
  if (!file.size) return true;

  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    Alert.alert('File Too Large', `Please select a file smaller than ${maxSizeMB}MB`);
    return false;
  }
  return true;
};

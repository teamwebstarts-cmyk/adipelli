import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';

export interface PickedFile {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

const getMimeTypeFromName = (name?: string): string | null => {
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

/**
 * Pick image from camera or gallery
 */
export const pickImage = async (): Promise<PickedFile | null> => {
  return new Promise((resolve) => {
    Alert.alert(
      'Select Photo',
      'Choose an option',
      [
        {
          text: 'Camera',
          onPress: async () => {
            // Request camera permission
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert('Permission Denied', 'Camera permission is required');
              resolve(null);
              return;
            }

            const result = await ImagePicker.launchCameraAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              quality: 0.8,
              allowsEditing: false,
            });

            if (!result.canceled && result.assets[0]) {
              const asset = result.assets[0];
              resolve({
                uri: asset.uri,
                name: asset.fileName || `photo_${Date.now()}.jpg`,
                type: asset.mimeType || getMimeTypeFromName(asset.fileName) || 'image/jpeg',
                size: asset.fileSize,
              });
            } else {
              resolve(null);
            }
          },
        },
        {
          text: 'Gallery',
          onPress: async () => {
            // Request media library permission
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert('Permission Denied', 'Gallery permission is required');
              resolve(null);
              return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              quality: 0.8,
              allowsEditing: false,
            });

            if (!result.canceled && result.assets[0]) {
              const asset = result.assets[0];
              resolve({
                uri: asset.uri,
                name: asset.fileName || `photo_${Date.now()}.jpg`,
                type: asset.mimeType || getMimeTypeFromName(asset.fileName) || 'image/jpeg',
                size: asset.fileSize,
              });
            } else {
              resolve(null);
            }
          },
        },
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => resolve(null),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(null) }
    );
  });
};

/**
 * Pick a single photo for store upload (e.g. store setup).
 * Uses DocumentPicker for gallery so it works on both Android and iOS (temp fix for
 * ImagePicker gallery permission issues on Android). Only shows "Upload from gallery"
 * and "Take photo" — no document option.
 */
export const pickPhotoForStore = async (): Promise<PickedFile | null> => {
  try {
    // Try ImagePicker first for better compression and UI
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status === 'granted') {
      const imgResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.4, // Compress image significantly to reduce upload time
        allowsEditing: false,
      });
      
      if (!imgResult.canceled && imgResult.assets && imgResult.assets.length > 0) {
        const asset = imgResult.assets[0];
        return {
          uri: asset.uri,
          name: asset.fileName || `photo_${Date.now()}.jpg`,
          type: asset.mimeType || getMimeTypeFromName(asset.fileName) || 'image/jpeg',
          size: asset.fileSize,
        };
      }
      if (imgResult.canceled) return null;
    }
  } catch (error) {
    console.warn('ImagePicker failed, falling back to DocumentPicker', error);
  }

  // Fallback to DocumentPicker
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'image/*',
      copyToCacheDirectory: true,
      multiple: false,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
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
 * Pick multiple images from gallery
 */
export const pickMultipleImages = async (maxFiles: number = 10): Promise<PickedFile[]> => {
  try {
    // Request permission
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Gallery permission is required');
      return [];
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: false,
      allowsMultipleSelection: true,
      selectionLimit: maxFiles,
    });

    if (result.canceled || !result.assets) {
      return [];
    }

    return result.assets.map((asset) => ({
      uri: asset.uri,
      name: asset.fileName || `photo_${Date.now()}.jpg`,
      type: asset.mimeType || getMimeTypeFromName(asset.fileName) || 'image/jpeg',
      size: asset.fileSize,
    }));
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
    Alert.alert(
      'Select Document',
      'Choose an option',
      [
        {
          text: 'Take Photo',
          onPress: async () => {
            // Request camera permission
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert('Permission Denied', 'Camera permission is required');
              resolve(null);
              return;
            }

            const result = await ImagePicker.launchCameraAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              quality: 0.8,
              allowsEditing: false,
            });

            if (!result.canceled && result.assets[0]) {
              const asset = result.assets[0];
              resolve({
                uri: asset.uri,
                name: asset.fileName || `document_${Date.now()}.jpg`,
                type: asset.mimeType || getMimeTypeFromName(asset.fileName) || 'image/jpeg',
                size: asset.fileSize,
              });
            } else {
              resolve(null);
            }
          },
        },
        {
          text: 'Choose from Gallery',
          onPress: async () => {
            // Request media library permission
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert('Permission Denied', 'Gallery permission is required');
              resolve(null);
              return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              quality: 0.8,
              allowsEditing: false,
            });

            if (!result.canceled && result.assets[0]) {
              const asset = result.assets[0];
              resolve({
                uri: asset.uri,
                name: asset.fileName || `document_${Date.now()}.jpg`,
                type: asset.mimeType || getMimeTypeFromName(asset.fileName) || 'image/jpeg',
                size: asset.fileSize,
              });
            } else {
              resolve(null);
            }
          },
        },
        {
          text: 'Choose Document',
          onPress: async () => {
            try {
              // Request document picker permissions if needed (Android 11+)
              const permissionResult = await DocumentPicker.getDocumentAsync({
                type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
                copyToCacheDirectory: true,
                multiple: false,
              });

              if (permissionResult.canceled || !permissionResult.assets || permissionResult.assets.length === 0) {
                resolve(null);
                return;
              }

              const doc = permissionResult.assets[0];
              
              // Validate file exists
              if (!doc.uri || !doc.name) {
                Alert.alert('Error', 'Invalid document selected');
                resolve(null);
                return;
              }

              resolve({
                uri: doc.uri,
                name: doc.name,
                type: doc.mimeType || 'application/pdf',
                size: doc.size,
              });
            } catch (error: any) {
              console.error('Document picker error:', error);
              
              // Provide more specific error messages
              if (error.code === 'DOCUMENT_PICKER_CANCELED') {
                resolve(null);
                return;
              }
              
              const errorMessage = error.message || 'Failed to pick document. Please try again.';
              Alert.alert('Error', errorMessage);
              resolve(null);
            }
          },
        },
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => resolve(null),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(null) }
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


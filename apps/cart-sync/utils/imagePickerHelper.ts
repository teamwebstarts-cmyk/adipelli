import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';

export interface PickedFile {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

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
                type: asset.type || 'image/jpeg',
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
                type: asset.type || 'image/jpeg',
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
      type: asset.type || 'image/jpeg',
      size: asset.fileSize,
    }));
  } catch (error) {
    console.error('Multiple images picker error:', error);
    Alert.alert('Error', 'Failed to pick images');
    return [];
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
                type: asset.type || 'image/jpeg',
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
                type: asset.type || 'image/jpeg',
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
              const result = await DocumentPicker.getDocumentAsync({
                type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
                copyToCacheDirectory: true,
              });

              if (result.canceled || !result.assets || result.assets.length === 0) {
                resolve(null);
                return;
              }

              const doc = result.assets[0];
              resolve({
                uri: doc.uri,
                name: doc.name,
                type: doc.mimeType || 'application/pdf',
                size: doc.size,
              });
            } catch (error: any) {
              console.error('Document picker error:', error);
              Alert.alert('Error', 'Failed to pick document');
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


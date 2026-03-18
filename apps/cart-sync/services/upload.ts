import { apiWithAuth } from './utils';
import { PickedFile } from '../utils/imagePickerHelper';

export interface UploadedFile {
  url: string;
  originalName: string;
}

export class Upload {
  private readonly mountPath: string;

  constructor(mountPath: string) {
    this.mountPath = mountPath;
  }

  /**
   * Upload a single file - returns URL directly
   */
  async uploadFile(file: PickedFile): Promise<UploadedFile> {
    const formData = new FormData();
    
    // Append file to form data
    formData.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.type,
    } as any);

    const response = await apiWithAuth.post(`${this.mountPath}/single`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 90000, // 90s for large images (default 30s causes "unable to connect" on slow networks)
    });

    return response as any;
  }

  /**
   * Upload multiple files - returns URLs directly
   */
  async uploadMultiple(files: PickedFile[]): Promise<UploadedFile[]> {
    const formData = new FormData();
    
    // Append all files to form data
    files.forEach((file, index) => {
      formData.append('files', {
        uri: file.uri,
        name: file.name,
        type: file.type,
      } as any);
    });

    const response = await apiWithAuth.post(`${this.mountPath}/multiple`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 120000, // 120s for multiple files
    });

    return response as any;
  }

  /**
   * Delete file by URL
   */
  async delete(url: string): Promise<{ message: string; url: string }> {
    return await apiWithAuth.post(`${this.mountPath}/delete`, { url }) as { message: string; url: string };
  }
}


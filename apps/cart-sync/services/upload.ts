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
    const normalizedType = this.normalizeMimeType(file.type, file.name);
    
    // Append file to form data
    formData.append('file', {
      uri: file.uri,
      name: file.name,
      type: normalizedType,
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
      const normalizedType = this.normalizeMimeType(file.type, file.name);
      formData.append('files', {
        uri: file.uri,
        name: file.name,
        type: normalizedType,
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

  private normalizeMimeType(type: string | undefined, name: string | undefined): string {
    const normalized = (type || '').trim().toLowerCase();
    if (normalized && normalized.includes('/')) {
      return normalized;
    }

    const ext = (name || '').split('.').pop()?.toLowerCase();
    const mimeByExt: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      webp: 'image/webp',
      heic: 'image/heic',
      heif: 'image/heif',
      pdf: 'application/pdf',
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    };

    if (ext && mimeByExt[ext]) {
      return mimeByExt[ext];
    }

    if (normalized === 'image') {
      return 'image/jpeg';
    }

    return 'application/octet-stream';
  }
}


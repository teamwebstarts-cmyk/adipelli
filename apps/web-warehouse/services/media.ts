import { apiWithAuth } from "./utils";

export class MediaService {
    async upload(file: File): Promise<{ url: string; originalName: string }> {
        const formData = new FormData();
        formData.append('file', file);

        // Uses the configured axios instance which handles auth headers
        // but we need to let the browser set the Content-Type for FormData
        return await apiWithAuth.post('/upload/single', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
    }

    async delete(url: string): Promise<void> {
        return await apiWithAuth.post('/upload/delete', { url });
    }
}

export const mediaService = new MediaService();

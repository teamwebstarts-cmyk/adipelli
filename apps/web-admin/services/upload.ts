import { apiWithAuth } from "./utils";

class UploadService {
    private readonly mountPath: string = "/upload";

    /**
     * Upload a single file
     * @param file The file to upload
     * @returns The uploaded file URL and original name
     */
    async uploadFile(file: File): Promise<{ url: string, originalName: string }> {
        const formData = new FormData();
        formData.append("file", file);

        return apiWithAuth.post(`${this.mountPath}/single`, formData, {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        });
    }

    /**
     * Upload multiple files
     * @param files Array of files to upload
     * @returns Array of uploaded file URLs and original names
     */
    async uploadFiles(files: File[]): Promise<{ url: string, originalName: string }[]> {
        const formData = new FormData();
        files.forEach((file) => formData.append("files", file));

        return apiWithAuth.post(`${this.mountPath}/multiple`, formData, {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        });
    }

    /**
     * Delete a file by URL
     */
    async deleteFile(url: string): Promise<{ message: string }> {
        return apiWithAuth.post(`${this.mountPath}/delete`, { url });
    }
}

export const uploadService = new UploadService();

import path from 'path';
import mime from 'mime-types';

export function mimeType(filePath: string) {
    const ext = path.extname(filePath).toLowerCase();
    return mime.lookup(ext) || 'application/octet-stream';
}

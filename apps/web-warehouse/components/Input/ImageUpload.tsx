import React, { useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import styles from './ImageUpload.module.css';
import CropModal from './CropModal';

interface ImageUploadProps {
    value?: string;
    onChange: (file: File | null, previewUrl: string | null) => void;
    error?: string;
}

const ImageUpload: React.FC<ImageUploadProps> = ({ value, onChange, error }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [preview, setPreview] = useState<string | null>(value || null);
    const [cropModalOpen, setCropModalOpen] = useState(false);
    const [selectedImageSrc, setSelectedImageSrc] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            alert('Please upload an image file');
            return;
        }

        const objectUrl = URL.createObjectURL(file);
        setSelectedImageSrc(objectUrl);
        setCropModalOpen(true);

        // Reset input
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleCropComplete = async (croppedBlob: Blob) => {
        const croppedUrl = URL.createObjectURL(croppedBlob);
        setPreview(croppedUrl);

        // Convert blob to File
        const file = new File([croppedBlob], "campaign-creative.jpg", { type: "image/jpeg" });

        onChange(file, croppedUrl);
        setCropModalOpen(false);
        setSelectedImageSrc(null);
    };

    const handleCancelCrop = () => {
        setCropModalOpen(false);
        setSelectedImageSrc(null);
    };

    // Sync preview with incoming value, but only if we haven't manually cleared it (user interaction)
    // Actually, if value changes from parent, we should update. But if we clear it, we should stay cleared?
    // Let's simplify: only set preview from value if preview is currently null AND we are not in a "cleared" state?
    // Better: Only set preview from value if value changes.
    React.useEffect(() => {
        if (value) {
            setPreview(value);
        }
    }, [value]);

    const handleRemove = (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent triggering upload click
        setPreview(null);
        onChange(null, null);
    };

    return (
        <div className={styles.container}>
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                style={{ display: 'none' }}
            />

            <div
                className={styles.uploadPlaceholder}
                onClick={() => fileInputRef.current?.click()}
            >
                <Upload size={24} className={styles.uploadIcon} />
                <span>{preview ? 'Click to change image' : 'Click to upload image'}</span>
                <span className={styles.subtext}>SVG, PNG, JPG or GIF</span>
            </div>

            {preview && (
                <div className={styles.previewContainer}>
                    <img src={preview} alt="Campaign Creative" className={styles.previewImage} />
                    <button type="button" className={styles.removeButton} onClick={handleRemove} title="Discard Image">
                        <X size={14} />
                    </button>
                </div>
            )}

            {cropModalOpen && selectedImageSrc && (
                <CropModal
                    imageSrc={selectedImageSrc}
                    onCancel={handleCancelCrop}
                    onCropComplete={handleCropComplete}
                />
            )}
            {error && <p className={styles.errorMessage}>{error}</p>}
        </div>
    );
};

export default ImageUpload;

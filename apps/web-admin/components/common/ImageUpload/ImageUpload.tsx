import React, { useRef, useState, useEffect } from 'react';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import styles from './ImageUpload.module.css';

interface ImageUploadProps {
    value?: string; // URL of existing image
    onChange: (file: File | null, previewUrl: string | null) => void;
    error?: string;
    className?: string;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({ value, onChange, error, className }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [preview, setPreview] = useState<string | null>(value || null);

    useEffect(() => {
        setPreview(value || null);
    }, [value]);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const objectUrl = URL.createObjectURL(file);
            setPreview(objectUrl);
            onChange(file, objectUrl);
        }
    };

    const handleRemove = (e: React.MouseEvent) => {
        e.stopPropagation();
        setPreview(null);
        onChange(null, null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const triggerUpload = () => {
        fileInputRef.current?.click();
    };

    return (
        <div className={`${styles.container} ${className || ''}`}>
            <div
                className={`${styles.uploadBox} ${error ? styles.error : ''}`}
                onClick={!preview ? triggerUpload : undefined}
            >
                {preview ? (
                    <div className={styles.previewWrapper}>
                        <img src={preview} alt="Upload preview" className={styles.previewImage} />
                        <button
                            type="button"
                            className={styles.removeBtn}
                            onClick={handleRemove}
                            aria-label="Remove image"
                        >
                            <X size={16} />
                        </button>
                    </div>
                ) : (
                    <div className={styles.placeholder}>
                        <div className={styles.iconWrapper}>
                            <Upload size={24} className={styles.uploadIcon} />
                        </div>
                        <p className={styles.uploadText}>Click to upload image</p>
                        <p className={styles.uploadSubtext}>SVG, PNG, JPG or GIF (max. 5MB)</p>
                    </div>
                )}
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    accept="image/*"
                    className={styles.hiddenInput}
                />
            </div>
            {error && <p className={styles.errorMessage}>{error}</p>}
        </div>
    );
};

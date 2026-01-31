import React, { useRef, useState } from 'react';
import { mediaService } from '../../services/media';
import styles from './ImageUpload.module.css';

interface ImageUploadProps {
    label?: string;
    value?: string;
    onChange: (url: string) => void;
    placeholder?: string;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({ 
    label, 
    value, 
    onChange, 
    placeholder = "Click or drag to upload image" 
}) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        await uploadFile(file);
    };

    const handleDrop = async (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        
        const file = e.dataTransfer.files?.[0];
        if (!file) return;
        await uploadFile(file);
    };

    const uploadFile = async (file: File) => {
        // Basic validation
        if (!file.type.startsWith('image/')) {
            setError('Please upload an image file');
            return;
        }

        if (file.size > 5 * 1024 * 1024) { // 5MB limit
            setError('Image size should be less than 5MB');
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const response = await mediaService.upload(file);
            onChange(response.url);
        } catch (err) {
            console.error('Upload failed:', err);
            setError('Failed to upload image. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleRemove = (e: React.MouseEvent) => {
        e.stopPropagation();
        onChange('');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    return (
        <div className={styles.uploadContainer}>
            {label && <label className={styles.label}>{label}</label>}
            
            <div 
                className={`${styles.dropZone} ${value ? styles.hasImage : ''}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                onDrop={handleDrop}
            >
                {value ? (
                    <>
                        {value.startsWith('linear-gradient') || value.startsWith('url(') ? (
                            <div 
                                className={styles.previewImage} 
                                style={{ background: value, width: '100%', height: '100%' }} 
                            />
                        ) : (
                            <img src={value} alt="Preview" className={styles.previewImage} />
                        )}
                        <button 
                            type="button"
                            className={styles.removeButton}
                            onClick={handleRemove}
                            title="Remove image"
                        >
                            ×
                        </button>
                    </>
                ) : (
                    <div className={styles.placeholder}>
                        <svg className={styles.icon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className={styles.text}>{placeholder}</span>
                        <span className={styles.subText}>Supports JPG, PNG, WEBP (max 5MB)</span>
                    </div>
                )}

                {isLoading && (
                    <div className={styles.loadingOverlay}>
                        Uploading...
                    </div>
                )}
            </div>

            {error && (
                <div style={{ color: '#ef4444', fontSize: '0.875rem' }}>
                    {error}
                </div>
            )}

            <input
                ref={fileInputRef}
                type="file"
                className={styles.hiddenInput}
                accept="image/*"
                onChange={handleFileSelect}
            />
        </div>
    );
};

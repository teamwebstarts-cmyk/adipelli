import React, { useState, useEffect, useRef } from 'react';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { SearchableSelect } from '../../components/common/SearchableSelect/SearchableSelect';
import { Upload, X, Check, AlertCircle, Loader2 } from 'lucide-react';
import styles from './AddProduct.module.css'; // Reusing existing styles
import { categoryService } from '../../services/category';
import { uploadService } from '../../services/upload';
import { type IProduct } from '@adipeli/shared-types/src/product';
import toast from 'react-hot-toast';

interface ProductFormProps {
    initialValues?: Partial<IProduct>;
    onSubmit: (data: any) => Promise<void>;
    submitLabel: string;
    headerAction?: React.ReactNode;
}

interface ImageItem {
    file: File | null;
    preview: string;
}

export const ProductForm: React.FC<ProductFormProps> = ({
    initialValues = {},
    onSubmit,
    submitLabel,
    headerAction
}) => {
    // State
    const [productImages, setProductImages] = useState<ImageItem[]>([]);
    const [name, setName] = useState(initialValues.name || '');
    const [description, setDescription] = useState(initialValues.description || '');
    const [category, setCategory] = useState(initialValues.category || '');
    const [brand, setBrand] = useState(initialValues.brand || '');
    const [sku, setSku] = useState((initialValues as any).sku || '');
    const [upc, setUpc] = useState((initialValues as any).upc || '');

    // UI State
    const [categories, setCategories] = useState<{ value: string, label: string }[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState<{ [key: string]: string }>({});

    const fileInputRef = useRef<HTMLInputElement>(null);

    // Initialize images from initialValues
    useEffect(() => {
        if (initialValues.images && initialValues.images.length > 0) {
            setProductImages(initialValues.images.map(url => ({
                file: null,
                preview: url
            })));
        }
    }, [initialValues.images]);

    // Fetch Categories
    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const data = await categoryService.find({ type: 'products' });
                setCategories(data.map((c: any) => ({
                    value: c.name, // Use Name as value, not ID
                    label: c.name.replace(/_/g, ' ')
                })));
            } catch (error) {
                console.error("Failed to fetch categories", error);
            }
        };
        fetchCategories();
    }, []);
    useEffect(() => {
        return () => {
            productImages.forEach(img => {
                if (img.file) URL.revokeObjectURL(img.preview);
            });
        };
    }, [productImages]);

    const validate = () => {
        const newErrors: { [key: string]: string } = {};
        if (!name.trim()) newErrors.name = 'Product Name is required';
        // Description is optional now
        if (!category) newErrors.category = 'Category is required';
        if (!brand.trim()) newErrors.brand = 'Brand is required';
        if (!sku.trim()) newErrors.sku = 'SKU is required';
        if (!upc.trim()) newErrors.upc = 'UPC is required';
        // Images are now optional

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleImageSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        setErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors.images;
            return newErrors;
        });

        const newItems: ImageItem[] = Array.from(files).map(file => ({
            file,
            preview: URL.createObjectURL(file)
        }));

        setProductImages(prev => [...prev, ...newItems]);

        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleRemoveImage = (index: number) => {
        setProductImages(prev => {
            const newItems = [...prev];
            const removed = newItems[index];
            if (removed.file) {
                URL.revokeObjectURL(removed.preview);
            }
            newItems.splice(index, 1);
            return newItems;
        });
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setIsSubmitting(true);

        try {
            // 1. Prepare Images
            const filesToUpload = productImages
                .filter(img => img.file !== null)
                .map(img => img.file!);

            let finalImageUrls: string[] = productImages
                .filter(img => img.file === null)
                .map(img => img.preview);

            // 2. Upload new
            if (filesToUpload.length > 0) {
                setIsUploading(true);
                const uploadedResults = await uploadService.uploadFiles(filesToUpload);
                const uploadedUrls = uploadedResults.map(r => r.url);
                finalImageUrls = [...finalImageUrls, ...uploadedUrls];
                setIsUploading(false);
            }

            // 3. Submit Data
            const productData = {
                ...initialValues,
                name,
                description,
                category,
                brand,
                sku,
                upc,
                images: finalImageUrls,
            };

            await onSubmit(productData);
        } catch (error: any) {
            console.error("Form submission failed", error);
            const msg = error?.response?.data?.message || "Failed to save product";
            toast.error(msg);
        } finally {
            setIsSubmitting(false);
            setIsUploading(false);
        }
    };

    const hasErrors = Object.values(errors).some(error => error.length > 0);

    return (
        <div className={styles.container}>
            {/* Left Column */}
            <div className={styles.leftColumn}>
                <Card title="General Information" action={headerAction}>
                    <div className={styles.formRow}>
                        <Input
                            label="Product Name *"
                            placeholder="e.g. Wireless Noise Cancelling Headphones"
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value);
                                if (errors.name) {
                                    setErrors(prev => {
                                        const newErrors = { ...prev };
                                        delete newErrors.name;
                                        return newErrors;
                                    });
                                }
                            }}
                            error={errors.name}
                            fullWidth
                        />
                        <Input
                            label="Brand *"
                            placeholder="e.g. Sony, Apple"
                            value={brand}
                            onChange={(e) => {
                                setBrand(e.target.value);
                                if (errors.brand) {
                                    setErrors(prev => {
                                        const newErrors = { ...prev };
                                        delete newErrors.brand;
                                        return newErrors;
                                    });
                                }
                            }}
                            error={errors.brand}
                            fullWidth
                        />

                    </div>

                    <div className={styles.formRow} style={{ marginBottom: '24px' }}>
                        <div style={{ position: 'relative', zIndex: 50 }}>
                            <SearchableSelect
                                label="Category *"
                                options={categories}
                                value={category}
                                onChange={(val) => {
                                    setCategory(val);
                                    setErrors(prev => {
                                        const newErrors = { ...prev };
                                        delete newErrors.category;
                                        return newErrors;
                                    });
                                }}
                                placeholder="Select Category"
                                showAllOption={false}
                            />
                            {errors.category && <p className={styles.errorMessage} style={{ color: 'red', fontSize: '12px', marginTop: '4px' }}>{errors.category}</p>}
                        </div>
                        <Input
                            label="SKU *"
                            placeholder="e.g. SKU-12345"
                            value={sku}
                            onChange={(e) => {
                                setSku(e.target.value);
                                if (errors.sku) {
                                    setErrors(prev => {
                                        const newErrors = { ...prev };
                                        delete newErrors.sku;
                                        return newErrors;
                                    });
                                }
                            }}
                            error={errors.sku}
                            fullWidth
                        />
                        <Input
                            label="UPC *"
                            placeholder="e.g. 123456789012"
                            value={upc}
                            onChange={(e) => {
                                setUpc(e.target.value);
                                if (errors.upc) {
                                    setErrors(prev => {
                                        const newErrors = { ...prev };
                                        delete newErrors.upc;
                                        return newErrors;
                                    });
                                }
                            }}
                            error={errors.upc}
                            fullWidth
                        />
                    </div>

                    <div className={styles.descriptionSection}>
                        <label className={styles.label}>Description</label>
                        <textarea
                            className={`${styles.textarea} ${errors.description ? styles.inputError : ''}`}
                            placeholder="Detailed product description..."
                            value={description}
                            onChange={(e) => {
                                setDescription(e.target.value);
                                if (errors.description) {
                                    setErrors(prev => {
                                        const newErrors = { ...prev };
                                        delete newErrors.description;
                                        return newErrors;
                                    });
                                }
                            }}
                        />
                        {errors.description && <p className={styles.errorMessage} style={{ color: '#EF4444', fontSize: '12px', marginTop: '4px' }}>{errors.description}</p>}
                    </div>
                </Card>

                <Card title="Media (Optional)">
                    <div className={styles.imageGrid}>
                        {productImages.map((img, i) => (
                            <div key={i} className={styles.imagePreview}>
                                <img src={img.preview} className={styles.previewImg} alt="" />
                                <button className={styles.removeBtn} onClick={() => handleRemoveImage(i)}>
                                    <X size={12} />
                                </button>
                            </div>
                        ))}
                        <div
                            className={`${styles.uploadBox} ${errors.images ? styles.uploadBoxError : ''}`}
                            onClick={() => !isSubmitting && fileInputRef.current?.click()}
                            style={{ cursor: isSubmitting ? 'not-allowed' : 'pointer', opacity: isSubmitting ? 0.7 : 1 }}
                        >
                            <input
                                type="file"
                                ref={fileInputRef}
                                className={styles.hiddenInput}
                                style={{ display: 'none' }}
                                multiple
                                accept="image/*"
                                onChange={handleImageSelection}
                                disabled={isSubmitting}
                            />
                            {isUploading ? (
                                <Loader2 size={24} className={styles.spinner} />
                            ) : (
                                <>
                                    <Upload size={20} color={errors.images ? '#EF4444' : '#64748b'} />
                                    <span className={styles.uploadText} style={{ color: errors.images ? '#EF4444' : 'inherit' }}>
                                        {errors.images || 'Add Image'}
                                    </span>
                                </>
                            )}
                        </div>
                    </div>
                </Card>
            </div>

            {/* Right Column */}
            <div className={styles.rightColumn}>
                <Card>
                    <div className={styles.actions} style={{ marginTop: 0, borderTop: 'none', paddingTop: 0 }}>
                        {hasErrors && (
                            <div className={styles.errorBox}>
                                <AlertCircle size={16} />
                                <span>Please fix validation errors</span>
                            </div>
                        )}
                        <Button
                            fullWidth
                            variant="primary"
                            icon={isSubmitting ? <Loader2 size={18} className={styles.spinner} /> : <Check size={18} />}
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (isUploading ? 'Uploading Images...' : submitLabel) : submitLabel}
                        </Button>
                    </div>
                </Card>
            </div>
        </div>
    );
};

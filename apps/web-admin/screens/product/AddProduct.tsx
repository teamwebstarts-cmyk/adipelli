import React, { useState } from 'react';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Select } from '../../components/common/Select';
import { Upload, X, Check, AlertCircle } from 'lucide-react';
import styles from './AddProduct.module.css';

const AddProduct: React.FC = () => {
    const [images, setImages] = useState<string[]>([]);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('');

    // Validation Errors
    const [errors, setErrors] = useState<{ [key: string]: string }>({});

    const validate = () => {
        const newErrors: { [key: string]: string } = {};
        if (!name.trim()) newErrors.name = 'Product Name is required';
        if (!category) newErrors.category = 'Category is required';
        if (images.length === 0) newErrors.images = 'At least one product image is required';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = () => {
        if (!validate()) return;

        console.log({ name, description, category, images });
        alert('Product Created Successfully!');
        // Reset form or redirect
    };

    return (
        <div className={styles.wrapper}>
            <SectionHeader
                title="Add New Product"
                breadcrumb="Product Management / Add Product"
            />

            <div className={styles.container}>
                {/* Left Column - Main Info */}
                <div className={styles.leftColumn}>
                    <Card title="General Information">
                        <Input
                            label="Product Name *"
                            placeholder="e.g. Wireless Noise Cancelling Headphones"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            error={errors.name}
                            fullWidth
                        />
                        <div className={styles.descriptionSection}>
                            <label className={styles.label}>Description (Optional)</label>
                            <textarea
                                className={styles.textarea}
                                placeholder="Detailed product description..."
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                            />
                        </div>
                    </Card>

                    <Card title="Media *">
                        <div className={styles.imageGrid}>
                            {images.map((src, i) => (
                                <div key={i} className={styles.imagePreview}>
                                    <img src={src} className={styles.previewImg} alt="" />
                                    <button className={styles.removeBtn} onClick={() => setImages(images.filter((_, idx) => idx !== i))}>
                                        <X size={12} />
                                    </button>
                                </div>
                            ))}
                            <div
                                className={`${styles.uploadBox} ${errors.images ? styles.uploadBoxError : ''}`}
                                onClick={() => {
                                    setImages([...images, `https://via.placeholder.com/150?text=Product+${images.length + 1}`]);
                                    setErrors(prev => ({ ...prev, images: '' })); // Clear error on add
                                }}
                            >
                                <Upload size={20} color={errors.images ? '#EF4444' : '#64748b'} />
                                <span className={styles.uploadText} style={{ color: errors.images ? '#EF4444' : 'inherit' }}>
                                    {errors.images || 'Add Image'}
                                </span>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Right Column - Organization */}
                <div className={styles.rightColumn}>
                    <Card title="Organization">
                        <Select
                            label="Category *"
                            options={[
                                { value: '', label: 'Select Category' },
                                { value: 'Electronics', label: 'Electronics' },
                                { value: 'Fashion', label: 'Fashion' },
                                { value: 'Home', label: 'Home & Living' }
                            ]}
                            value={category}
                            onChange={(e) => {
                                setCategory(e.target.value);
                                setErrors(prev => ({ ...prev, category: '' }));
                            }}
                            error={errors.category}
                            fullWidth
                        />

                        <div className={styles.actions}>
                            {Object.keys(errors).length > 0 && (
                                <div className={styles.errorBox}>
                                    <AlertCircle size={16} />
                                    <span>Please fix validation errors</span>
                                </div>
                            )}
                            <Button fullWidth variant="primary" icon={<Check size={18} />} onClick={handleSubmit}>
                                Create Product
                            </Button>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default AddProduct;

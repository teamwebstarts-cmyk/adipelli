import React, { useState, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { IconPicker } from '../../components/common/IconPicker';
import { ColorPicker } from '../../components/common/ColorPicker';
import * as LucideIcons from 'lucide-react';
import { Check } from 'lucide-react';
type CategoryType = 'store' | 'products';
import styles from './CategoryForm.module.css';
import toast from 'react-hot-toast';

interface CategoryFormProps {
    initialValues?: {
        name: string;
        type: CategoryType;
        icon: string;
        bgGradient: string;
    };
    onSubmit: (values: { name: string; type: CategoryType; icon: string; bgGradient: string }) => void;
    submitLabel?: string;
    isModal?: boolean;
}

export const CategoryForm: React.FC<CategoryFormProps> = ({
    initialValues = { name: '', type: 'store', icon: '', bgGradient: '#4F46E5' },
    onSubmit,
    submitLabel = 'Save Category',
    isModal = false
}) => {
    const [name, setName] = useState(initialValues.name);
    const [type, setType] = useState<CategoryType>(initialValues.type);
    const [icon, setIcon] = useState(initialValues.icon);
    const [gradient, setGradient] = useState(initialValues.bgGradient);

    // Only update state if initialValues changes drastically or on mount
    // Simple deep check or just ID check would be better, but for now allow external reset
    useEffect(() => {
        if (initialValues.name !== name && !name) setName(initialValues.name);
        if (initialValues.type !== type) setType(initialValues.type);
        if (initialValues.icon !== icon && !icon) setIcon(initialValues.icon);
        if (initialValues.bgGradient !== gradient && !gradient) setGradient(initialValues.bgGradient);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialValues]);

    const handleSubmit = () => {
        if (!name) return toast.error('Category Name is required');
        if (!type) return toast.error('Category Type is required');
        if (!icon) return toast.error('Category Icon is required');
        if (!gradient) return toast.error('Category Color is required');
        onSubmit({ name, type, icon, bgGradient: gradient });
    };

    const SelectedIcon = (LucideIcons as any)[icon] || LucideIcons.HelpCircle;

    const content = (
        <div className={`${styles.formContainer} ${isModal ? styles.formContainerModal : ''}`}>
            <div className={styles.formFields}>
                <Input
                    label="Category Name"
                    placeholder="e.g. Electronics"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    fullWidth
                    style={{ height: '42px' }} // Slightly taller for form
                />

                <div style={{ marginBottom: 16 }}>
                    <label style={{ display: 'block', marginBottom: 8, fontSize: 14, fontWeight: 500, color: '#374151' }}>
                        Type *
                    </label>
                    <select
                        value={type}
                        onChange={(e) => setType(e.target.value as CategoryType)}
                        style={{
                            width: '100%',
                            height: 42,
                            padding: '8px 12px',
                            fontSize: 14,
                            border: '1px solid #D1D5DB',
                            borderRadius: 8,
                            backgroundColor: '#fff',
                        }}
                    >
                        <option value="store">Store</option>
                        <option value="products">Products</option>
                    </select>
                </div>

                <IconPicker
                    label="Category Icon"
                    value={icon}
                    onChange={setIcon}
                />

                <ColorPicker
                    label="Background Color"
                    value={gradient}
                    onChange={setGradient}
                />

                <div className={styles.submitButtonWrapper}>
                    <Button fullWidth variant="primary" icon={<Check size={18} />} onClick={handleSubmit}>
                        {submitLabel}
                    </Button>
                </div>
            </div>

            {/* Preview Section */}
            <div className={`${styles.previewSection} ${isModal ? styles.previewSectionModal : ''}`}>
                <div className={styles.previewLabel}>
                    Live Preview
                </div>

                <div className={styles.previewCard}>
                    <div className={styles.previewIconBox} style={{ background: gradient }}>
                        <SelectedIcon size={isModal ? 24 : 48} strokeWidth={1.5} />
                    </div>
                    <div className={styles.previewName}>
                        {name || 'Category Name'}
                    </div>
                </div>
            </div>
        </div>
    );

    if (isModal) return content;

    return (
        <Card title="Category Details">
            {content}
        </Card>
    );
};

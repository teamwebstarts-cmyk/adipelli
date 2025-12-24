import React, { useState, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { IconPicker } from '../../components/common/IconPicker';
import { ColorPicker } from '../../components/common/ColorPicker';
import * as LucideIcons from 'lucide-react';
import { Check } from 'lucide-react';
import styles from './CategoryForm.module.css';

interface CategoryFormProps {
    initialValues?: {
        name: string;
        icon: string;
        bgGradient: string;
    };
    onSubmit: (values: { name: string; icon: string; bgGradient: string }) => void;
    submitLabel?: string;
    isModal?: boolean;
}

export const CategoryForm: React.FC<CategoryFormProps> = ({
    initialValues = { name: '', icon: '', bgGradient: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)' },
    onSubmit,
    submitLabel = 'Save Category',
    isModal = false
}) => {
    const [name, setName] = useState(initialValues.name);
    const [icon, setIcon] = useState(initialValues.icon);
    const [gradient, setGradient] = useState(initialValues.bgGradient);

    useEffect(() => {
        if (initialValues) {
            setName(initialValues.name);
            setIcon(initialValues.icon);
            setGradient(initialValues.bgGradient);
        }
    }, [initialValues]);

    const handleSubmit = () => {
        if (!name) return alert('Category Name is required');
        onSubmit({ name, icon, bgGradient: gradient });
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
                />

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

            {/* Preview Section - Square Box with Icon + Name outside */}
            <div className={`${styles.previewSection} ${isModal ? styles.previewSectionModal : ''}`}>
                <div className={styles.previewLabel}>
                    Preview Card
                </div>

                <div className={styles.previewCard}>
                    <div className={styles.previewIconBox} style={{ background: gradient }}>
                        <SelectedIcon size={48} strokeWidth={1.5} />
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

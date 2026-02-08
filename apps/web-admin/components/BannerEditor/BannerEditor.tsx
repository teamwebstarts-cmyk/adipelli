import React from 'react';
import type { IBannerConfig } from '@adipeli/shared-types/src/adCampaign';
import { Input } from '../common/Input';
import styles from './BannerEditor.module.css';

interface BannerEditorProps {
    config: IBannerConfig;
    onChange: (config: IBannerConfig) => void;
}

const BannerEditor: React.FC<BannerEditorProps> = ({ config, onChange }) => {
    const handleChange = (field: keyof IBannerConfig, value: any) => {
        onChange({ ...config, [field]: value });
    };

    return (
        <div className={styles.editorContainer}>
            {/* Content Section */}
            <div className={styles.section}>
                <div className={styles.sectionHeader}>
                    <h3 className={styles.sectionTitle}>Banner Content</h3>
                    <p className={styles.sectionSubtitle}>Customize the text for your campaign banner.</p>
                </div>
                
                <div className={styles.formGroup}>
                    <Input
                        label="Banner Title"
                        value={config.title}
                        onChange={(e) => handleChange('title', e.target.value)}
                        placeholder="e.g., Summer Sale"
                        fullWidth
                        required
                    />
                </div>

                <div className={styles.formGroup}>
                    <Input
                        label="Short Description"
                        value={config.description}
                        onChange={(e) => handleChange('description', e.target.value)}
                        placeholder="e.g., Up to 50% off on all items"
                        fullWidth
                    />
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.label}>Long Description</label>
                    <textarea
                        className={styles.textarea}
                        rows={3}
                        value={config.longDescription || ''}
                        onChange={(e) => handleChange('longDescription', e.target.value)}
                        placeholder="Add more details about the campaign..."
                    />
                </div>
            </div>

            {/* Call to Action Section */}
             <div className={styles.section}>
                <div className={styles.sectionHeader}>
                    <h3 className={styles.sectionTitle}>Call to Action</h3>
                    <p className={styles.sectionSubtitle}>Add a button to drive engagement.</p>
                </div>

                <div className={`${styles.gridRow} ${styles.twoCol}`}>
                     <div className={styles.formGroup}>
                        <Input
                            label="Button Text"
                            value={config.buttonText || ''}
                            onChange={(e) => handleChange('buttonText', e.target.value)}
                            placeholder="Shop Now"
                            fullWidth
                        />
                     </div>
                     <div className={styles.formGroup}>
                        <Input
                            label="Button Link"
                            value={config.buttonLink || ''}
                            onChange={(e) => handleChange('buttonLink', e.target.value)}
                            placeholder="https://"
                            fullWidth
                        />
                     </div>
                </div>
            </div>
        </div>
    );
};

export default BannerEditor;

import React from 'react';
import { BANNER_TEMPLATES } from '../common/BannerTemplatesConfig';
import type { BannerTemplate } from '../common/BannerTemplatesConfig';
import styles from './BannerTemplateSelector.module.css';

interface BannerTemplateSelectorProps {
    onSelect: (template: BannerTemplate) => void;
    activeTemplateId?: string;
}

export const BannerTemplateSelector: React.FC<BannerTemplateSelectorProps> = ({ 
    onSelect, 
    activeTemplateId 
}) => {
    return (
        <div className={styles.selectorContainer}>
            <div className={styles.templateGrid}>
                {BANNER_TEMPLATES.map((template) => (
                    <div 
                        key={template.id}
                        className={styles.templateCard}
                        onClick={() => onSelect(template)}
                    >
                        <div 
                            className={styles.templatePreview}
                            style={{ background: template.thumbnail }}
                        />
                        <div className={styles.templateInfo}>
                            <h4 className={styles.templateName}>{template.name}</h4>
                            <p className={styles.templateDesc}>{template.description}</p>
                        </div>
                        {activeTemplateId === template.id && (
                            <div className={styles.activeOverlay}>
                                <div className={styles.checkMark}>✓</div>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

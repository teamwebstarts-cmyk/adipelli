import React from 'react';
import type { IBannerConfig } from '@adipeli/shared-types/src/adCampaign';
import styles from './BannerPreview.module.css';

interface BannerPreviewProps {
    config?: IBannerConfig;
    className?: string;
    variant?: 'default' | 'compact';
}

const BannerPreview: React.FC<BannerPreviewProps> = ({ config, className, variant = 'default' }) => {
    if (!config) {
        return (
            <div className={`${styles.emptyState} ${className}`}>
                No banner configuration
            </div>
        );
    }

    const {
        title,
        description,
        longDescription,
        buttonText,
        buttonLink,
    } = config;

    return (
        <div className={`${styles.previewWrapper} ${className || ''} ${variant === 'compact' ? styles.compact : ''}`}>
            <div 
                className={styles.bannerContainer}
                style={{
                    backgroundColor: config.backgroundColor || '#6366F1',
                    backgroundImage: config.backgroundImage || 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    justifyContent: 'center',
                    alignItems: config.alignment === 'center' ? 'center' : (config.alignment === 'right' ? 'flex-end' : 'flex-start'),
                    textAlign: config.alignment === 'center' ? 'center' : (config.alignment === 'right' ? 'right' : 'left'),
                }}
            >
                {/* Decorative background elements can be added here if needed via CSS */}
                <div className={styles.content}>
                    <h2 
                        className={styles.title}
                        style={{ color: config.titleColor || '#ffffff' }}
                    >
                        {title || 'Banner Title'}
                    </h2>
                    <p 
                        className={styles.description}
                        style={{ color: config.descriptionColor || 'rgba(255, 255, 255, 0.95)' }}
                    >
                        {description || 'Short description goes here'}
                    </p>
                    {longDescription && (
                         <p 
                            className={styles.longDescription}
                            style={{ color: config.descriptionColor || 'rgba(255, 255, 255, 0.85)' }}
                        >
                            {longDescription}
                        </p>
                    )}
                    
                    {buttonText && (
                        <button 
                            className={styles.actionButton}
                            onClick={() => { if(buttonLink) window.open(buttonLink, '_blank') }}
                            style={{
                                backgroundColor: config.buttonColor || '#ffffff',
                                color: config.buttonTextColor || '#4F46E5',
                                alignSelf: config.alignment === 'center' ? 'center' : (config.alignment === 'right' ? 'flex-end' : 'flex-start'),
                            }}
                        >
                            {buttonText}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default BannerPreview;

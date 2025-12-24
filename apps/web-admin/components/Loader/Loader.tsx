import React from 'react';
import styles from './Loader.module.css';

interface LoaderProps {
    message?: string;
    overlay?: boolean;
    inline?: boolean;
    centered?: boolean;
}

export const Loader: React.FC<LoaderProps> = ({ message = 'Loading...', overlay = false, inline = false, centered = false }) => {
    if (inline) {
        return (
            <div className={styles.inlineMessage}>
                <div className={styles.inlineSpinner} />
                {message && <span>{message}</span>}
            </div>
        );
    }

    const content = (
        <>
            <div className={styles.gradientCircle}>
                <div className={styles.spinner} />
            </div>
            {message && <div className={styles.message}>{message}</div>}
        </>
    );

    if (overlay) {
        return (
            <div className={styles.overlay}>
                <div className={styles.overlayContent}>
                    {content}
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container} style={centered ? { minHeight: '80vh' } : undefined}>
            {content}
        </div>
    );
};

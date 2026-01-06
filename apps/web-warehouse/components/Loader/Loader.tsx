import React from 'react';
import styles from './Loader.module.css';

interface LoaderProps {
    inline?: boolean;
    message?: string;
    fullScreen?: boolean;
}

export const Loader: React.FC<LoaderProps> = ({ inline, message, fullScreen }) => {
    if (fullScreen) {
        return (
            <div className={styles.fullScreen}>
                <div className={styles.spinner} />
                {message && <div className={styles.message}>{message}</div>}
            </div>
        );
    }

    if (inline) {
        return (
            <div className={styles.inline}>
                <div className={`${styles.spinner} ${styles.small}`} />
                {message && <span className={styles.inlineMessage}>{message}</span>}
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.spinner} />
            {message && <div className={styles.message}>{message}</div>}
        </div>
    );
};

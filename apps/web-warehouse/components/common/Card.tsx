import React from 'react';
import styles from './Card.module.css';

interface CardProps {
    children: React.ReactNode;
    title?: string;
    action?: React.ReactNode;
    className?: string;
    noPadding?: boolean;
    style?: React.CSSProperties;
}

export const Card: React.FC<CardProps> = ({ children, title, action, noPadding, style, className }) => {
    return (
        <div
            className={`${styles.card} ${className || ''}`}
            style={style}
        >
            {(title || action) && (
                <div className={styles.header}>
                    {title && <h3 className={styles.title}>{title}</h3>}
                    {action && <div>{action}</div>}
                </div>
            )}
            <div className={`${styles.content} ${noPadding ? styles.noPadding : ''}`}>
                {children}
            </div>
        </div>
    );
};

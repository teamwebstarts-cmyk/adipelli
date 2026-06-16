import React from 'react';
import styles from './SectionHeader.module.css';

interface SectionHeaderProps {
    title: string;
    subtitle?: string;
    breadcrumb?: string;
    children?: React.ReactNode;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({ title, subtitle, breadcrumb, children }) => {
    return (
        <div className={styles.wrapper}>
            <div className={styles.titleBlock}>
                <div className={styles.title}>{title}</div>
                {subtitle ? <div className={styles.subtitle}>{subtitle}</div> : null}
            </div>

            <div className={styles.rightContent}>
                {children}
                {breadcrumb && (
                    <div className={styles.breadcrumb}>
                        <span>Content</span>
                        <span style={{ opacity: 0.5 }}>›</span>
                        <span className={styles.breadcrumbActive}>{breadcrumb}</span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SectionHeader;

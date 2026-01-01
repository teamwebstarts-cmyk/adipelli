import React from 'react';
import styles from './SectionHeader.module.css';

interface SectionHeaderProps {
    title: string;
    breadcrumb?: string;
    parentBreadcrumb?: string;
    children?: React.ReactNode;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({ title, breadcrumb, parentBreadcrumb = 'Campaigns', children }) => {
    return (
        <div className={styles.wrapper}>
            <div className={styles.title}>{title}</div>

            <div className={styles.rightContent}>
                {children}
                {breadcrumb && (
                    <div className={styles.breadcrumb}>
                        <span>{parentBreadcrumb}</span>
                        <span style={{ opacity: 0.5 }}>›</span>
                        <span className={styles.breadcrumbActive}>{breadcrumb}</span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SectionHeader;

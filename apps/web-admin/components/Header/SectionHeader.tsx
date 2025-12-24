import React from 'react';

interface SectionHeaderProps {
    title: string;
    breadcrumb?: string;
    children?: React.ReactNode;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({ title, breadcrumb, children }) => {
    const styles: Record<string, React.CSSProperties> = {
        wrapper: {
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '18px 26px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
            minHeight: '20px'
        },
        title: {
            fontSize: '22px',
            fontWeight: 600,
            color: '#6366F1',
            letterSpacing: '0.2px'
        },
        breadcrumb: {
            fontSize: '14px',
            color: '#6B7280',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
        },
        breadcrumbActive: {
            color: '#6366F1',
            fontWeight: 500
        },
        rightContent: {
            display: 'flex',
            alignItems: 'center',
            gap: '16px'
        }
    };

    return (
        <div style={styles.wrapper}>
            <div style={styles.title}>{title}</div>

            <div style={styles.rightContent}>
                {children}
                {breadcrumb && (
                    <div style={styles.breadcrumb}>
                        <span>Content</span>
                        <span style={{ opacity: 0.5 }}>›</span>
                        <span style={styles.breadcrumbActive}>{breadcrumb}</span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SectionHeader;

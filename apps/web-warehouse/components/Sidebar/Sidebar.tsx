import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { sidebarConfig } from '../../sidebarConfig';
import { useSession } from '../../contexts/SessionContext';
import styles from './Sidebar.module.css';

interface SidebarProps {
    isOpen?: boolean;
    onClose?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen = false, onClose }) => {
    const location = useLocation();
    const { user } = useSession();

    return (
        <>
            <div
                className={`${styles.overlay} ${isOpen ? styles.open : ''}`}
                onClick={onClose}
            />
            <aside className={`${styles.sidebar} ${isOpen ? styles.open : ''}`}>
                {sidebarConfig.map((item, index) => {
                    // Check for role access
                    if (item.roles && (!user || !item.roles.includes(user.role))) {
                        return null;
                    }

                    if (item.isHeader) {
                        return (
                            <div key={index} className={styles.headerLabel}>
                                {item.title}
                            </div>
                        );
                    }

                    const isActive = location.pathname === item.to;
                    const Icon = item.icon;

                    return (
                        <Link
                            key={index}
                            to={item.to || '#'}
                            className={`${styles.menuItem} ${isActive ? styles.activeItem : ''}`}
                            onClick={() => onClose && onClose()}
                        >
                            {Icon && <Icon className={styles.icon} />}
                            <span>{item.title}</span>
                        </Link>
                    );
                })}
            </aside>
        </>
    );
};

export default Sidebar;

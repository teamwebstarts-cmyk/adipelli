import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { sidebarConfig } from '../../sidebarConfig';
import styles from './Sidebar.module.css';

const Sidebar: React.FC = () => {
    const location = useLocation();

    return (
        <aside className={styles.sidebar}>
            {sidebarConfig.map((item, index) => {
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
                    >
                        {Icon && <Icon className={styles.icon} />}
                        <span>{item.title}</span>
                    </Link>
                );
            })}
        </aside>
    );
};

export default Sidebar;

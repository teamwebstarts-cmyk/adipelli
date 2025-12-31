import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Warehouse, Factory, LayoutDashboard, ArrowRight } from 'lucide-react';
import styles from './Landing.module.css';
import { UserRole } from '@adipeli/shared-types/src/user';

const Landing: React.FC = () => {
    const navigate = useNavigate();

    const handleSelectRole = (role: string) => {
        navigate('/login', { state: { role } });
    };

    return (
        <div className={styles.container}>
            <div className={styles.splitWrapper}>
                {/* Visual Side - LEFT */}
                <div className={styles.visualSection}>
                    <div className={styles.visualContent}>
                        <div className={styles.visualGlass}>
                            <h2>Welcome to Adipelli</h2>
                            <p>The centralized hub for warehouse management and manufacturing control. Select your portal to proceed.</p>
                        </div>
                    </div>
                </div>

                {/* Content Side - RIGHT */}
                <div className={styles.contentSection}>
                    <div className={styles.contentContainer}>
                        <div className={styles.header}>
                            <div className={styles.logoRow}>
                                <LayoutDashboard size={40} className={styles.logoIcon} />
                                <span className={styles.brandName}>Adipelli</span>
                            </div>
                            <h1 className={styles.title}>Select Your Portal</h1>
                            <p className={styles.subtitle}>Choose your role to access your dashboard.</p>
                        </div>

                        <div className={styles.roleGrid}>
                            <button
                                className={styles.roleCard}
                                onClick={() => handleSelectRole(UserRole.WAREHOUSE)}
                            >
                                <div className={styles.iconCircle}>
                                    <Warehouse size={32} />
                                </div>
                                <div className={styles.cardInfo}>
                                    <h3>I'm a Warehouse Owner</h3>
                                    <p>Manage inventory, storage, and logistics operations.</p>
                                </div>
                                <ArrowRight className={styles.arrowIcon} size={24} />
                            </button>

                            <button
                                className={styles.roleCard}
                                onClick={() => handleSelectRole(UserRole.MANUFACTURER)}
                            >
                                <div className={styles.iconCircle}>
                                    <Factory size={32} />
                                </div>
                                <div className={styles.cardInfo}>
                                    <h3>I'm a Manufacturer</h3>
                                    <p>Track production, orders, and supply chain flow.</p>
                                </div>
                                <ArrowRight className={styles.arrowIcon} size={24} />
                            </button>
                        </div>
                    </div>

                    <div className={styles.footer}>
                        © {new Date().getFullYear()} Adipelli Warehouse.
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Landing;

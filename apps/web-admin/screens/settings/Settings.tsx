import React, { useState } from 'react';
import SectionHeader from '../../components/Header/SectionHeader';
import { Bell, Shield, Moon } from 'lucide-react';
import styles from './Settings.module.css';

const Settings: React.FC = () => {
    const [notifications, setNotifications] = useState({
        email: true,
        push: false,
        updates: true
    });

    const Toggle = ({ active, onClick }: { active: boolean, onClick: () => void }) => (
        <div
            className={`${styles.toggle} ${active ? styles.toggleActive : ''}`}
            onClick={onClick}
        >
            <div className={`${styles.toggleKnob} ${active ? styles.toggleKnobActive : ''}`} />
        </div>
    );

    return (
        <div className={styles.wrapper}>
            <SectionHeader
                title="Settings"
                breadcrumb="System / Settings"
            />

            <div className={styles.container}>
                {/* Notifications */}
                <div className={styles.card}>
                    <div className={styles.sectionHeader}>
                        <div className={styles.iconBox}><Bell size={18} /></div>
                        <h3 className={styles.sectionTitle}>Notifications</h3>
                    </div>

                    <div className={styles.optionRow}>
                        <div>
                            <div className={styles.optionLabel}>Email Notifications</div>
                            <div className={styles.optionDesc}>Receive daily summaries and alerts</div>
                        </div>
                        <Toggle active={notifications.email} onClick={() => setNotifications({ ...notifications, email: !notifications.email })} />
                    </div>

                    <div className={styles.optionRow}>
                        <div>
                            <div className={styles.optionLabel}>Push Notifications</div>
                            <div className={styles.optionDesc}>Real-time alerts for new orders</div>
                        </div>
                        <Toggle active={notifications.push} onClick={() => setNotifications({ ...notifications, push: !notifications.push })} />
                    </div>
                </div>

                {/* Appearance */}
                <div className={styles.card}>
                    <div className={styles.sectionHeader}>
                        <div className={styles.iconBox}><Moon size={18} /></div>
                        <h3 className={styles.sectionTitle}>Appearance</h3>
                    </div>

                    <div className={styles.optionRow}>
                        <div>
                            <div className={styles.optionLabel}>Dark Mode</div>
                            <div className={styles.optionDesc}>Switch between light and dark themes</div>
                        </div>
                        <Toggle active={false} onClick={() => { }} />
                    </div>
                </div>

                {/* Security */}
                <div className={styles.card}>
                    <div className={styles.sectionHeader}>
                        <div className={styles.iconBox}><Shield size={18} /></div>
                        <h3 className={styles.sectionTitle}>Security</h3>
                    </div>

                    <div className={styles.optionRow}>
                        <div>
                            <div className={styles.optionLabel}>Two-Factor Authentication</div>
                            <div className={styles.optionDesc}>Add an extra layer of security</div>
                        </div>
                        <Toggle active={true} onClick={() => { }} />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;

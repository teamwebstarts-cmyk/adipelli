import React, { useState } from 'react';
import SectionHeader from '../../components/Header/SectionHeader';
import { User, Mail, Phone, MapPin, Camera, Save } from 'lucide-react';
import styles from './Profile.module.css';

const Profile: React.FC = () => {
    const [isEditing, setIsEditing] = useState(false);
    const [user, setUser] = useState({
        name: "Admin User",
        role: "Super Admin",
        email: "admin@adipelli.com",
        phone: "+91 98765 43210",
        location: "Hyderabad, India",
        bio: "Managing the platform operations and ensuring smooth store onboarding."
    });

    return (
        <div className={styles.wrapper}>
            <SectionHeader
                title="My Profile"
                breadcrumb="Settings / Profile"
            />

            <div className={styles.container}>
                {/* Left Column - Avatar & Quick Info */}
                <div className={`${styles.card} ${styles.profileCard}`}>
                    <div className={styles.avatarWrapper}>
                        <img
                            src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
                            className={styles.avatar}
                            alt="Profile"
                        />
                        <div className={styles.editAvatar}>
                            <Camera size={16} />
                        </div>
                    </div>
                    <div className={styles.name}>{user.name}</div>
                    <div className={styles.role}>{user.role}</div>

                    <div className={styles.divider} />

                    <div className={styles.infoItem}>
                        <Mail size={16} /> {user.email}
                    </div>
                    <div className={styles.infoItem}>
                        <Phone size={16} /> {user.phone}
                    </div>
                    <div className={styles.infoItem}>
                        <MapPin size={16} /> {user.location}
                    </div>
                </div>

                {/* Right Column - Detailed Info & Edit */}
                <div className={styles.card}>
                    <div className={styles.headerRow}>
                        <h3 className={styles.headerTitle}>Personal Information</h3>
                        <button className={styles.btn} onClick={() => setIsEditing(!isEditing)}>
                            {isEditing ? <Save size={16} /> : <User size={16} />}
                            {isEditing ? "Save Changes" : "Edit Profile"}
                        </button>
                    </div>

                    <div className={styles.formGrid}>
                        <div className={styles.formGroup}>
                            <label className={styles.label}>Full Name</label>
                            <input
                                className={`${styles.input} ${isEditing ? styles.inputEditable : styles.inputReadOnly}`}
                                value={user.name}
                                readOnly={!isEditing}
                                onChange={e => setUser({ ...user, name: e.target.value })}
                            />
                        </div>
                        <div className={styles.formGroup}>
                            <label className={styles.label}>Email Address</label>
                            <input
                                className={`${styles.input} ${isEditing ? styles.inputEditable : styles.inputReadOnly}`}
                                value={user.email}
                                readOnly={!isEditing}
                                onChange={e => setUser({ ...user, email: e.target.value })}
                            />
                        </div>
                        <div className={styles.formGroup}>
                            <label className={styles.label}>Phone Number</label>
                            <input
                                className={`${styles.input} ${isEditing ? styles.inputEditable : styles.inputReadOnly}`}
                                value={user.phone}
                                readOnly={!isEditing}
                                onChange={e => setUser({ ...user, phone: e.target.value })}
                            />
                        </div>
                        <div className={styles.formGroup}>
                            <label className={styles.label}>Location</label>
                            <input
                                className={`${styles.input} ${isEditing ? styles.inputEditable : styles.inputReadOnly}`}
                                value={user.location}
                                readOnly={!isEditing}
                                onChange={e => setUser({ ...user, location: e.target.value })}
                            />
                        </div>
                        <div className={styles.formGroupFull}>
                            <label className={styles.label}>Bio</label>
                            <textarea
                                className={`${styles.input} ${styles.textarea} ${isEditing ? styles.inputEditable : styles.inputReadOnly}`}
                                value={user.bio}
                                readOnly={!isEditing}
                                onChange={e => setUser({ ...user, bio: e.target.value })}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profile;

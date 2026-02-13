import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, ChevronDown, Menu, Mail, Lock, UserPlus } from 'lucide-react';
import styles from './Header.module.css';
import { session } from '../../services/sessionManager';
import AddMemberModal from '../../screens/settings/AddMemberModal';
import UpdateEmailModal from '../../screens/settings/UpdateEmailModal';
import UpdatePasswordModal from '../../screens/settings/UpdatePasswordModal';

interface HeaderProps {
    onMenuClick?: () => void;
}

const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
    const navigate = useNavigate();
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [showAddMember, setShowAddMember] = useState(false);
    const [showUpdateEmail, setShowUpdateEmail] = useState(false);
    const [showUpdatePassword, setShowUpdatePassword] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const user = session.getUser();

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsProfileOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const handleLogout = async () => {
        await session.end();
        navigate('/');
    };

    const getLogoText = () => {
        const role = user?.role;
        switch (role) {
            case 'admin':
                return { prefix: 'Admin ', accent: 'Panel' };
            case 'manufacturer':
                return { prefix: 'Manufacturer ', accent: 'Panel' };
            case 'store_manager':
                return { prefix: 'StoreManager ', accent: 'Panel' };
            case 'warehouse':
            default:
                return { prefix: 'Warehouse ', accent: 'Panel' };
        }
    };

    const logoText = getLogoText();

    return (
        <header className={styles.header}>
            <div className={styles.leftSection}>
                <button className={styles.menuBtn} onClick={onMenuClick}>
                    <Menu size={24} />
                </button>
                <div className={styles.logoRow}>
                    <img src="/favicon.png" alt="Adipelli" className={styles.logoIcon} />
                    <div className={styles.logo}>
                        {logoText.prefix}<span className={styles.logoAccent}>{logoText.accent}</span>
                    </div>
                </div>
            </div>

            <div className={styles.actions} ref={dropdownRef}>
                <button
                    className={`${styles.profileButton} ${isProfileOpen ? styles.active : ''}`}
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                >
                    <div className={styles.avatar}>
                        <User size={20} color="#4F46E5" />
                    </div>
                    <div className={styles.userInfo}>
                        <span className={styles.userName}>{user?.name || 'User'}</span>
                        <ChevronDown size={14} className={styles.chevron} />
                    </div>
                </button>

                {isProfileOpen && (
                    <div className={styles.dropdown}>
                        <div className={styles.dropdownHeader}>
                            <div className={styles.dropdownName}>{user?.name || 'User'}</div>
                            <div className={styles.dropdownEmail}>{user?.email || (user?.role || 'User')}</div>
                        </div>
                        <div className={styles.dropdownDivider} />
                        <button className={styles.dropdownItem} onClick={() => { setIsProfileOpen(false); setShowAddMember(true); }}>
                            <UserPlus size={16} />
                            <span>Add Users+</span>
                        </button>
                        <button className={styles.dropdownItem} onClick={() => { setIsProfileOpen(false); setShowUpdateEmail(true); }}>
                            <Mail size={16} />
                            <span>Change Email</span>
                        </button>
                        <button className={styles.dropdownItem} onClick={() => { setIsProfileOpen(false); setShowUpdatePassword(true); }}>
                            <Lock size={16} />
                            <span>Change Password</span>
                        </button>
                        <div className={styles.dropdownDivider} />
                        <button className={styles.dropdownItem} onClick={handleLogout}>
                            <LogOut size={16} />
                            <span>Logout</span>
                        </button>
                    </div>
                )}
            </div>

            <AddMemberModal isOpen={showAddMember} onClose={() => setShowAddMember(false)} onSuccess={() => {}} />
            <UpdateEmailModal isOpen={showUpdateEmail} onClose={() => setShowUpdateEmail(false)} onSuccess={() => {}} />
            <UpdatePasswordModal isOpen={showUpdatePassword} onClose={() => setShowUpdatePassword(false)} onSuccess={() => {}} />
        </header>
    );
};

export default Header;

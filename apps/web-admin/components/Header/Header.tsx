import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, ChevronDown, Menu, UserPlus, Mail, Key } from 'lucide-react';
import styles from './Header.module.css';
import { session } from '../../services/sessionManager';
import favicon from '../../assets/favicon.png';
import AddMemberModal from '../../screens/settings/AddMemberModal';
import UpdateEmailModal from '../../screens/settings/UpdateEmailModal';
import UpdatePasswordModal from '../../screens/settings/UpdatePasswordModal';

interface HeaderProps {
    onMenuClick?: () => void;
}

const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
    const navigate = useNavigate();
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
    const [isUpdateEmailOpen, setIsUpdateEmailOpen] = useState(false);
    const [isUpdatePasswordOpen, setIsUpdatePasswordOpen] = useState(false);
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
        navigate('/login');
    };

    return (
        <header className={styles.header}>
            <div className={styles.leftSection}>
                <button className={styles.menuBtn} onClick={onMenuClick}>
                    <Menu size={24} />
                </button>
                <div className={styles.logo}>
                    <img src={favicon} alt="Adipelli" className={styles.logoIcon} />
                    Admin<span className={styles.logoAccent}>Panel</span>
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
                        <span className={styles.userName}>{user?.name || 'Admin User'}</span>
                        <ChevronDown size={14} className={styles.chevron} />
                    </div>
                </button>

                {isProfileOpen && (
                    <div className={styles.dropdown}>
                        <div className={styles.dropdownHeader}>
                            <div className={styles.dropdownName}>{user?.name || 'Admin User'}</div>
                            <div className={styles.dropdownEmail}>{user?.email || (user?.role || 'Administrator')}</div>
                        </div>
                        <button
                            className={styles.dropdownItem}
                            onClick={() => {
                                setIsProfileOpen(false);
                                setIsUpdateEmailOpen(true);
                            }}
                        >
                            <Mail size={16} />
                            <span>Update Email</span>
                        </button>
                        <button
                            className={styles.dropdownItem}
                            onClick={() => {
                                setIsProfileOpen(false);
                                setIsUpdatePasswordOpen(true);
                            }}
                        >
                            <Key size={16} />
                            <span>Update Password</span>
                        </button>
                        <div className={styles.dropdownDivider} />
                        <button
                            className={styles.dropdownItem}
                            onClick={() => {
                                setIsProfileOpen(false);
                                setIsAddMemberOpen(true);
                            }}
                        >
                            <UserPlus size={16} />
                            <span>Add Users+</span>
                        </button>
                        <div className={styles.dropdownDivider} />
                        <button className={styles.dropdownItem} onClick={handleLogout}>
                            <LogOut size={16} />
                            <span>Logout</span>
                        </button>
                    </div>
                )}
            </div>
            <AddMemberModal
                isOpen={isAddMemberOpen}
                onClose={() => setIsAddMemberOpen(false)}
                onSuccess={() => {
                    // Optionally navigate to user management page
                    // navigate('/user/management');
                }}
            />
            <UpdateEmailModal
                isOpen={isUpdateEmailOpen}
                onClose={() => setIsUpdateEmailOpen(false)}
                onSuccess={() => {
                    // Email updated successfully
                }}
            />
            <UpdatePasswordModal
                isOpen={isUpdatePasswordOpen}
                onClose={() => setIsUpdatePasswordOpen(false)}
                onSuccess={() => {
                    // Password updated successfully
                }}
            />
        </header>
    );
};

export default Header;

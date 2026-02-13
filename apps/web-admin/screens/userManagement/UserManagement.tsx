import React, { useEffect, useState } from 'react';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Input } from '../../components/common/Input';
import { Loader } from '../../components/Loader/Loader';
import { Search, Eye, EyeOff, Copy, Check } from 'lucide-react';
import { userService } from '../../services';
import type { IUser } from '@adipeli/shared-types/src/user';
import toast from 'react-hot-toast';
import styles from './UserManagement.module.css';

interface UserWithPassword extends IUser {
    tempPassword?: string;
}

const UserManagement: React.FC = () => {
    const [users, setUsers] = useState<UserWithPassword[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set());
    const [copiedPassword, setCopiedPassword] = useState<string | null>(null);

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            setLoading(true);
            const data = await userService.getCreatedByMe();
            setUsers(data);
        } catch (error: any) {
            console.error('Failed to fetch users', error);
            toast.error(error?.response?.data?.message || 'Failed to fetch users');
        } finally {
            setLoading(false);
        }
    };

    const togglePasswordVisibility = (userId: string) => {
        const newVisible = new Set(visiblePasswords);
        if (newVisible.has(userId)) {
            newVisible.delete(userId);
        } else {
            newVisible.add(userId);
        }
        setVisiblePasswords(newVisible);
    };

    const copyPassword = async (password: string, userId: string) => {
        try {
            await navigator.clipboard.writeText(password);
            setCopiedPassword(userId);
            toast.success('Password copied to clipboard');
            setTimeout(() => setCopiedPassword(null), 2000);
        } catch (err) {
            toast.error('Failed to copy password');
        }
    };

    const filteredUsers = users.filter(user => {
        const searchLower = searchTerm.toLowerCase();
        return (
            user.name?.toLowerCase().includes(searchLower) ||
            user.email?.toLowerCase().includes(searchLower)
        );
    });

    const formatDate = (date: Date | string | undefined) => {
        if (!date) return 'N/A';
        const d = new Date(date);
        return d.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const columns: Column<UserWithPassword>[] = [
        {
            header: 'Name',
            cell: (user: UserWithPassword) => (
                <div className={styles.nameCell}>
                    <strong>{user.name || 'N/A'}</strong>
                </div>
            ),
        },
        {
            header: 'Email',
            cell: (user: UserWithPassword) => (
                <div className={styles.emailCell}>
                    {user.email || 'N/A'}
                </div>
            ),
        },
        {
            header: 'Password',
            cell: (user: UserWithPassword) => {
                const userId = user._id.toString();
                const password = user.tempPassword || 'N/A';
                const isVisible = visiblePasswords.has(userId);
                const isCopied = copiedPassword === userId;

                if (!user.tempPassword) {
                    return <span className={styles.noPassword}>Not available</span>;
                }

                return (
                    <div className={styles.passwordCell}>
                        <span className={styles.passwordValue}>
                            {isVisible ? password : '••••••••'}
                        </span>
                        <div className={styles.passwordActions}>
                            <button
                                className={styles.iconButton}
                                onClick={() => togglePasswordVisibility(userId)}
                                title={isVisible ? 'Hide password' : 'Show password'}
                            >
                                {isVisible ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                            <button
                                className={styles.iconButton}
                                onClick={() => copyPassword(password, userId)}
                                title="Copy password"
                            >
                                {isCopied ? (
                                    <Check size={16} color="#059669" />
                                ) : (
                                    <Copy size={16} />
                                )}
                            </button>
                        </div>
                    </div>
                );
            },
        },
        {
            header: 'Created At',
            cell: (user: UserWithPassword) => (
                <div className={styles.dateCell}>
                    {formatDate(user.createdAt)}
                </div>
            ),
        },
    ];

    return (
        <div className={styles.wrapper}>
            <SectionHeader
                title="User Management"
                breadcrumb="Settings / User Management"
            />

            <Card>
                <div className={styles.header}>
                    <div className={styles.searchContainer}>
                        <div className={styles.searchWrapper}>
                            <Search className={styles.searchIcon} size={18} />
                            <Input
                                type="text"
                                placeholder="Search by name or email..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className={styles.searchInput}
                            />
                        </div>
                    </div>
                    <div className={styles.stats}>
                        <span className={styles.statLabel}>Total Users:</span>
                        <span className={styles.statValue}>{filteredUsers.length}</span>
                    </div>
                </div>

                {loading ? (
                    <div className={styles.loaderContainer}>
                        <Loader message="Loading users..." />
                    </div>
                ) : filteredUsers.length === 0 ? (
                    <div className={styles.emptyState}>
                        {searchTerm ? (
                            <>
                                <p>No users found matching "{searchTerm}"</p>
                                <p className={styles.emptySubtext}>
                                    Try adjusting your search terms
                                </p>
                            </>
                        ) : (
                            <>
                                <p>No admin users created yet</p>
                                <p className={styles.emptySubtext}>
                                    Use "User Management+" from the profile dropdown to create new admin users
                                </p>
                            </>
                        )}
                    </div>
                ) : (
                    <Table
                        columns={columns}
                        data={filteredUsers}
                    />
                )}
            </Card>
        </div>
    );
};

export default UserManagement;

import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/common/Modal';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';
import { Button } from '../../components/common/Button';
import { Lock, Eye, EyeOff } from 'lucide-react';
import { userService } from '../../services';
import { session } from '../../services/sessionManager';
import toast from 'react-hot-toast';
import styles from './UpdatePasswordModal.module.css';

interface UpdatePasswordModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}

const UpdatePasswordModal: React.FC<UpdatePasswordModalProps> = ({ isOpen, onClose, onSuccess }) => {
    const currentUser = session.getUser();
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showOldPassword, setShowOldPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);

    // Reset form when modal closes
    useEffect(() => {
        if (!isOpen) {
            setOldPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setShowConfirmDialog(false);
        }
    }, [isOpen]);

    const validateForm = () => {
        if (!oldPassword) {
            toast.error('Please enter your current password');
            return false;
        }
        if (!newPassword) {
            toast.error('Please enter a new password');
            return false;
        }
        if (newPassword.length < 6) {
            toast.error('Password must be at least 6 characters');
            return false;
        }
        if (newPassword === oldPassword) {
            toast.error('New password must be different from current password');
            return false;
        }
        if (newPassword !== confirmPassword) {
            toast.error('New password and confirm password do not match');
            return false;
        }
        return true;
    };

    const handleUpdateClick = () => {
        if (!validateForm()) {
            return;
        }
        setShowConfirmDialog(true);
    };

    const handleConfirmUpdate = async () => {
        setShowConfirmDialog(false);
        
        if (!currentUser?._id) {
            toast.error('User not found');
            return;
        }

        setIsUpdating(true);
        try {
            await userService.updatePassword(currentUser._id.toString(), {
                currentPassword: oldPassword,
                newPassword: newPassword
            });
            
            toast.success('Password updated successfully!');
            onSuccess?.();
            onClose();
        } catch (err: any) {
            console.error('Update password failed', err);
            const msg = err?.response?.data?.message || err.message || 'Failed to update password';
            toast.error(msg);
        } finally {
            setIsUpdating(false);
        }
    };

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title="Update Password" size="md">
                <div className={styles.content}>
                    <div className={styles.stepContent}>
                        <p className={styles.description}>
                            Enter your current password and choose a new password.
                        </p>

                        <div className={styles.inputGroup}>
                            <label className={styles.label}>Current Password</label>
                            <div className={styles.inputWrapper}>
                                <Lock className={styles.fieldIcon} size={18} />
                                <input
                                    type={showOldPassword ? 'text' : 'password'}
                                    placeholder="Enter your current password"
                                    className={styles.input}
                                    style={{ paddingRight: '40px' }}
                                    value={oldPassword}
                                    onChange={(e) => setOldPassword(e.target.value)}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowOldPassword(!showOldPassword)}
                                    className={styles.eyeButton}
                                    aria-label={showOldPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showOldPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        <div className={styles.inputGroup}>
                            <label className={styles.label}>New Password</label>
                            <div className={styles.inputWrapper}>
                                <Lock className={styles.fieldIcon} size={18} />
                                <input
                                    type={showNewPassword ? 'text' : 'password'}
                                    placeholder="Enter your new password"
                                    className={styles.input}
                                    style={{ paddingRight: '40px' }}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowNewPassword(!showNewPassword)}
                                    className={styles.eyeButton}
                                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                            <p className={styles.hint}>Password must be at least 6 characters</p>
                        </div>

                        <div className={styles.inputGroup}>
                            <label className={styles.label}>Confirm New Password</label>
                            <div className={styles.inputWrapper}>
                                <Lock className={styles.fieldIcon} size={18} />
                                <input
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    placeholder="Confirm your new password"
                                    className={styles.input}
                                    style={{ paddingRight: '40px' }}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    className={styles.eyeButton}
                                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                            {confirmPassword && newPassword !== confirmPassword && (
                                <p className={styles.errorHint}>Passwords do not match</p>
                            )}
                        </div>

                        <div className={styles.actions}>
                            <Button
                                variant="ghost"
                                onClick={onClose}
                                disabled={isUpdating}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleUpdateClick}
                                disabled={isUpdating}
                                fullWidth
                            >
                                {isUpdating ? 'Updating...' : 'Update Password'}
                            </Button>
                        </div>
                    </div>
                </div>
            </Modal>

            {/* Confirmation Dialog */}
            <ConfirmationModal
                isOpen={showConfirmDialog}
                onClose={() => setShowConfirmDialog(false)}
                onConfirm={handleConfirmUpdate}
                title="Confirm Password Update"
                message="Are you sure you want to update your password? You will need to use the new password for future logins."
                confirmText="Yes, Update Password"
                cancelText="Cancel"
                variant="primary"
                isLoading={isUpdating}
            />
        </>
    );
};

export default UpdatePasswordModal;

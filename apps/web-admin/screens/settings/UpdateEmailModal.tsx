import React, { useState, useRef, useEffect } from 'react';
import { Modal } from '../../components/common/Modal';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';
import { Button } from '../../components/common/Button';
import { Mail, CheckCircle, X } from 'lucide-react';
import { userService } from '../../services';
import { session } from '../../services/sessionManager';
import { useSession } from '../../contexts/SessionContext';
import toast from 'react-hot-toast';
import styles from './UpdateEmailModal.module.css';

interface UpdateEmailModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}

const UpdateEmailModal: React.FC<UpdateEmailModalProps> = ({ isOpen, onClose, onSuccess }) => {
    const { checkSession } = useSession();
    const currentUser = session.getUser();
    const [newEmail, setNewEmail] = useState('');
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    
    // Email verification state
    const [emailVerified, setEmailVerified] = useState(false);
    const [showOtpModal, setShowOtpModal] = useState(false);
    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const [isSendingCode, setIsSendingCode] = useState(false);
    const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
    const [isResending, setIsResending] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);
    const [countdown, setCountdown] = useState(0);
    const [otpError, setOtpError] = useState('');

    const otpRefs = [
        useRef<HTMLInputElement>(null),
        useRef<HTMLInputElement>(null),
        useRef<HTMLInputElement>(null),
        useRef<HTMLInputElement>(null),
        useRef<HTMLInputElement>(null),
        useRef<HTMLInputElement>(null),
    ];

    // Countdown for resend button
    useEffect(() => {
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [countdown]);

    // Reset form when modal closes
    useEffect(() => {
        if (!isOpen) {
            setNewEmail('');
            setShowConfirmDialog(false);
            setEmailVerified(false);
            setShowOtpModal(false);
            setOtp(['', '', '', '', '', '']);
            setOtpError('');
        }
    }, [isOpen]);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const handleSendCodeClick = () => {
        const emailTrimmed = newEmail.trim();
        if (!emailTrimmed) {
            toast.error('Please enter an email address');
            return;
        }
        if (!emailRegex.test(emailTrimmed)) {
            toast.error('Please enter a valid email address');
            return;
        }
        if (emailTrimmed.toLowerCase() === currentUser?.email?.toLowerCase()) {
            toast.error('New email must be different from current email');
            return;
        }
        setShowConfirmDialog(true);
    };

    const handleConfirmSendCode = async () => {
        setShowConfirmDialog(false);
        const emailTrimmed = newEmail.trim();
        
        setIsSendingCode(true);
        setOtpError('');
        try {
            await userService.sendVerificationCode(emailTrimmed);
            toast.success('Verification code sent to your email');
            setShowOtpModal(true);
            setOtp(['', '', '', '', '', '']);
            setCountdown(60);
            setTimeout(() => otpRefs[0].current?.focus(), 100);
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.message || 'Failed to send verification code';
            toast.error(msg);
        } finally {
            setIsSendingCode(false);
        }
    };

    const handleOtpChange = (index: number, value: string) => {
        if (value && !/^\d+$/.test(value)) return;
        const newOtp = [...otp];
        newOtp[index] = value.slice(-1);
        setOtp(newOtp);
        setOtpError('');
        if (value && index < 5) otpRefs[index + 1].current?.focus();
        if (newOtp.every((d) => d !== '') && index === 5) handleVerifyOtp();
    };

    const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            otpRefs[index - 1].current?.focus();
        }
    };

    const handleVerifyOtp = async () => {
        const otpString = otp.join('');
        if (otpString.length !== 6) {
            return;
        }
        if (!newEmail.trim()) {
            setOtpError('Email is required');
            return;
        }
        setIsVerifyingOtp(true);
        setOtpError('');
        try {
            await userService.verifyEmail(newEmail.trim(), otpString);
            toast.success('Email verified successfully!');
            setEmailVerified(true);
            setShowOtpModal(false);
            setOtp(['', '', '', '', '', '']);
            // Automatically update email after verification
            await handleUpdateEmail();
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.message || 'Invalid verification code';
            setOtpError(msg);
            setOtp(['', '', '', '', '', '']);
            otpRefs[0].current?.focus();
        } finally {
            setIsVerifyingOtp(false);
        }
    };

    const handleResendCode = async () => {
        if (countdown > 0 || !newEmail.trim()) return;
        setIsResending(true);
        setOtpError('');
        try {
            await userService.sendVerificationCode(newEmail.trim());
            toast.success('Verification code sent to your email');
            setCountdown(60);
            setOtp(['', '', '', '', '', '']);
            otpRefs[0].current?.focus();
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.message || 'Failed to send verification code';
            toast.error(msg);
        } finally {
            setIsResending(false);
        }
    };

    const handleUpdateEmail = async () => {
        if (!currentUser?._id) {
            toast.error('User not found');
            return;
        }

        setIsUpdating(true);
        try {
            await userService.update(currentUser._id.toString(), {
                email: newEmail.trim().toLowerCase(),
                emailVerified: true
            });
            
            // Update session with new email
            const token = session.getToken();
            const updatedUser = { ...currentUser, email: newEmail.trim().toLowerCase() };
            if (token) {
                await session.start(token, updatedUser);
            }
            
            // Refresh session context
            await checkSession();
            
            toast.success('Email updated successfully!');
            onSuccess?.();
            onClose();
        } catch (err: any) {
            console.error('Update email failed', err);
            const msg = err?.response?.data?.message || err.message || 'Failed to update email';
            toast.error(msg);
        } finally {
            setIsUpdating(false);
        }
    };

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title="Update Email Address" size="md">
                <div className={styles.content}>
                    <div className={styles.stepContent}>
                        <p className={styles.description}>
                            Enter your new email address. We'll send a verification code to confirm the change.
                        </p>

                        <div className={styles.currentEmail}>
                            <label className={styles.label}>Current Email</label>
                            <div className={styles.currentEmailValue}>
                                {currentUser?.email || 'N/A'}
                            </div>
                        </div>

                        <div className={styles.inputGroup}>
                            <label className={styles.label}>New Email Address</label>
                            <div className={`${styles.inputWrapper} ${emailVerified ? styles.emailVerifiedWrapper : ''}`}>
                                <Mail className={styles.fieldIcon} size={18} style={emailVerified ? { color: '#059669' } : undefined} />
                                <input
                                    type="email"
                                    placeholder="newemail@example.com"
                                    className={styles.input}
                                    value={newEmail}
                                    onChange={(e) => setNewEmail(e.target.value)}
                                    required
                                    readOnly={emailVerified}
                                    style={emailVerified ? { backgroundColor: '#f0fdf4', color: '#059669' } : undefined}
                                />
                                {newEmail && !emailVerified && (
                                    <span className={styles.verifyButtonWrapper}>
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            onClick={handleSendCodeClick}
                                            disabled={isSendingCode}
                                        >
                                            {isSendingCode ? 'Sending...' : 'Send OTP'}
                                        </Button>
                                    </span>
                                )}
                                {emailVerified && (
                                    <span className={styles.verifiedBadge} title="Verified">
                                        <CheckCircle size={20} />
                                        <span>Verified</span>
                                    </span>
                                )}
                            </div>
                        </div>

                        {emailVerified && (
                            <div className={styles.successMessage}>
                                <CheckCircle size={20} color="#059669" />
                                <span>Email verified and updated successfully!</span>
                            </div>
                        )}
                    </div>
                </div>
            </Modal>

            {/* Confirmation Dialog */}
            <ConfirmationModal
                isOpen={showConfirmDialog}
                onClose={() => setShowConfirmDialog(false)}
                onConfirm={handleConfirmSendCode}
                title="Confirm Email Update"
                message={`Are you sure you want to update your email to ${newEmail.trim()}? A verification code will be sent to this email address.`}
                confirmText="Yes, Send OTP"
                cancelText="Cancel"
                variant="primary"
                isLoading={isSendingCode}
            />

            {/* OTP Verification Modal */}
            {showOtpModal && (
                <div className={styles.otpModalOverlay} onClick={() => setShowOtpModal(false)}>
                    <div className={styles.otpModalContent} onClick={(e) => e.stopPropagation()}>
                        <div className={styles.otpModalHeader}>
                            <h3 className={styles.otpModalTitle}>Verify your email</h3>
                            <button
                                type="button"
                                onClick={() => setShowOtpModal(false)}
                                className={styles.otpModalClose}
                                aria-label="Close"
                            >
                                <X size={20} strokeWidth={2} />
                            </button>
                        </div>
                        <p className={styles.otpModalMessage}>
                            We sent a 6-digit code to <strong>{newEmail}</strong>. Enter it below.
                        </p>

                        <label className={styles.otpLabel}>Verification code</label>
                        <div className={styles.otpContainer}>
                            {otp.map((digit, index) => (
                                <input
                                    key={index}
                                    ref={otpRefs[index]}
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={1}
                                    autoComplete="one-time-code"
                                    className={`${styles.otpInput} ${digit ? styles.otpInputFilled : ''}`}
                                    value={digit}
                                    onChange={(e) => handleOtpChange(index, e.target.value)}
                                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                    aria-label={`Digit ${index + 1}`}
                                />
                            ))}
                        </div>
                        {otpError && <p className={styles.otpError} role="alert">{otpError}</p>}

                        <div className={styles.otpResend}>
                            <button
                                type="button"
                                className={styles.otpResendButton}
                                onClick={handleResendCode}
                                disabled={countdown > 0 || isResending}
                            >
                                {countdown > 0 ? `Resend code in ${countdown}s` : isResending ? 'Sending…' : 'Resend code'}
                            </button>
                        </div>

                        <Button
                            variant="primary"
                            fullWidth
                            onClick={handleVerifyOtp}
                            disabled={isVerifyingOtp || isUpdating || otp.some((d) => !d)}
                        >
                            {isVerifyingOtp || isUpdating ? 'Verifying and updating...' : 'Verify and Update Email'}
                        </Button>
                    </div>
                </div>
            )}
        </>
    );
};

export default UpdateEmailModal;

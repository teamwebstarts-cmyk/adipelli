import React, { useState, useRef, useEffect } from 'react';
import { Modal } from '../../components/common/Modal';
import { Button } from '../../components/common/Button';
import { Mail, Lock, User, Eye, EyeOff, CheckCircle, X } from 'lucide-react';
import { userService } from '../../services';
import { UserRole } from '@adipeli/shared-types/src/user';
import toast from 'react-hot-toast';
import styles from './AddMemberModal.module.css';

interface AddMemberModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}

const AddMemberModal: React.FC<AddMemberModalProps> = ({ isOpen, onClose, onSuccess }) => {
    const [step, setStep] = useState<'email' | 'details'>('email');
    const [email, setEmail] = useState('');
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    
    // Email verification state
    const [emailVerified, setEmailVerified] = useState(false);
    const [showOtpModal, setShowOtpModal] = useState(false);
    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const [isSendingCode, setIsSendingCode] = useState(false);
    const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
    const [isResending, setIsResending] = useState(false);
    const [countdown, setCountdown] = useState(0);
    const [otpError, setOtpError] = useState('');
    const [isCreating, setIsCreating] = useState(false);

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
            setStep('email');
            setEmail('');
            setName('');
            setPassword('');
            setConfirmPassword('');
            setEmailVerified(false);
            setShowOtpModal(false);
            setOtp(['', '', '', '', '', '']);
            setOtpError('');
        }
    }, [isOpen]);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const handleSendCode = async () => {
        const emailTrimmed = email.trim();
        if (!emailTrimmed) {
            toast.error('Please enter an email address');
            return;
        }
        if (!emailRegex.test(emailTrimmed)) {
            toast.error('Please enter a valid email address');
            return;
        }
        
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
        if (!email.trim()) {
            setOtpError('Email is required');
            return;
        }
        setIsVerifyingOtp(true);
        setOtpError('');
        try {
            await userService.verifyEmail(email.trim(), otpString);
            toast.success('Email verified successfully!');
            setEmailVerified(true);
            setShowOtpModal(false);
            setOtp(['', '', '', '', '', '']);
            setStep('details');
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
        if (countdown > 0 || !email.trim()) return;
        setIsResending(true);
        setOtpError('');
        try {
            await userService.sendVerificationCode(email.trim());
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

    const handleCreateUser = async () => {
        if (!name.trim()) {
            toast.error('Please enter a name');
            return;
        }
        if (!password) {
            toast.error('Please enter a password');
            return;
        }
        if (password !== confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }
        if (password.length < 6) {
            toast.error('Password must be at least 6 characters');
            return;
        }

        setIsCreating(true);
        try {
            const userDetails = {
                role: UserRole.ADMIN,
                email: email.trim(),
                name: name.trim(),
                auth: { password: password },
                emailVerified: true,
            };
            
            await userService.inviteAdmin(userDetails);
            toast.success(`Admin user "${name}" created successfully!`);
            onSuccess?.();
            onClose();
        } catch (err: any) {
            console.error('Create user failed', err);
            const msg = err?.response?.data?.message || err.message || 'Failed to create user';
            toast.error(msg);
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title="Add New Admin Member" size="md">
                <div className={styles.content}>
                    {step === 'email' && (
                        <div className={styles.stepContent}>
                            <p className={styles.description}>
                                Enter the email address for the new admin member. We'll send a verification code to confirm the email.
                            </p>
                            
                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Email Address</label>
                                <div className={`${styles.inputWrapper} ${emailVerified ? styles.emailVerifiedWrapper : ''}`}>
                                    <Mail className={styles.fieldIcon} size={18} style={emailVerified ? { color: '#059669' } : undefined} />
                                    <input
                                        type="email"
                                        placeholder="admin@example.com"
                                        className={styles.input}
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                        readOnly={emailVerified}
                                        style={emailVerified ? { backgroundColor: '#f0fdf4', color: '#059669' } : undefined}
                                    />
                                    {email && !emailVerified && (
                                        <span className={styles.verifyButtonWrapper}>
                                            <Button
                                                variant="primary"
                                                size="sm"
                                                onClick={handleSendCode}
                                                disabled={isSendingCode}
                                            >
                                                {isSendingCode ? 'Sending...' : 'Send Code'}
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
                                <div className={styles.nextStep}>
                                    <Button
                                        variant="primary"
                                        fullWidth
                                        onClick={() => setStep('details')}
                                    >
                                        Continue to Details
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}

                    {step === 'details' && (
                        <div className={styles.stepContent}>
                            <p className={styles.description}>
                                Complete the member details to create the admin account.
                            </p>

                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Full Name</label>
                                <div className={styles.inputWrapper}>
                                    <User className={styles.fieldIcon} size={18} />
                                    <input
                                        type="text"
                                        placeholder="John Doe"
                                        className={styles.input}
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>

                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Password</label>
                                <div className={styles.inputWrapper}>
                                    <Lock className={styles.fieldIcon} size={18} />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="Create a password"
                                        className={styles.input}
                                        style={{ paddingRight: '40px' }}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className={styles.eyeButton}
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>

                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Confirm Password</label>
                                <div className={styles.inputWrapper}>
                                    <Lock className={styles.fieldIcon} size={18} />
                                    <input
                                        type={showConfirmPassword ? 'text' : 'password'}
                                        placeholder="Confirm your password"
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
                            </div>

                            <div className={styles.actions}>
                                <Button
                                    variant="ghost"
                                    onClick={() => setStep('email')}
                                >
                                    Back
                                </Button>
                                <Button
                                    variant="primary"
                                    onClick={handleCreateUser}
                                    disabled={isCreating}
                                    fullWidth
                                >
                                    {isCreating ? 'Creating User...' : 'Create Admin User'}
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </Modal>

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
                            We sent a 6-digit code to <strong>{email}</strong>. Enter it below.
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
                            disabled={isVerifyingOtp || otp.some((d) => !d)}
                        >
                            {isVerifyingOtp ? 'Verifying...' : 'Verify and continue'}
                        </Button>
                    </div>
                </div>
            )}
        </>
    );
};

export default AddMemberModal;

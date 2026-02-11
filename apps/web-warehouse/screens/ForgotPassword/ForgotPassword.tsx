import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import styles from './ForgotPassword.module.css';
import toast from 'react-hot-toast';
import { Mail, ArrowRight, Lock, Eye, EyeOff } from 'lucide-react';
import { Loader } from '../../components/Loader/Loader';
import { sendPasswordResetOTP, resetPasswordWithOTP } from '../../services';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ForgotPassword: React.FC = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState<1 | 2>(1);
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isResending, setIsResending] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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

    useEffect(() => {
        if (countdown > 0) {
            const t = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(t);
        }
    }, [countdown]);

    const handleSendCode = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = email.trim();
        if (!trimmed) {
            toast.error('Please enter your email address');
            return;
        }
        if (!emailRegex.test(trimmed)) {
            toast.error('Please enter a valid email address');
            return;
        }
        setIsLoading(true);
        try {
            await sendPasswordResetOTP(trimmed);
            setStep(2);
            setCountdown(60);
            setOtp(['', '', '', '', '', '']);
            toast.success('Verification code sent to your email. Check your inbox.');
            setTimeout(() => otpRefs[0].current?.focus(), 100);
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.message || 'Failed to send code';
            toast.error(msg);
        } finally {
            setIsLoading(false);
        }
    };

    const handleOtpChange = (index: number, value: string) => {
        if (value && !/^\d+$/.test(value)) return;
        setOtpError('');
        const next = [...otp];
        next[index] = value.slice(-1);
        setOtp(next);
        if (value && index < 5) otpRefs[index + 1].current?.focus();
    };

    const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) otpRefs[index - 1].current?.focus();
    };

    const handleResendCode = async () => {
        if (countdown > 0 || !email.trim()) return;
        setIsResending(true);
        try {
            await sendPasswordResetOTP(email.trim());
            setCountdown(60);
            setOtp(['', '', '', '', '', '']);
            setOtpError('');
            toast.success('Code sent again. Check your email.');
            otpRefs[0].current?.focus();
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.message || 'Failed to resend code';
            toast.error(msg);
        } finally {
            setIsResending(false);
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        const otpString = otp.join('');
        if (otpString.length !== 6) {
            toast.error('Please enter the full 6-digit code');
            return;
        }
        if (newPassword.length < 6) {
            toast.error('Password must be at least 6 characters');
            return;
        }
        if (newPassword !== confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }
        setIsLoading(true);
        try {
            await resetPasswordWithOTP({
                email: email.trim().toLowerCase(),
                otp: otpString,
                newPassword,
            });
            toast.success('Password reset successfully. You can sign in now.');
            navigate('/login');
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.message || 'Failed to reset password';
            setOtpError(msg);
            setOtp(['', '', '', '', '', '']);
            otpRefs[0].current?.focus();
            toast.error(msg);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.splitWrapper}>
                <div className={styles.visualSection}>
                    <div className={styles.visualContent}>
                        <div className={styles.visualGlass}>
                            <h2>Security First</h2>
                            <p>We use industry-standard encryption to keep your data safe. Recover your account with a quick email verification.</p>
                        </div>
                    </div>
                </div>

                <div className={styles.formSection}>
                    <div className={styles.formContainer}>
                        <div className={styles.header}>
                            <div className={styles.logoRow}>
                                <img src="/favicon.png" alt="Adipelli" className={styles.logoIcon} />
                                <span className={styles.brandName}>Adipelli</span>
                            </div>
                            <h1 className={styles.title}>{step === 1 ? 'Forgot password?' : 'Reset password'}</h1>
                            <p className={styles.subtitle}>
                                {step === 1
                                    ? "Enter your email and we'll send you a 6-digit code."
                                    : `Enter the code sent to ${email} and choose a new password.`}
                            </p>
                        </div>

                        {step === 1 ? (
                            <form onSubmit={handleSendCode} className={styles.form}>
                                <div className={styles.inputGroup}>
                                    <label className={styles.label}>Email address</label>
                                    <div className={styles.inputWrapper}>
                                        <Mail className={styles.fieldIcon} size={18} />
                                        <input
                                            type="email"
                                            name="email"
                                            placeholder="you@company.com"
                                            className={styles.input}
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>
                                <button type="submit" className={styles.submitButton} disabled={isLoading}>
                                    {isLoading ? (
                                        <Loader inline message="Sending code…" />
                                    ) : (
                                        <>
                                            <span>Send code</span>
                                            <ArrowRight size={20} />
                                        </>
                                    )}
                                </button>
                                <div className={styles.backLink}>
                                    <Link to="/login">← Back to log in</Link>
                                </div>
                            </form>
                        ) : (
                            <form onSubmit={handleResetPassword} className={styles.form}>
                                <div className={styles.inputGroup}>
                                    <label className={styles.label}>Verification code</label>
                                    <div className={styles.otpContainer}>
                                        {otp.map((digit, index) => (
                                            <input
                                                key={index}
                                                ref={otpRefs[index]}
                                                type="text"
                                                inputMode="numeric"
                                                maxLength={1}
                                                autoComplete="one-time-code"
                                                className={`${styles.otpInput} ${digit ? styles.otpInputFilled : ''} ${otpError ? styles.otpInputError : ''}`}
                                                value={digit}
                                                onChange={(e) => handleOtpChange(index, e.target.value)}
                                                onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                                aria-label={`Digit ${index + 1}`}
                                                aria-invalid={!!otpError}
                                                aria-describedby={otpError ? 'otp-error' : undefined}
                                            />
                                        ))}
                                    </div>
                                    {otpError && (
                                        <p id="otp-error" className={styles.otpErrorText} role="alert">
                                            {otpError}
                                        </p>
                                    )}
                                    <button
                                        type="button"
                                        className={styles.resendButton}
                                        onClick={handleResendCode}
                                        disabled={countdown > 0 || isResending}
                                    >
                                        {countdown > 0 ? `Resend in ${countdown}s` : isResending ? 'Sending…' : 'Resend code'}
                                    </button>
                                </div>

                                <div className={styles.inputGroup}>
                                    <label className={styles.label}>New password</label>
                                    <div className={styles.inputWrapper}>
                                        <Lock className={styles.fieldIcon} size={18} />
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            name="newPassword"
                                            placeholder="At least 6 characters"
                                            className={styles.input}
                                            style={{ paddingRight: '40px' }}
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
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
                                    <label className={styles.label}>Confirm password</label>
                                    <div className={styles.inputWrapper}>
                                        <Lock className={styles.fieldIcon} size={18} />
                                        <input
                                            type={showConfirmPassword ? 'text' : 'password'}
                                            name="confirmPassword"
                                            placeholder="Confirm new password"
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

                                <button type="submit" className={styles.submitButton} disabled={isLoading}>
                                    {isLoading ? (
                                        <Loader inline message="Resetting…" />
                                    ) : (
                                        <>
                                            <span>Reset password</span>
                                            <ArrowRight size={20} />
                                        </>
                                    )}
                                </button>
                                <div className={styles.backLink}>
                                    <button
                                        type="button"
                                        onClick={() => setStep(1)}
                                        className={styles.backButton}
                                    >
                                        Use a different email
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                    <div className={styles.footer}>
                        © {new Date().getFullYear()} Adipelli Warehouse.
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;

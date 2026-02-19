import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import styles from './SignUp.module.css';
import toast from 'react-hot-toast';
import { Mail, Lock, User, ArrowRight, Chrome, Eye, EyeOff, CheckCircle, X } from 'lucide-react';
import { Loader } from '../../components/Loader/Loader';
import { userService, session, authService } from '../../services';
import { useSession } from '../../contexts/SessionContext';
import { AuthType } from '@adipeli/shared-types/src/user';

const SignUp: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { checkSession } = useSession();

    const role = location.state?.role as string | undefined;

    React.useEffect(() => {
        if (!role) {
            navigate('/', { replace: true });
        }
    }, [role, navigate]);

    const effectiveRole = role || 'warehouse';

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: ''
    });

    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // Email verification (same flow as cart-sync)
    const [emailVerified, setEmailVerified] = useState(false);
    const [showOtpModal, setShowOtpModal] = useState(false);
    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const [isSendingCode, setIsSendingCode] = useState(false);
    const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
    const [isResending, setIsResending] = useState(false);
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

    if (!role) return null;

    const getRoleTitle = () => {
        if (effectiveRole === 'warehouse') return 'Join as Warehouse';
        if (effectiveRole === 'manufacturer') return 'Join as Manufacturer';
        return 'Create Account';
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
        if (name === 'email' && emailVerified) {
            setEmailVerified(false);
        }
    };

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const handleSendCode = async (e: React.FormEvent) => {
        e.preventDefault();
        const email = formData.email.trim();
        if (!email) {
            toast.error('Please enter your email address');
            return;
        }
        if (!emailRegex.test(email)) {
            toast.error('Please enter a valid email address');
            return;
        }
        setIsSendingCode(true);
        setOtpError('');
        try {
            await userService.sendVerificationCode(email);
            toast.success('Verification code sent to your email');
            setShowOtpModal(true);
            setOtp(['', '', '', '', '', '']);
            setCountdown(60);
            setTimeout(() => otpRefs[0].current?.focus(), 100);
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.message || 'Failed to send verification code';
            if (msg.toLowerCase().includes('already registered') || msg.toLowerCase().includes('already exists')) {
                toast.error('This email is already registered. Please sign in.');
                setTimeout(() => navigate('/login', { state: { role: effectiveRole } }), 1500);
            } else {
                toast.error(msg);
            }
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
        if (!formData.email) {
            setOtpError('Email is required');
            return;
        }
        setIsVerifyingOtp(true);
        setOtpError('');
        try {
            await userService.verifyEmail(formData.email, otpString);
            toast.success('Email verified successfully!');
            setEmailVerified(true);
            setShowOtpModal(false);
            setOtp(['', '', '', '', '', '']);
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
        if (countdown > 0 || !formData.email) return;
        setIsResending(true);
        setOtpError('');
        try {
            await userService.sendVerificationCode(formData.email);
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

    const handleCloseOtpModal = () => {
        setShowOtpModal(false);
        setOtp(['', '', '', '', '', '']);
        setOtpError('');
    };

    const handleSignUp = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!emailVerified) {
            toast.error('Please verify your email before creating an account');
            return;
        }
        if (formData.password.length < 6) {
            toast.error('Password must be at least 6 characters long');
            return;
        }
        if (formData.password !== formData.confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }
        registerUser();
    };

    const registerUser = async () => {
        setIsLoading(true);
        try {
            const userDetails = {
                role: effectiveRole,
                email: formData.email,
                name: formData.name,
                auth: { password: formData.password },
                profile: {},
                emailVerified: true,
            };
            await userService.register(userDetails);

            // Explicitly ignore response.authToken from register as it may completely lack session ID
            // Always perform fresh login to get a proper session-compatible token
            try {
                const loginResponse = await authService.authenticate(AuthType.local, {
                    username: formData.email,
                    password: formData.password
                });

                if (loginResponse && loginResponse.authToken) {
                    await session.start(loginResponse.authToken, loginResponse.user);
                    await checkSession();

                    // Small delay to ensure session propagation and prevent race conditions
                    await new Promise(resolve => setTimeout(resolve, 500));

                    toast.success('Account created successfully!');
                    navigate('/dashboard', { replace: true });
                    return;
                }
            } catch (loginErr) {
                console.warn("Auto-login failed after registration", loginErr);
                // Fallthrough to redirect to login
            }

            toast.success('Account created. Please log in.');
            navigate('/login', { state: { role: effectiveRole }, replace: true });
        } catch (err: any) {
            console.error('Sign up failed', err);
            const msg = err?.response?.data?.message || err.message || 'Failed to create account';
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
                            <h2>Join the Network</h2>
                            <p>Connect with thousands of warehouses and manufacturers. Scale your operations with our unified platform.</p>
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
                            <h1 className={styles.title}>{getRoleTitle()}</h1>
                            <p className={styles.subtitle}>
                                {emailVerified ? 'Complete your profile to create your account.' : 'Enter your email and verify it to continue.'}
                            </p>
                        </div>

                        <form onSubmit={emailVerified ? handleSignUp : handleSendCode} className={styles.form}>
                            {/* Step 1: Email + Verify */}
                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Email Address</label>
                                <div className={`${styles.inputWrapper} ${emailVerified ? styles.emailVerifiedWrapper : ''}`}>
                                    <Mail className={styles.fieldIcon} size={18} style={emailVerified ? { color: '#059669' } : undefined} />
                                    <input
                                        type="email"
                                        name="email"
                                        placeholder="name@company.com"
                                        className={styles.input}
                                        value={formData.email}
                                        onChange={handleChange}
                                        required
                                        readOnly={emailVerified}
                                        style={emailVerified ? { backgroundColor: '#f0fdf4', color: '#059669' } : undefined}
                                    />
                                    {formData.email && (
                                        <span className={styles.verifyButtonWrapper}>
                                            {emailVerified ? (
                                                <span className={styles.verifiedBadge} title="Verified">
                                                    <CheckCircle size={20} />
                                                    <span>Verified</span>
                                                </span>
                                            ) : (
                                                <button
                                                    type="submit"
                                                    className={styles.sendCodeButton}
                                                    disabled={isSendingCode}
                                                >
                                                    {isSendingCode ? (
                                                        <Loader inline message="" />
                                                    ) : (
                                                        'Send Code'
                                                    )}
                                                </button>
                                            )}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Step 2: Name, Password, Confirm (only after email verified) */}
                            {emailVerified && (
                                <>
                                    <div className={styles.inputGroup}>
                                        <label className={styles.label}>Full Name</label>
                                        <div className={styles.inputWrapper}>
                                            <User className={styles.fieldIcon} size={18} />
                                            <input
                                                type="text"
                                                name="name"
                                                placeholder="John Doe"
                                                className={styles.input}
                                                value={formData.name}
                                                onChange={handleChange}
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
                                                name="password"
                                                placeholder="Create a password"
                                                className={styles.input}
                                                style={{ paddingRight: '40px' }}
                                                value={formData.password}
                                                onChange={handleChange}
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
                                                name="confirmPassword"
                                                placeholder="Confirm your password"
                                                className={styles.input}
                                                style={{ paddingRight: '40px' }}
                                                value={formData.confirmPassword}
                                                onChange={handleChange}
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
                                            <Loader inline message="Creating Account..." />
                                        ) : (
                                            <>
                                                <span>Create Account</span>
                                                <ArrowRight size={20} />
                                            </>
                                        )}
                                    </button>
                                </>
                            )}

                            {!emailVerified && (
                                <p className={styles.verifyHint}>
                                    We'll send a 6-digit code to your email. Enter it to verify and continue.
                                </p>
                            )}

                            <div className={styles.divider}>
                                <span>Or register with</span>
                            </div>

                            <div className={styles.socialButtons} style={{ gridTemplateColumns: '1fr' }}>
                                <a
                                    href="http://localhost:8000/api/v1/auth/google/signup"
                                    className={styles.socialBtn}
                                    style={{ textDecoration: 'none' }}
                                >
                                    <Chrome size={20} />
                                    <span>Google</span>
                                </a>
                            </div>

                            <div className={styles.loginLink}>
                                Already have an account? <Link to="/login" state={{ role: effectiveRole }}>Sign in</Link>
                            </div>
                        </form>
                    </div>
                    <div className={styles.footer}>
                        © {new Date().getFullYear()} Adipelli Warehouse.
                    </div>
                </div>
            </div>

            {/* OTP Verification Modal */}
            {showOtpModal && (
                <div className={styles.modalOverlay} onClick={handleCloseOtpModal}>
                    <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <h3 className={styles.modalTitle}>Verify your email</h3>
                            <button type="button" onClick={handleCloseOtpModal} className={styles.modalClose} aria-label="Close">
                                <X size={20} strokeWidth={2} />
                            </button>
                        </div>
                        <p className={styles.modalMessage}>
                            We sent a 6-digit code to <strong className={styles.modalEmailInline}>{formData.email}</strong>. Enter it below.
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

                        <div className={styles.modalResend}>
                            <button
                                type="button"
                                className={styles.modalResendButton}
                                onClick={handleResendCode}
                                disabled={countdown > 0 || isResending}
                            >
                                {countdown > 0 ? `Resend code in ${countdown}s` : isResending ? 'Sending…' : 'Resend code'}
                            </button>
                        </div>

                        <button
                            type="button"
                            className={styles.modalVerifyButton}
                            onClick={handleVerifyOtp}
                            disabled={isVerifyingOtp || otp.some((d) => !d)}
                        >
                            {isVerifyingOtp ? <Loader inline message="" /> : 'Verify and continue'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SignUp;

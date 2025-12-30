import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import styles from './ForgotPassword.module.css';
import toast from 'react-hot-toast';
import { Mail, LayoutDashboard, ArrowRight, Lock, KeyRound, Eye, EyeOff } from 'lucide-react';
import { Loader } from '../../components/Loader/Loader';

const ForgotPassword: React.FC = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState<1 | 2>(1); // Step 1: Email, Step 2: OTP & New Password
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleSendCode = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            // Mock API call to send OTP
            await new Promise(resolve => setTimeout(resolve, 1500));
            setStep(2);
            toast.success("Verification code sent to your email");
        } catch (err: any) {
            toast.error("Failed to send code");
        } finally {
            setIsLoading(false);
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            // Mock API call to verify OTP and reset password
            await new Promise(resolve => setTimeout(resolve, 1500));
            toast.success("Password reset successfully!");
            navigate('/login');
        } catch (err: any) {
            toast.error("Failed to reset password");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.splitWrapper}>
                {/* Visual Side - LEFT */}
                <div className={styles.visualSection}>
                    <div className={styles.visualContent}>
                        <div className={styles.visualGlass}>
                            <h2>Security First</h2>
                            <p>We use industry-standard encryption to keep your data safe and secure. Recover your account easily.</p>
                        </div>
                    </div>
                </div>

                {/* Form Side - RIGHT */}
                <div className={styles.formSection}>
                    <div className={styles.formContainer}>
                        <div className={styles.header}>
                            <div className={styles.logoRow}>
                                <LayoutDashboard size={32} className={styles.logoIcon} />
                                <span className={styles.brandName}>Adipelli</span>
                            </div>
                            <h1 className={styles.title}>{step === 1 ? "Forgot password?" : "Reset Password"}</h1>
                            <p className={styles.subtitle}>
                                {step === 1
                                    ? "No worries, we'll send you a verification code."
                                    : `Enter the code sent to ${email} and your new password.`}
                            </p>
                        </div>

                        {step === 1 ? (
                            <form onSubmit={handleSendCode} className={styles.form}>
                                <div className={styles.inputGroup}>
                                    <label className={styles.label}>Email Address</label>
                                    <div className={styles.inputWrapper}>
                                        <Mail className={styles.fieldIcon} size={18} />
                                        <input
                                            type="email"
                                            name="email"
                                            placeholder="Enter your email"
                                            className={styles.input}
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>

                                <button type="submit" className={styles.submitButton} disabled={isLoading}>
                                    {isLoading ? (
                                        <Loader inline message="Sending Code..." />
                                    ) : (
                                        <>
                                            <span>Send Code</span>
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
                                    <label className={styles.label}>Verification Code</label>
                                    <div className={styles.inputWrapper}>
                                        <KeyRound className={styles.fieldIcon} size={18} />
                                        <input
                                            type="text"
                                            name="otp"
                                            placeholder="Enter 6-digit code"
                                            className={styles.input}
                                            value={otp}
                                            onChange={(e) => setOtp(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className={styles.inputGroup}>
                                    <label className={styles.label}>New Password</label>
                                    <div className={styles.inputWrapper}>
                                        <Lock className={styles.fieldIcon} size={18} />
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            name="newPassword"
                                            placeholder="Create new password"
                                            className={styles.input}
                                            style={{ paddingRight: '40px' }}
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            style={{
                                                position: 'absolute',
                                                right: '12px',
                                                top: '50%',
                                                transform: 'translateY(-50%)',
                                                background: 'none',
                                                border: 'none',
                                                outline: 'none', // Removed outline as requested
                                                cursor: 'pointer',
                                                color: '#9CA3AF',
                                                padding: 0,
                                                display: 'flex',
                                                alignItems: 'center'
                                            }}
                                        >
                                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                        </button>
                                    </div>
                                </div>

                                <button type="submit" className={styles.submitButton} disabled={isLoading}>
                                    {isLoading ? (
                                        <Loader inline message="Resetting..." />
                                    ) : (
                                        <>
                                            <span>Reset Password</span>
                                            <ArrowRight size={20} />
                                        </>
                                    )}
                                </button>

                                <div className={styles.backLink}>
                                    <button
                                        type="button"
                                        onClick={() => setStep(1)}
                                        style={{
                                            background: 'none',
                                            border: 'none',
                                            color: '#6B7280',
                                            cursor: 'pointer',
                                            textDecoration: 'underline'
                                        }}
                                    >
                                        Change Email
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

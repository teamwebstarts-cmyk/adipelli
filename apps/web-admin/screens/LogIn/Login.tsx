import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './Login.module.css';
import { authService, session } from '../../services';
import { AuthType } from '@adipeli/shared-types/src/user';
import { useSession } from '../../contexts/SessionContext';
import toast from 'react-hot-toast';
import { Mail, Lock, LayoutDashboard, Loader2, ArrowRight } from 'lucide-react';

const Login: React.FC = () => {
    const navigate = useNavigate();
    const { checkSession } = useSession();
    const [credentials, setCredentials] = useState({ email: '', password: '' });
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setCredentials({ ...credentials, [e.target.name]: e.target.value });
        setError(''); // Clear error on input
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            // Authenticate with backend
            const response = await authService.authenticate(AuthType.local, {
                username: credentials.email,
                password: credentials.password
            });

            if (!response.authToken) {
                throw new Error("Authentication failed: No token received");
            }

            // Start Session
            await session.start(response.authToken, response.user);

            // Refresh context
            await checkSession();

            toast.success(`Welcome back, ${response.user.name || 'Admin'}!`);
            navigate('/dashboard');

        } catch (err: any) {
            console.error("Login failed", err);
            const msg = err?.response?.data?.message || err.message || "Invalid email or password";
            setError(msg);
            toast.error(msg);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <div className={styles.header}>
                    <div className={styles.logoIcon}>
                        <LayoutDashboard size={32} color="#ffffff" />
                    </div>
                    <h1 className={styles.title}>Admin Portal</h1>
                    <p className={styles.subtitle}>Welcome back! Please sign in to continue.</p>
                </div>

                {error && (
                    <div className={styles.errorAlert}>
                        <p>{error}</p>
                    </div>
                )}

                <form onSubmit={handleLogin} className={styles.form}>
                    <div className={styles.inputGroup}>
                        <label className={styles.label}>Email Address</label>
                        <div className={styles.inputWrapper}>
                            <Mail className={styles.fieldIcon} size={18} />
                            <input
                                type="email"
                                name="email"
                                placeholder="name@company.com"
                                className={styles.input}
                                value={credentials.email}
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
                                type="password"
                                name="password"
                                placeholder="••••••••"
                                className={styles.input}
                                value={credentials.password}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className={styles.forgotPassword}>
                            <a href="#">Forgot password?</a>
                        </div>
                    </div>

                    <button type="submit" className={styles.submitButton} disabled={isLoading}>
                        {isLoading ? (
                            <>
                                <Loader2 className={styles.spinner} size={20} />
                                <span>Signing in...</span>
                            </>
                        ) : (
                            <>
                                <span>Sign In</span>
                                <ArrowRight size={20} />
                            </>
                        )}
                    </button>
                </form>

                <div className={styles.footer}>
                    <p>© {new Date().getFullYear()} Adipelli Admin. All rights reserved.</p>
                </div>
            </div>
        </div>
    );
};

export default Login;

import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import styles from './Login.module.css';
import { authService, session } from '../../services';
import { AuthType, UserRole } from '@adipeli/shared-types/src/user';
import { useSession } from '../../contexts/SessionContext';
import toast from 'react-hot-toast';
import { Mail, Lock, ArrowRight, Chrome, Eye, EyeOff } from 'lucide-react';
import { Loader } from '../../components/Loader/Loader';

const Login: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { checkSession } = useSession();

    // Get role from state, default to null if accessed directly
    const role = location.state?.role as string | undefined;

    // Effect to redirect if no role is present
    React.useEffect(() => {
        if (!role) {
            navigate('/', { replace: true });
        }
    }, [role, navigate]);

    const [credentials, setCredentials] = useState({ email: '', password: '' });
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    // If role is missing, don't render (waiting for redirect)
    if (!role) return null;

    const getRoleTitle = () => {
        if (role === 'warehouse') return 'Warehouse Portal';
        if (role === 'manufacturer') return 'Manufacturer Portal';
        return 'Welcome Back';
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setCredentials({ ...credentials, [e.target.name]: e.target.value });
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const response = await authService.authenticate(AuthType.local, {
                username: credentials.email,
                password: credentials.password
            });

            if (!response.authToken) {
                throw new Error("Authentication failed: No token received");
            }

            // Check for valid role
            const userRole = response.user.role;
            if (userRole !== UserRole.MANUFACTURER && userRole !== UserRole.WAREHOUSE) {
                throw new Error("Access denied: Only Manufacturers and Warehouse managers can login here.");
            }

            await session.start(response.authToken, response.user);
            await checkSession();

            toast.success(`Welcome back, ${response.user.name || 'User'}!`);
            navigate('/dashboard');

        } catch (err: any) {
            console.error("Login failed", err);
            const msg = err?.response?.data?.message || err.message || "Invalid email or password";
            toast.error(msg);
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
                            <h2>Streamline Your Logistics</h2>
                            <p>Manage inventory, track shipments, and optimize your supply chain with our advanced warehouse management system.</p>
                        </div>
                    </div>
                </div>

                {/* Form Side - RIGHT */}
                <div className={styles.formSection}>
                    <div className={styles.formContainer}>
                        <div className={styles.header}>
                            <div className={styles.logoRow}>
                                <img src="/favicon.png" alt="Adipelli" className={styles.logoIcon} />
                                <span className={styles.brandName}>Adipelli</span>
                            </div>
                            <h1 className={styles.title}>{getRoleTitle()}</h1>
                            <p className={styles.subtitle}>Please enter your details to sign in.</p>
                        </div>

                        <form onSubmit={handleLogin} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Email Address</label>
                                <div className={styles.inputWrapper}>
                                    <Mail className={styles.fieldIcon} size={18} />
                                    <input
                                        type="email"
                                        name="email"
                                        placeholder="Enter your email"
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
                                        type={showPassword ? "text" : "password"}
                                        name="password"
                                        placeholder="••••••••"
                                        className={styles.input}
                                        style={{ paddingRight: '40px' }}
                                        value={credentials.password}
                                        onChange={handleChange}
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
                                            outline: 'none', // Removed outline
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

                            <div className={styles.optionsRow} style={{ justifyContent: 'flex-end' }}>
                                <Link to="/forgot-password" className={styles.forgotPassword}>Forgot password?</Link>
                            </div>

                            <button type="submit" className={styles.submitButton} disabled={isLoading}>
                                {isLoading ? (
                                    <Loader inline message="Signing in..." />
                                ) : (
                                    <>
                                        <span>Sign in</span>
                                        <ArrowRight size={20} />
                                    </>
                                )}
                            </button>

                            <div className={styles.divider}>
                                <span>Or sign in with</span>
                            </div>

                            <div className={styles.socialButtons} style={{ gridTemplateColumns: '1fr' }}>
                                {/* Wiring up Google Auth - Assuming backend is localhost:8000 */}
                                <a
                                    href="http://localhost:8000/api/v1/auth/google"
                                    className={styles.socialBtn}
                                    style={{ textDecoration: 'none' }}
                                >
                                    <Chrome size={20} />
                                    <span>Google</span>
                                </a>
                            </div>

                            <div className={styles.signUpLink}>
                                Don't have an account? <Link to="/signup" state={{ role }}>Sign up now</Link>
                            </div>
                        </form>
                    </div>
                    <div className={styles.footer}>
                        © {new Date().getFullYear()} Adipelli Warehouse.
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;

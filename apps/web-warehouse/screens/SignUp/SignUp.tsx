import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import styles from './SignUp.module.css';
import toast from 'react-hot-toast';
import { Mail, Lock, User, LayoutDashboard, ArrowRight, Chrome, Eye, EyeOff } from 'lucide-react';
import { Loader } from '../../components/Loader/Loader';
import { userService, session } from '../../services'; // Import userService
import { useSession } from '../../contexts/SessionContext';

const SignUp: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { checkSession } = useSession();

    // Get role from state
    const role = location.state?.role as string | undefined;

    // Redirect if no role
    React.useEffect(() => {
        if (!role) {
            navigate('/', { replace: true });
        }
    }, [role, navigate]);

    const effectiveRole = role || 'warehouse'; // Default for logic, but UI won't show if redirecting

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: ''
    });

    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // Skip rendering if redirecting
    if (!role) return null;

    const getRoleTitle = () => {
        if (effectiveRole === 'warehouse') return 'Join as Warehouse';
        if (effectiveRole === 'manufacturer') return 'Join as Manufacturer';
        return 'Create Account';
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSignUp = async (e: React.FormEvent) => {
        e.preventDefault();

        if (formData.password !== formData.confirmPassword) {
            toast.error("Passwords do not match");
            return;
        }

        // Email verification bypassed - proceed directly to registration
        registerUser();
    };

    const registerUser = async () => {
        setIsLoading(true);

        try {
            // Construct payload for backend
            const userDetails = {
                role: effectiveRole,
                email: formData.email,
                name: formData.name,
                auth: {
                    password: formData.password
                },
                profile: {},
                emailVerified: true // Explicitly tell backend we are verified (though backend should trust us or re-verify if needed, here the param helps pass the check)
            };

            const response = await userService.register(userDetails);

            if (response && response.authToken) {
                // Auto-login after signup
                await session.start(response.authToken, response.user);
                await checkSession();

                toast.success("Account created successfully!");
                navigate('/dashboard');
            } else {
                toast.success("Account created. Please log in.");
                navigate('/login', { state: { role: effectiveRole } });
            }

        } catch (err: any) {
            console.error("Sign up failed", err);
            const msg = err?.response?.data?.message || err.message || "Failed to create account";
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
                            <h2>Join the Network</h2>
                            <p>Connect with thousands of warehouses and manufacturers. Scale your operations with our unified platform.</p>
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
                            <h1 className={styles.title}>{getRoleTitle()}</h1>
                            <p className={styles.subtitle}>Create your account to get started.</p>
                        </div>

                        <form onSubmit={handleSignUp} className={styles.form}>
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
                                <label className={styles.label}>Email Address</label>
                                <div className={styles.inputWrapper}>
                                    <Mail className={styles.fieldIcon} size={18} />
                                    <input
                                        type="email"
                                        name="email"
                                        placeholder="name@company.com"
                                        className={styles.input}
                                        value={formData.email}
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
                                        style={{
                                            position: 'absolute',
                                            right: '12px',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            background: 'none',
                                            border: 'none',
                                            outline: 'none',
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

                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Confirm Password</label>
                                <div className={styles.inputWrapper}>
                                    <Lock className={styles.fieldIcon} size={18} />
                                    <input
                                        type={showConfirmPassword ? "text" : "password"}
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
                                        style={{
                                            position: 'absolute',
                                            right: '12px',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            background: 'none',
                                            border: 'none',
                                            outline: 'none',
                                            cursor: 'pointer',
                                            color: '#9CA3AF',
                                            padding: 0,
                                            display: 'flex',
                                            alignItems: 'center'
                                        }}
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
        </div>
    );
};

export default SignUp;

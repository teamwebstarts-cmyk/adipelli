import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './Login.module.css';

const Login: React.FC = () => {
    const navigate = useNavigate();
    const [credentials, setCredentials] = useState({ email: '', password: '' });
    const [error, setError] = useState('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setCredentials({ ...credentials, [e.target.name]: e.target.value });
    };

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();

        // Dummy Validation logic
        if (credentials.email === 'admin@test.com' && credentials.password === '123456') {
            // Token set kar rahe hain jo PrivateRoute check karega
            localStorage.setItem('token', 'dummy-token-123');
            navigate('/dashboard');
        } else {
            setError('Invalid email or password!');
        }
    };

    return (
        <div className={styles.wrapper}>
            <div className={styles.loginBox}>
                <h2 className={styles.title}>Admin Login</h2>
                <p className={styles.subtitle}>Please enter your details to login</p>

                {error && <div className={styles.error}>{error}</div>}

                <form onSubmit={handleLogin}>
                    <div className={styles.inputGroup}>
                        <label className={styles.label}>Email Address</label>
                        <input
                            type="email"
                            name="email"
                            placeholder="admin@test.com"
                            className={styles.input}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className={styles.inputGroup}>
                        <label className={styles.label}>Password</label>
                        <input
                            type="password"
                            name="password"
                            placeholder="123456"
                            className={styles.input}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <button type="submit" className={styles.button}>
                        Sign In
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Login;

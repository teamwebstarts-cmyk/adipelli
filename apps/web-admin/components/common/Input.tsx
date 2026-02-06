import React from 'react';
import styles from './Input.module.css';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    fullWidth?: boolean;
    icon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({ label, error, fullWidth, icon, style, className, ...props }) => {
    return (
        <div className={`${styles.wrapper} ${fullWidth ? styles.fullWidth : ''}`}>
            {label && (
                <label className={styles.label}>
                    {label} {props.required && <span style={{ color: 'red', marginLeft: '2px' }}>*</span>}
                </label>
            )}
            <div className={styles.inputWrapper}>
                {icon && (
                    <div className={styles.iconWrapper}>
                        {icon}
                    </div>
                )}
                <input
                    className={`
                        ${styles.input}
                        ${icon ? styles.hasIcon : ''}
                        ${error ? styles.errorBorder : ''}
                        ${className || ''}
                    `}
                    style={style}
                    {...props}
                />
            </div>
            {error && (
                <p className={styles.errorMessage}>{error}</p>
            )}
        </div>
    );
};

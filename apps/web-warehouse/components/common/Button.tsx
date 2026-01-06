import React from 'react';
import styles from './Button.module.css';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
    size?: 'sm' | 'md' | 'lg';
    icon?: React.ReactNode;
    fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
    variant = 'primary',
    size = 'md',
    icon,
    children,
    className,
    style,
    fullWidth,
    ...props
}) => {
    return (
        <button
            className={`
                ${styles.base}
                ${styles[variant]}
                ${styles[size]}
                ${fullWidth ? styles.fullWidth : ''}
                ${props.disabled ? styles.disabled : ''}
                ${className || ''}
            `}
            style={style}
            {...props}
        >
            {icon}
            {children}
        </button>
    );
};

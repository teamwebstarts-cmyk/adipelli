import React, { useState, useRef, useEffect } from 'react';
import styles from './Select.module.css';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    error?: string;
    fullWidth?: boolean;
    options: { value: string; label: string }[];
    direction?: 'up' | 'down';
}

export const Select: React.FC<SelectProps> = ({ label, error, fullWidth, options, style, className, direction = 'down', ...props }) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const selectedOption = options.find(opt => opt.value === props.value) || options[0];

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = (value: string) => {
        if (props.onChange) {
            const event = {
                target: {
                    value,
                    name: props.name
                }
            } as React.ChangeEvent<HTMLSelectElement>;
            props.onChange(event);
        }
        setIsOpen(false);
    };

    return (
        <div
            className={`${styles.wrapper} ${fullWidth ? styles.fullWidth : ''}`}
            ref={containerRef}
            style={style}
        >
            {label && (
                <label className={styles.label}>
                    {label} {props.required && <span style={{ color: 'red', marginLeft: '2px' }}>*</span>}
                </label>
            )}
            <div className={styles.selectWrapper}>
                <div
                    className={`
                        ${styles.trigger}
                        ${isOpen ? styles.open : ''}
                        ${error ? styles.errorBorder : ''}
                        ${className || ''}
                    `}
                    onClick={() => setIsOpen(!isOpen)}
                >
                    <span className={styles.value}>{selectedOption ? selectedOption.label : 'Select...'}</span>
                    <div className={styles.iconWrapper}>
                        <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </div>
                </div>

                {isOpen && (
                    <div className={`${styles.dropdown} ${direction === 'up' ? styles.dropUp : ''}`}>
                        {options.map(opt => (
                            <div
                                key={opt.value}
                                className={`${styles.option} ${opt.value === props.value ? styles.selected : ''}`}
                                onClick={() => handleSelect(opt.value)}
                            >
                                {opt.label}
                            </div>
                        ))}
                    </div>
                )}
            </div>
            {error && (
                <p className={styles.errorMessage}>{error}</p>
            )}
        </div>
    );
};

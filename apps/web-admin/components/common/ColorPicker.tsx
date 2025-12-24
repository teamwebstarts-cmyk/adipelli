import React from 'react';
import { Check } from 'lucide-react';
import styles from './ColorPicker.module.css';

interface ColorPickerProps {
    value: string;
    onChange: (color: string) => void;
    label?: string;
}

export const ColorPicker: React.FC<ColorPickerProps> = ({ value, onChange, label }) => {
    // Curated high-quality gradients/colors for premium look
    const presets = [
        'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)', // Indigo-Purple
        'linear-gradient(135deg, #3b82f6 0%, #2dd4bf 100%)', // Blue-Teal
        'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)', // Amber-Red
        'linear-gradient(135deg, #10b981 0%, #3b82f6 100%)', // Emerald-Blue
        'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)', // Pink-Violet
        'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)', // Rose
        'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)', // Violet-Indigo
        'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)', // Cyan-Blue
        'linear-gradient(135deg, #84cc16 0%, #10b981 100%)', // Lime-Emerald
        'linear-gradient(135deg, #64748b 0%, #475569 100%)', // Slate
    ];

    return (
        <div className={styles.wrapper}>
            {label && (
                <label className={styles.label}>
                    {label}
                </label>
            )}

            <div className={styles.presetsContainer}>
                {presets.map((color, i) => (
                    <div
                        key={i}
                        onClick={() => onChange(color)}
                        className={`${styles.colorOption} ${value === color ? styles.selected : ''}`}
                        style={{ background: color }}
                    >
                        {value === color && <Check size={20} color="white" strokeWidth={3} />}
                    </div>
                ))}
            </div>

            <div className={styles.footer}>
                <span>Selected Value:</span>
                <code className={styles.code}>
                    {value}
                </code>
            </div>
        </div>
    );
};

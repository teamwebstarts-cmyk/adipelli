import React, { useState } from 'react';
import styles from './ColorPicker.module.css';

interface ColorPickerProps {
    value: string;
    onChange: (color: string) => void;
    label?: string;
}

export const ColorPicker: React.FC<ColorPickerProps> = ({ value, onChange, label }) => {
    // Determine if the current value is a gradient or solid color
    const isGradient = value.includes('gradient');

    // For the color input, we need a hex value. If it's a gradient, fallback to a default or try to extract.
    // For simplicity, if it's a gradient, we'll show black in the picker but keep the text value.
    const [hexColor, setHexColor] = useState(isGradient ? '#000000' : value);

    const handleColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newColor = e.target.value;
        setHexColor(newColor);
        onChange(newColor);
    };

    const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onChange(e.target.value);
    };

    return (
        <div className={styles.wrapper}>
            {label && (
                <label className={styles.label}>
                    {label}
                </label>
            )}

            <div className={styles.container}>
                <div className={styles.previewGroup}>
                    <div
                        className={styles.colorPreview}
                        style={{ background: value }}
                    />
                    <div className={styles.inputWrapper}>
                        <input
                            type="color"
                            className={styles.nativePicker}
                            value={hexColor}
                            onChange={handleColorChange}
                        />
                        <span className={styles.pickLabel}>Pick Color</span>
                    </div>
                </div>

                <div className={styles.textInputWrapper}>
                    <input
                        type="text"
                        className={styles.textInput}
                        value={value}
                        onChange={handleTextChange}
                        placeholder="#RRGGBB or linear-gradient(...)"
                    />
                </div>
            </div>
        </div>
    );
};

import React, { useState, useMemo } from 'react';
import * as LucideIcons from 'lucide-react';
import { Search } from 'lucide-react';
import { Input } from './Input';
import { Modal } from './Modal';
import styles from './IconPicker.module.css';

interface IconPickerProps {
    value: string;
    onChange: (iconName: string) => void;
    label?: string;
}

export const IconPicker: React.FC<IconPickerProps> = ({ value, onChange, label }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');

    // Filter icons based on search
    const iconList = useMemo(() => {
        return Object.keys(LucideIcons)
            .filter(name => name !== 'createLucideIcon' && name !== 'default' && name[0] === name[0].toUpperCase())
            .filter(name => name.toLowerCase().includes(search.toLowerCase()))
            .slice(0, 100); // Limit to 100 for performance
    }, [search]);

    const SelectedIcon = (LucideIcons as any)[value] || LucideIcons.HelpCircle;

    return (
        <div className={styles.wrapper}>
            {label && (
                <label className={styles.label}>
                    {label}
                </label>
            )}

            <div
                onClick={() => setIsOpen(true)}
                className={styles.trigger}
            >
                <div className={styles.iconPreview}>
                    <SelectedIcon size={20} />
                </div>
                {value ? (
                    <span className={styles.valueText}>{value}</span>
                ) : (
                    <span className={styles.placeholderText}>Select an icon...</span>
                )}
                <LucideIcons.ChevronDown size={16} color="#9CA3AF" />
            </div>

            <Modal
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                title="Select Icon"
                size="md"
            >
                <div className={styles.searchContainer}>
                    <Input
                        placeholder="Search icons..."
                        icon={<Search size={18} />}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        autoFocus
                    />
                </div>

                <div className={styles.grid}>
                    {iconList.map(iconName => {
                        const Icon = (LucideIcons as any)[iconName];
                        if (!Icon) return null;

                        return (
                            <div
                                key={iconName}
                                onClick={() => {
                                    onChange(iconName);
                                    setIsOpen(false);
                                }}
                                title={iconName}
                                className={`${styles.iconItem} ${value === iconName ? styles.iconItemSelected : ''}`}
                            >
                                <Icon size={24} color={value === iconName ? '#4F46E5' : '#4B5563'} />
                            </div>
                        );
                    })}
                </div>
                {iconList.length === 0 && (
                    <div className={styles.noIcons}>
                        No icons found
                    </div>
                )}
            </Modal>
        </div>
    );
};

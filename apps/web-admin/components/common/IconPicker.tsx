import React, { useState, useEffect } from 'react';
import * as LucideIcons from 'lucide-react';
import { Search, Loader2 } from 'lucide-react';
import { Input } from './Input';
import { Modal } from './Modal';
import styles from './IconPicker.module.css';
import { categoryService } from '../../services/category';

interface IconPickerProps {
    value: string;
    onChange: (iconName: string) => void;
    label?: string;
}

export const IconPicker: React.FC<IconPickerProps> = ({ value, onChange, label }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [icons, setIcons] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [debouncedSearch, setDebouncedSearch] = useState('');

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
        }, 300); // 300ms for snappier feel
        return () => clearTimeout(timer);
    }, [search]);

    // Fetch icons from backend
    useEffect(() => {
        const fetchIcons = async () => {
            // Always fetch when search changes or opens to ensure fresh data

            console.log('[IconPicker] Fetching icons with query:', debouncedSearch);
            try {
                setLoading(true);
                // Don't clear icons here to prevent flicker
                const result = await categoryService.getIcons(debouncedSearch);
                console.log('[IconPicker] API Response:', result);
                setIcons(result.icons || []);
            } catch (error) {
                console.error("[IconPicker] Failed to fetch icons", error);
                // Keep old icons on error or clear? Better to keep or show feedback.
            } finally {
                setLoading(false);
            }
        };

        fetchIcons();
    }, [debouncedSearch, isOpen]);

    const SelectedIcon = (LucideIcons as any)[value] || LucideIcons.HelpCircle;

    const toPascalCase = (str: string) => {
        return str.replace(/(^\w|-\w)/g, (clear) => clear.replace('-', '').toUpperCase());
    };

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
                        placeholder="Search icons (e.g. user, shop, heart)..."
                        icon={loading ? <Loader2 size={18} className={styles.spinner} /> : <Search size={18} />}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        autoFocus
                    />
                </div>

                <div className={styles.grid}>
                    {icons.map(iconName => {
                        // Backend from lucide-static might return kebab-case (cup-soda)
                        // But LucideIcons exports PascalCase (CupSoda)
                        const pascalName = toPascalCase(iconName);
                        // Try both just in case
                        const Icon = (LucideIcons as any)[pascalName] || (LucideIcons as any)[iconName];

                        if (!Icon) return null;

                        return (
                            <div
                                key={iconName}
                                onClick={() => {
                                    onChange(pascalName); // Save PascalCase
                                    setIsOpen(false);
                                }}
                                title={pascalName}
                                className={`${styles.iconItem} ${value === pascalName ? styles.iconItemSelected : ''}`}
                            >
                                <Icon size={24} color={value === pascalName ? '#4F46E5' : '#4B5563'} strokeWidth={1.5} />
                                <span className={styles.iconNameSmall}>{pascalName}</span>
                            </div>
                        );
                    })}

                    {icons.length === 0 && !loading && (
                        <div className={styles.noIcons}>
                            No icons found matching "{search}"
                        </div>
                    )}
                </div>
            </Modal>
        </div>
    );
};

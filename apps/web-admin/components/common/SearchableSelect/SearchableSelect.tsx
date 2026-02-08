import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import styles from './SearchableSelect.module.css';

interface Option {
    value: string;
    label: string;
}

interface SearchableSelectProps {
    options: Option[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    label?: string;
    showAllOption?: boolean;
    error?: string;
    allOptionLabel?: string;
    required?: boolean;
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
    options,
    value,
    onChange,
    placeholder = "Select...",
    className,
    label,
    showAllOption = true,
    error,
    allOptionLabel,
    required
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const containerRef = useRef<HTMLDivElement>(null);

    const selectedOption = options.find(opt => opt.value === value);

    const filteredOptions = options.filter(opt =>
        opt.label.toLowerCase().includes(searchTerm.toLowerCase())
    );

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className={`${styles.container} ${className || ''}`} ref={containerRef}>
            {label && (
                <label className={styles.label}>
                    {label} {required && <span style={{ color: 'red', marginLeft: '2px' }}>*</span>}
                </label>
            )}

            <div
                className={`${styles.trigger} ${isOpen ? styles.open : ''}`}
                onClick={() => setIsOpen(!isOpen)}
            >
                <div className={styles.value}>
                    {selectedOption ? selectedOption.label : <span className={styles.placeholder}>{placeholder}</span>}
                </div>
                <div className={styles.icons}>
                    {value && (
                        <div
                            className={styles.clear}
                            onClick={(e) => {
                                e.stopPropagation();
                                onChange("");
                            }}
                        >
                            <X size={14} />
                        </div>
                    )}
                    <ChevronDown size={16} className={styles.chevron} />
                </div>
            </div>

            {isOpen && (
                <div className={styles.dropdown}>
                    <div className={styles.searchContainer}>
                        <Search size={14} className={styles.searchIcon} />
                        <input
                            type="text"
                            className={styles.searchInput}
                            placeholder="Search..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            autoFocus
                        />
                    </div>

                    <div className={styles.optionsList}>
                        {showAllOption && options.length > 0 && (
                            <div
                                className={`${styles.option} ${value === "" ? styles.selected : ''}`}
                                onClick={() => {
                                    onChange("ALL"); // Special handling for filters
                                    setIsOpen(false);
                                }}
                            >
                                {allOptionLabel || "All Categories"}
                            </div>
                        )}
                        {filteredOptions.length > 0 ? (
                            filteredOptions.map(option => (
                                <div
                                    key={option.value}
                                    className={`${styles.option} ${option.value === value ? styles.selected : ''}`}
                                    onClick={() => {
                                        onChange(option.value);
                                        setIsOpen(false);
                                        setSearchTerm("");
                                    }}
                                >
                                    {option.label}
                                </div>
                            ))
                        ) : (
                            <div className={styles.noOptions}>No results found</div>
                        )}
                    </div>
                </div>
            )}
            {error && <div className={styles.error}>{error}</div>}
        </div>
    );
};

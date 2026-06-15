import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Loader2, Search, X } from 'lucide-react';
import styles from './AsyncSearchableSelect.module.css';

export interface AsyncSelectOption {
    value: string;
    label: string;
}

export interface AsyncPage {
    items: AsyncSelectOption[];
    hasMore: boolean;
}

export interface AsyncSearchableSelectProps {
    /**
     * Called whenever the dropdown needs more results. The function should
     * return a stable page of items + a `hasMore` flag. The hook debounces
     * user input by ~250ms before invoking the fetcher.
     */
    fetcher: (query: string, skip: number) => Promise<AsyncPage>;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    label?: string;
    error?: string;
    required?: boolean;
    /** Initial page size requested. Defaults to 20. */
    pageSize?: number;
    /** Debounce for the search input (ms). Defaults to 250. */
    debounceMs?: number;
    /** Hint text shown under the field. */
    hint?: string;
}

/**
 * Async, debounced, infinite-scroll dropdown. Visually matches the
 * `SearchableSelect` (same chevron, same placeholder/error UI) so admin
 * pages stay consistent.
 *
 * The component owns its own list state. The first time the trigger is
 * opened, the fetcher is called with `skip=0` and the user's current
 * search term. Subsequent typing triggers a debounced refetch from the
 * top. Scrolling the options list to the bottom triggers a "load more"
 * with the next `skip`.
 */
export const AsyncSearchableSelect: React.FC<AsyncSearchableSelectProps> = ({
    fetcher,
    value,
    onChange,
    placeholder = 'Search…',
    className,
    label,
    error,
    required,
    pageSize = 20,
    debounceMs = 250,
    hint,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedTerm, setDebouncedTerm] = useState('');
    const [items, setItems] = useState<AsyncSelectOption[]>([]);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(false);
    const [highlight, setHighlight] = useState(0);

    const containerRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const fetcherRef = useRef(fetcher);
    fetcherRef.current = fetcher;
    const pageSizeRef = useRef(pageSize);
    pageSizeRef.current = pageSize;
    const requestSeqRef = useRef(0);

    // Debounce the search term. When the debounced value changes, refetch
    // from skip=0 (top of the list).
    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            setDebouncedTerm(searchTerm);
        }, debounceMs);
        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current);
        };
    }, [searchTerm, debounceMs]);

    // Whenever the user opens the dropdown or the debounced term changes,
    // refetch from the top. The requestSeqRef guard prevents an in-flight
    // older request from clobbering a newer one.
    useEffect(() => {
        if (!isOpen) return;
        const seq = ++requestSeqRef.current;
        setLoading(true);
        fetcherRef
            .current(debouncedTerm, 0)
            .then((page) => {
                if (seq !== requestSeqRef.current) return;
                setItems(Array.isArray(page?.items) ? page.items : []);
                setHasMore(Boolean(page?.hasMore));
                setHighlight(0);
            })
            .catch(() => {
                if (seq !== requestSeqRef.current) return;
                setItems([]);
                setHasMore(false);
            })
            .finally(() => {
                if (seq === requestSeqRef.current) setLoading(false);
            });
    }, [isOpen, debouncedTerm]);

    // Click outside closes the dropdown.
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectedOption = items.find((opt) => opt.value === value) ||
        // The selected option might not be in the current page; if so, the
        // trigger just shows the raw value as a fallback.
        (value ? { value, label: value } : undefined);

    const loadMore = () => {
        if (loading || !hasMore) return;
        const seq = ++requestSeqRef.current;
        setLoading(true);
        fetcherRef
            .current(debouncedTerm, items.length)
            .then((page) => {
                if (seq !== requestSeqRef.current) return;
                setItems((prev) => [...prev, ...((page?.items) || [])]);
                setHasMore(Boolean(page?.hasMore));
            })
            .catch(() => {
                /* leave list as-is */
            })
            .finally(() => {
                if (seq === requestSeqRef.current) setLoading(false);
            });
    };

    const onListScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const el = e.currentTarget;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 24) {
            loadMore();
        }
    };

    const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setHighlight((h) => Math.min(items.length - 1, h + 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlight((h) => Math.max(0, h - 1));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const opt = items[highlight];
            if (opt) {
                onChange(opt.value);
                setIsOpen(false);
                setSearchTerm('');
            }
        } else if (e.key === 'Escape') {
            setIsOpen(false);
        }
    };

    return (
        <div className={`${styles.container} ${className || ''}`} ref={containerRef}>
            {label && (
                <label className={styles.label}>
                    {label} {required && <span style={{ color: 'red', marginLeft: '2px' }}>*</span>}
                </label>
            )}

            <div
                className={`${styles.trigger} ${isOpen ? styles.open : ''}`}
                onClick={() => setIsOpen((v) => !v)}
            >
                <div className={styles.value}>
                    {selectedOption ? (
                        selectedOption.label
                    ) : (
                        <span className={styles.placeholder}>{placeholder}</span>
                    )}
                </div>
                <div className={styles.icons}>
                    {value ? (
                        <div
                            className={styles.clear}
                            onClick={(e) => {
                                e.stopPropagation();
                                onChange('');
                            }}
                        >
                            <X size={14} />
                        </div>
                    ) : null}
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
                            placeholder="Search…"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyDown={onKeyDown}
                            onClick={(e) => e.stopPropagation()}
                            autoFocus
                        />
                        {loading ? (
                            <Loader2 size={14} className={`${styles.searchIcon} ${styles.spin}`} />
                        ) : null}
                    </div>

                    <div
                        className={styles.optionsList}
                        ref={listRef}
                        onScroll={onListScroll}
                    >
                        {items.length === 0 && !loading ? (
                            <div className={styles.noOptions}>
                                {debouncedTerm ? 'No results found' : 'Start typing to search…'}
                            </div>
                        ) : null}
                        {items.map((option, idx) => (
                            <div
                                key={`${option.value}-${idx}`}
                                className={`${styles.option} ${
                                    option.value === value ? styles.selected : ''
                                } ${idx === highlight ? styles.highlighted : ''}`}
                                onClick={() => {
                                    onChange(option.value);
                                    setIsOpen(false);
                                    setSearchTerm('');
                                }}
                                onMouseEnter={() => setHighlight(idx)}
                            >
                                {option.label}
                            </div>
                        ))}
                        {hasMore && items.length > 0 ? (
                            <div className={styles.loadMoreHint}>
                                {loading ? 'Loading…' : 'Scroll for more'}
                            </div>
                        ) : null}
                    </div>
                </div>
            )}

            {error ? <div className={styles.error}>{error}</div> : null}
            {!error && hint ? <div className={styles.hint}>{hint}</div> : null}
        </div>
    );
};

export default AsyncSearchableSelect;

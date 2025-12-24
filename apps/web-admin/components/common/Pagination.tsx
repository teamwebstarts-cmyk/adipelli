import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';
import { Select } from './Select';
import styles from './Pagination.module.css';

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    totalItems?: number;
    pageSize?: number;
    onPageSizeChange?: (size: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
    currentPage,
    totalPages,
    onPageChange,
    totalItems,
    pageSize = 10,
    onPageSizeChange
}) => {
    const visiblePages = useMemo(() => {
        let pages: (number | string)[] = [];
        if (totalPages <= 5) {
            pages = Array.from({ length: totalPages }, (_, i) => i + 1);
        } else {
            // Always show first, last, and window around current
            // Simplified "5 then next" logic as requested: Window of 5 pages
            let start = Math.max(1, currentPage - 2);
            let end = Math.min(totalPages, start + 4);

            if (end - start < 4) {
                start = Math.max(1, end - 4);
            }

            for (let i = start; i <= end; i++) {
                pages.push(i);
            }

            // Add ellipsis if needed for larger sets, but user asked for "show 5 then next" simplicity.
            // If we are far from the end, maybe show ... lastPage?
            // "Show pages number not all but 5 then next button" -> keeping it simple range for now
            if (end < totalPages) {
                pages.push('...');
                pages.push(totalPages);
            }
        }
        return pages;
    }, [currentPage, totalPages]);

    return (
        <div className={styles.wrapper}>
            <div className={styles.leftSection}>
                {/* Simplified Text */}
                <div className={styles.infoText}>
                    Showing {totalItems} results
                </div>

                {onPageSizeChange && (
                    <div className={styles.pageSizeWrapper}>
                        <Select
                            value={String(pageSize)}
                            onChange={(e) => onPageSizeChange(Number(e.target.value))}
                            options={[
                                { value: "10", label: "10" },
                                { value: "20", label: "20" },
                                { value: "50", label: "50" },
                                { value: "100", label: "100" }
                            ]}
                            style={{ width: '80px', marginBottom: 0 }}
                            direction="up"
                        />
                    </div>
                )}
            </div>

            <div className={styles.navigation}>
                <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className={styles.navButton}
                >
                    <ChevronLeft size={16} />
                </Button>

                {visiblePages.map((page, index) => (
                    <React.Fragment key={index}>
                        {typeof page === 'number' ? (
                            <button
                                className={`${styles.pageNumber} ${currentPage === page ? styles.active : ''}`}
                                onClick={() => onPageChange(page)}
                            >
                                {page}
                            </button>
                        ) : (
                            <span className={styles.ellipsis}>...</span>
                        )}
                    </React.Fragment>
                ))}

                <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className={styles.navButton}
                >
                    <ChevronRight size={16} />
                </Button>
            </div>
        </div>
    );
};

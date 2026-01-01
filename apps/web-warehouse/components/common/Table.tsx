import React from 'react';
import styles from './Table.module.css';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';
import { Loader } from './Loader';

export interface Column<T> {
    header: React.ReactNode;
    accessorKey?: keyof T;
    cell?: (item: T) => React.ReactNode;
    width?: string | number;
    align?: 'left' | 'center' | 'right';
    sortable?: boolean;
}

interface TableProps<T> {
    data: T[];
    columns: Column<T>[];
    onRowClick?: (item: T) => void;
    isLoading?: boolean;
    sortColumn?: string;
    sortDirection?: 'asc' | 'desc';
    onSort?: (column: string) => void;
}

export const Table = <T extends { id?: string | number; _id?: string }>({
    data,
    columns,
    onRowClick,
    isLoading,
    sortColumn,
    sortDirection,
    onSort
}: TableProps<T>) => {

    if (isLoading) {
        return <div className={styles.loading}><Loader inline message="Loading data..." /></div>;
    }

    if (data.length === 0) {
        return <div className={styles.noData}>No data available</div>;
    }

    return (
        <div className={styles.container}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        {columns.map((col, i) => (
                            <th
                                key={i}
                                className={`${styles.th} ${col.sortable ? styles.sortable : ''}`}
                                style={{ textAlign: col.align || 'left', width: col.width }}
                                onClick={() => col.sortable && col.accessorKey && onSort?.(col.accessorKey as string)}
                            >
                                <div className={styles.headerContent} style={{ justifyContent: col.align === 'right' ? 'flex-end' : col.align === 'center' ? 'center' : 'flex-start' }}>
                                    {col.header}
                                    {col.sortable && (
                                        <span className={styles.sortIcon}>
                                            {sortColumn === col.accessorKey ? (
                                                sortDirection === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                                            ) : (
                                                <ChevronsUpDown size={14} style={{ opacity: 0.3 }} />
                                            )}
                                        </span>
                                    )}
                                </div>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {data.map((row, rowIndex) => (
                        <tr
                            key={row._id || row.id || rowIndex}
                            onClick={() => onRowClick && onRowClick(row)}
                            className={`${styles.row} ${onRowClick ? styles.rowClickable : ''}`}
                        >
                            {columns.map((col, colIndex) => (
                                <td
                                    key={colIndex}
                                    className={styles.td}
                                    style={{ textAlign: col.align || 'left' }}
                                >
                                    {col.cell ? col.cell(row) : (col.accessorKey ? String(row[col.accessorKey]) : '')}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

import React from 'react';
import styles from './Table.module.css';

export interface Column<T> {
    header: React.ReactNode;
    accessorKey?: keyof T;
    cell?: (item: T) => React.ReactNode;
    width?: string | number;
    align?: 'left' | 'center' | 'right';
}

interface TableProps<T> {
    data: T[];
    columns: Column<T>[];
    onRowClick?: (item: T) => void;
    isLoading?: boolean;
}

export const Table = <T extends { id?: string | number; _id?: string }>({
    data,
    columns,
    onRowClick,
    isLoading
}: TableProps<T>) => {

    if (isLoading) {
        return <div className={styles.loading}>Loading data...</div>;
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
                                className={styles.th}
                                style={{ textAlign: col.align || 'left', width: col.width }}
                            >
                                {col.header}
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

import React from 'react';
import styles from './Table.module.css';
import { Loader } from '../Loader/Loader';

export interface Column<T> {
    header: React.ReactNode;
    accessorKey?: keyof T;
    cell?: (item: T) => React.ReactNode;
    width?: string | number;
    align?: 'left' | 'center' | 'right';
}

function getDefaultRowId<T extends { id?: string | number; _id?: string }>(row: T): string {
    const id = row._id ?? row.id;
    return id != null ? String(id) : '';
}

interface TableProps<T> {
    data: T[];
    columns: Column<T>[];
    onRowClick?: (item: T) => void;
    isLoading?: boolean;
    /** Enable multi-select with checkboxes and row-click toggling */
    selectable?: boolean;
    /** Controlled set of selected row IDs (use with onSelectionChange) */
    selectedIds?: string[];
    /** Called when selection changes; pass array of selected IDs */
    onSelectionChange?: (ids: string[]) => void;
    /** Custom ID getter for rows (default: row._id ?? row.id) */
    getRowId?: (row: T) => string;
    /** If true, table takes full width of container. Default true. */
    fullWidth?: boolean;
}

export const Table = <T extends { id?: string | number; _id?: string }>({
    data,
    columns,
    onRowClick,
    isLoading,
    selectable = false,
    selectedIds = [],
    onSelectionChange,
    getRowId = getDefaultRowId,
    fullWidth = true
}: TableProps<T>) => {
    const selectedSet = React.useMemo(() => new Set(selectedIds), [selectedIds]);
    const selectAllRef = React.useRef<HTMLInputElement | null>(null);

    const toggleRow = (row: T) => {
        if (!onSelectionChange) return;
        const id = getRowId(row);
        if (!id) return;
        const next = new Set(selectedIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        onSelectionChange(Array.from(next));
    };

    const toggleAll = () => {
        if (!onSelectionChange) return;
        const currentIds = data.map(getRowId).filter(Boolean);
        const allSelected = currentIds.length > 0 && currentIds.every(id => selectedSet.has(id));
        if (allSelected) {
            const remaining = selectedIds.filter(id => !currentIds.includes(id));
            onSelectionChange(remaining);
        } else {
            const combined = new Set([...selectedIds, ...currentIds]);
            onSelectionChange(Array.from(combined));
        }
    };

    const handleRowClick = (row: T) => {
        if (selectable && onSelectionChange) {
            toggleRow(row);
            return;
        }
        onRowClick?.(row);
    };

    const handleRowDoubleClick = (row: T) => {
        if (selectable && onRowClick) {
            onRowClick(row);
        }
    };

    const currentPageIds = React.useMemo(() => data.map(getRowId).filter(Boolean), [data, getRowId]);
    const allCurrentSelected = currentPageIds.length > 0 && currentPageIds.every(id => selectedSet.has(id));
    const someSelected = currentPageIds.some(id => selectedSet.has(id));

    React.useEffect(() => {
        const el = selectAllRef.current;
        if (el) el.indeterminate = someSelected && !allCurrentSelected;
    }, [someSelected, allCurrentSelected]);

    if (isLoading) {
        return <Loader message="Loading data..." />;
    }

    if (data.length === 0) {
        return <div className={styles.noData}>No data available</div>;
    }

    return (
        <div className={styles.container}>
            <table className={styles.table} style={{ width: fullWidth ? '100%' : 'auto' }}>
                <thead>
                    <tr>
                        {selectable && (
                            <th className={styles.thCheckbox}>
                                <label className={styles.checkboxLabel}>
                                    <input
                                        type="checkbox"
                                        ref={selectAllRef}
                                        checked={allCurrentSelected}
                                        onChange={toggleAll}
                                        className={styles.checkbox}
                                        aria-label="Select all rows"
                                    />
                                </label>
                            </th>
                        )}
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
                    {data.map((row, rowIndex) => {
                        const rowId = getRowId(row) || `row-${rowIndex}`;
                        const isSelected = selectedSet.has(getRowId(row));
                        return (
                            <tr
                                key={rowId}
                                onClick={() => handleRowClick(row)}
                                onDoubleClick={() => handleRowDoubleClick(row)}
                                className={`${styles.row} ${onRowClick || (selectable && onSelectionChange) ? styles.rowClickable : ''} ${isSelected ? styles.rowSelected : ''}`}
                            >
                                {selectable && (
                                    <td
                                        className={styles.tdCheckbox}
                                        onClick={e => e.stopPropagation()}
                                    >
                                        <label className={styles.checkboxLabel}>
                                            <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={() => toggleRow(row)}
                                                className={styles.checkbox}
                                                aria-label={`Select row ${rowIndex + 1}`}
                                            />
                                        </label>
                                    </td>
                                )}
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
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

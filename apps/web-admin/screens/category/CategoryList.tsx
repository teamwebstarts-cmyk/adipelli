import React, { useState, useEffect, useMemo } from 'react';
import { Pagination } from '../../components/common/Pagination';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Loader } from '../../components/Loader/Loader';
import { Search, Edit2, Trash2 } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { categoryService } from '../../services/category';
import { type ICategory } from '@adipeli/shared-types/src/category';
import styles from './CategoryList.module.css';
import { useNavigate, useSearchParams } from 'react-router-dom';

const CategoryList: React.FC = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [categories, setCategories] = useState<ICategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [pageSize, setPageSize] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
    const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
    const [filterType, setFilterType] = useState<string>(searchParams.get('type') || 'ALL');
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    // Removed unused filterCategory state

    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = async () => {
        try {
            setLoading(true);
            const data = await categoryService.find();
            setCategories(data);
        } catch (error) {
            console.error("Failed to fetch categories", error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!showDeleteConfirm) return;
        try {
            await categoryService.remove(showDeleteConfirm);
            setCategories(prev => prev.filter(c => (c._id || (c as any).id) !== showDeleteConfirm));
            setShowDeleteConfirm(null);
        } catch (error) {
            console.error("Failed to delete category", error);
        }
    };

    const handleBulkDelete = async () => {
        if (selectedIds.length === 0) return;
        try {
            await Promise.all(selectedIds.map(id => categoryService.remove(id)));
            await fetchCategories();
            setSelectedIds([]);
            setShowBulkDeleteConfirm(false);
        } catch (error) {
            console.error("Failed to delete categories", error);
        }
    };

    const filtered = useMemo(() => {
        return categories.filter(c => {
            const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase());

            // Normalize type: create a safe string, lowercase it, and map singular/plural
            const rawType = (c.type || '').toLowerCase();
            const normalizedType = rawType === 'store' ? 'store' : 'product';
            // If type is missing, empty, or 'products', treat as 'product'

            if (filterType === 'ALL') return matchesSearch;
            return matchesSearch && normalizedType === filterType;
        });
    }, [categories, search, filterType]);

    const paginated = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filtered.slice(start, start + pageSize);
    }, [filtered, currentPage, pageSize]);

    const columns: Column<ICategory>[] = [
        {
            header: 'Preview',
            width: 80, // Keep this small fixed width for the icon box
            cell: (row) => {
                const Icon = (LucideIcons as any)[row.icon] || LucideIcons.HelpCircle;
                return (
                    <div className={styles.iconPreview} style={{ background: row.bgGradient || '#f1f5f9' }}>
                        <Icon size={20} />
                    </div>
                );
            }
        },
        {
            header: 'Type',
            accessorKey: 'type',
            cell: (row) => (
                <span style={{
                    padding: '4px 8px',
                    borderRadius: '4px',
                    fontSize: '12px',
                    fontWeight: 500,
                    background: row.type === 'store' ? '#fee2e2' : '#e0f2fe',
                    color: row.type === 'store' ? '#991b1b' : '#075985',
                    textTransform: 'capitalize'
                }}>
                    {row.type || 'product'}
                </span>
            )
        },
        {
            header: 'Name',
            accessorKey: 'name',
            cell: (row) => <span className={styles.categoryName}>{row.name.replace(/_/g, ' ')}</span>
        },
        {
            header: 'Icon Name',
            accessorKey: 'icon',
            cell: (row) => <span className={styles.iconName}>{row.icon}</span>
        },
        {
            header: 'Actions',
            cell: (row) => (
                <div style={{ display: 'flex', gap: '8px' }}>
                    <Button size="sm" variant="ghost" icon={<Edit2 size={16} />} onClick={(e) => {
                        e.stopPropagation();
                        const categoryId = row._id || (row as any).id;
                        navigate(`/category/edit/${categoryId}`);
                    }}>Edit</Button>
                    <Button variant="outline" size="sm" style={{ color: '#ef4444', borderColor: '#fee2e2' }} onClick={(e) => {
                        e.stopPropagation();
                        const categoryId = row._id || (row as any).id;
                        setShowDeleteConfirm(categoryId);
                    }}>
                        <Trash2 size={14} />
                    </Button>
                </div>
            )
        }
    ];

    if (loading) {
        return <Loader message="Loading categories..." />;
    }

    return (
        <div className={styles.page}>
            <SectionHeader
                title="Category Management"
                breadcrumb="Category List"
            />

            <Card noPadding>
                <div className={styles.filters}>
                    <div style={{ width: '200px' }}>
                        <Select
                            options={[
                                { value: 'ALL', label: 'All Types' },
                                { value: 'product', label: 'Products' },
                                { value: 'store', label: 'Stores' }
                            ]}
                            value={filterType}
                            onChange={(e) => setFilterType(e.target.value)}
                            style={{ marginBottom: 0 }}
                        />
                    </div>
                    <div className={styles.searchWrapper}>
                        <Input
                            placeholder="Search categories..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            style={{ marginBottom: 0 }}
                            icon={<Search size={16} />}
                        />
                    </div>
                </div>

                {selectedIds.length > 0 && (
                    <div className={styles.selectionBar}>
                        <span className={styles.selectionCount}>{selectedIds.length} selected</span>
                        <Button variant="ghost" size="sm" onClick={() => setSelectedIds([])}>Clear selection</Button>
                        <Button variant="outline" size="sm" style={{ color: '#dc2626', borderColor: '#fecaca' }} icon={<Trash2 size={14} />} onClick={() => setShowBulkDeleteConfirm(true)}>Delete selected</Button>
                    </div>
                )}
                <Table
                    data={paginated}
                    columns={columns}
                    isLoading={false}
                    selectable
                    selectedIds={selectedIds}
                    onSelectionChange={setSelectedIds}
                    getRowId={(row) => String(row._id ?? (row as any).id ?? '')}
                />

                <Pagination
                    currentPage={currentPage}
                    totalPages={Math.ceil(filtered.length / pageSize)}
                    totalItems={filtered.length}
                    pageSize={pageSize}
                    onPageSizeChange={setPageSize}
                    onPageChange={setCurrentPage}
                />
            </Card>

            <Modal
                isOpen={!!showDeleteConfirm}
                onClose={() => setShowDeleteConfirm(null)}
                title="Delete Category"
                size="sm"
            >
                <div>
                    <p style={{ fontSize: '14px', color: '#4b5563', marginBottom: '20px' }}>
                        Are you sure you want to delete this category? This action cannot be undone.
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        <Button variant="ghost" onClick={() => setShowDeleteConfirm(null)}>Cancel</Button>
                        <Button variant="primary" style={{ background: '#ef4444', borderColor: '#ef4444' }} onClick={handleDelete}>Delete</Button>
                    </div>
                </div>
            </Modal>

            <Modal
                isOpen={showBulkDeleteConfirm}
                onClose={() => setShowBulkDeleteConfirm(false)}
                title="Delete selected categories"
                size="sm"
            >
                <div>
                    <p style={{ fontSize: '14px', color: '#4b5563', marginBottom: '20px' }}>
                        Are you sure you want to delete {selectedIds.length} category(ies)? This action cannot be undone.
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        <Button variant="ghost" onClick={() => setShowBulkDeleteConfirm(false)}>Cancel</Button>
                        <Button variant="primary" style={{ background: '#ef4444', borderColor: '#ef4444' }} onClick={handleBulkDelete}>Delete all</Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default CategoryList;

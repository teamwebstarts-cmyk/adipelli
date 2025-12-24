import React, { useState, useEffect, useMemo } from 'react';
import { Pagination } from '../../components/common/Pagination';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Modal } from '../../components/common/Modal';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Loader } from '../../components/Loader/Loader';
import { Search, Edit2 } from 'lucide-react';
import { CategoryForm } from './CategoryForm';
import * as LucideIcons from 'lucide-react';
import { categoryService } from '../../services/category';
import { type ICategory } from '@adipeli/shared-types/src/category';
import styles from './CategoryList.module.css';

const CategoryList: React.FC = () => {
    const [categories, setCategories] = useState<ICategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<ICategory | null>(null);
    const [isEditMode, setIsEditMode] = useState(false);
    const [pageSize, setPageSize] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);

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

    const filtered = useMemo(() => {
        return categories.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));
    }, [categories, search]);

    const paginated = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filtered.slice(start, start + pageSize);
    }, [filtered, currentPage, pageSize]);


    const handleUpdate = async (values: Partial<ICategory>) => {
        if (!selectedCategory || !selectedCategory._id) return;
        try {
            await categoryService.update(selectedCategory._id, values);
            setCategories(prev => prev.map(c => c._id === selectedCategory._id ? { ...c, ...values } : c));
            setSelectedCategory(null);
            setIsEditMode(false);
        } catch (error) {
            console.error("Failed to update category", error);
        }
    };

    const columns: Column<ICategory>[] = [
        {
            header: 'Preview',
            width: 80,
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
            header: 'Name',
            accessorKey: 'name',
            cell: (row) => <span className={styles.categoryName}>{row.name}</span>
        },
        {
            header: 'Icon Name',
            accessorKey: 'icon',
            cell: (row) => <span className={styles.iconName}>{row.icon}</span>
        },
        {
            header: 'Actions',
            cell: (row) => (
                <Button size="sm" variant="ghost" icon={<Edit2 size={16} />} onClick={(e) => {
                    e.stopPropagation();
                    setSelectedCategory(row);
                    setIsEditMode(true);
                }}>Edit</Button>
            )
        }
    ];

    if (loading) {
        return <Loader message="Loading categories..." />;
    }

    return (
        <div className={styles.page}>
            <SectionHeader
                title="Category List"
                breadcrumb="Category Management / All Categories"
            />

            <Card noPadding>
                <div className={styles.filters}>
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

                <Table
                    data={paginated}
                    columns={columns}
                    isLoading={false}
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
                isOpen={!!selectedCategory}
                onClose={() => { setSelectedCategory(null); setIsEditMode(false); }}
                title={isEditMode ? "Edit Category" : "Category Details"}
                size="md"
            >
                {selectedCategory && (
                    isEditMode ? (
                        <CategoryForm
                            initialValues={selectedCategory as any}
                            onSubmit={handleUpdate}
                            isModal
                        />
                    ) : (
                        <div>
                        </div>
                    )
                )}
            </Modal>
        </div>
    );
};

export default CategoryList;

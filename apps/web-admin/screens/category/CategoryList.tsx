import React, { useState, useEffect, useMemo } from 'react';
import { Pagination } from '../../components/common/Pagination';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Loader } from '../../components/Loader/Loader';
import { Search, Edit2 } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { categoryService } from '../../services/category';
import { type ICategory } from '@adipeli/shared-types/src/category';
import styles from './CategoryList.module.css';
import { useNavigate } from 'react-router-dom';

const CategoryList: React.FC = () => {
    const navigate = useNavigate();
    const [categories, setCategories] = useState<ICategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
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
            header: 'Type',
            accessorKey: 'type',
            width: 100,
            cell: (row) => (
                <span style={{ 
                    padding: '4px 8px', 
                    borderRadius: '4px', 
                    fontSize: '12px', 
                    fontWeight: 500,
                    background: (row.type === 'store' || row.type === 'stores') ? '#fee2e2' : '#e0f2fe',
                    color: (row.type === 'store' || row.type === 'stores') ? '#991b1b' : '#075985',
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
            header: 'Type',
            width: 100,
            cell: (row) => <span className={styles.categoryName}>{(row as ICategory & { type?: 'store' | 'products' }).type === 'store' ? 'Store' : 'Products'}</span>
        },
        {
            header: 'Icon Name',
            accessorKey: 'icon',
            width: 150,
            cell: (row) => <span className={styles.iconName}>{row.icon}</span>
        },
        {
            header: 'Actions',
            width: 100,
            cell: (row) => (
                <Button size="sm" variant="ghost" icon={<Edit2 size={16} />} onClick={(e) => {
                    e.stopPropagation();
                    const categoryId = row._id || (row as any).id;
                    navigate(`/category/edit/${categoryId}`);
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
                title="Category Management"
                breadcrumb="Category List"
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
        </div>
    );
};

export default CategoryList;

import React, { useMemo, useState, useEffect } from 'react';
import { Pagination } from '../../components/common/Pagination';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { SearchableSelect } from '../../components/common/SearchableSelect/SearchableSelect';
import { Loader } from '../../components/Loader/Loader';
import { Edit2, Search, Package } from 'lucide-react';
import { productService } from '../../services/product';
import { categoryService } from '../../services/category';
import { type IProduct } from '@adipeli/shared-types/src/product';
import styles from './ProductList.module.css';
import { useNavigate } from 'react-router-dom';

const ProductList: React.FC = () => {
    const navigate = useNavigate();
    const [products, setProducts] = useState<IProduct[]>([]);
    const [categories, setCategories] = useState<{ value: string, label: string }[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState<string>('ALL');
    const [pageSize, setPageSize] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                const [productsData, categoriesData] = await Promise.all([
                    productService.find(),
                    categoryService.find()
                ]);
                setProducts(productsData);

                // Merge categories from products and system
                const productCats = new Set(productsData.map(p => p.category).filter(Boolean));
                const systemCats = new Set(categoriesData.map((c: any) => c.name).filter(Boolean));
                const combined = Array.from(new Set([...productCats, ...systemCats])).sort();

                setCategories(combined.map(c => ({ value: c, label: c })));

            } catch (error) {
                console.error("Failed to fetch data", error);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, []);

    const filteredProducts = useMemo(() => {
        return products.filter(p => {
            const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesCategory = filterCategory === 'ALL' || p.category === filterCategory;
            return matchesSearch && matchesCategory;
        });
    }, [products, searchTerm, filterCategory]);

    const paginated = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredProducts.slice(start, start + pageSize);
    }, [filteredProducts, currentPage, pageSize]);

    // ... columns ...

    const columns: Column<IProduct>[] = [
        {
            header: 'Product',
            cell: (row) => (
                <div className={styles.productCell}>
                    {row.images?.[0] ? (
                        <img src={row.images[0]} alt="" className={styles.productImage} loading="lazy" />
                    ) : (
                        <div className={styles.productImage} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', color: '#94a3b8' }}>
                            <Package size={20} />
                        </div>
                    )}
                    <div>
                        <div className={styles.productName} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '160px' }}>{row.name}</div>
                        <div className={styles.productId}>ID: {row._id}</div>
                    </div>
                </div>
            ),
            // width: '40%' - Removed to match StoreList behavior
        },
        { header: 'Category', accessorKey: 'category' },
        {
            header: 'Actions',
            cell: (row) => (
                <div className={styles.actionCell}>
                    <Button size="sm" variant="ghost" icon={<Edit2 size={16} />} onClick={(e) => {
                        e.stopPropagation();
                        // Use _id || id fallback just like CategoryList
                        const pid = row._id || (row as any).id;
                        navigate(`/product/edit/${pid}`);
                    }} />
                </div>
            )
        }
    ];

    if (loading) {
        return <Loader message="Loading products..." />;
    }

    return (
        <div className={styles.page}>
            <SectionHeader
                title="Product Management"
                breadcrumb="Product List"
            />

            <Card noPadding>
                <div className={styles.filters}>

                    <div className={styles.filterSelect}>
                        {/* ... existing SearchableSelect ... */}
                        <SearchableSelect
                            options={categories}
                            value={filterCategory === 'ALL' ? '' : filterCategory}
                            onChange={(val) => setFilterCategory(val || 'ALL')}
                            placeholder="All Categories"
                        />
                    </div>
                    <div className={styles.filterSearch}>
                        {/* ... existing Input ... */}
                        <Input
                            placeholder="Search products..."
                            icon={<Search size={16} />}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{ marginBottom: 0 }}
                        />
                    </div>
                </div>

                <Table
                    data={paginated}
                    columns={columns}
                    isLoading={false}
                />
                {/* ... pagination ... */}
                <Pagination
                    currentPage={currentPage}
                    totalPages={Math.ceil(filteredProducts.length / pageSize)}
                    totalItems={filteredProducts.length}
                    pageSize={pageSize}
                    onPageSizeChange={setPageSize}
                    onPageChange={setCurrentPage}
                />
            </Card>



        </div>
    );
};

export default ProductList;

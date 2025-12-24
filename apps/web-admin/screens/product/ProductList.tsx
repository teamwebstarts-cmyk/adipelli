import React, { useMemo, useState, useEffect } from 'react';
import { Pagination } from '../../components/common/Pagination';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Modal } from '../../components/common/Modal';
import { Loader } from '../../components/Loader/Loader';
import { Edit2, Search } from 'lucide-react';
import { productService } from '../../services/product';
import { type IProduct } from '@adipeli/shared-types/src/product';
import styles from './ProductList.module.css';

const ProductList: React.FC = () => {
    const [products, setProducts] = useState<IProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState('All');
    const [selectedProduct, setSelectedProduct] = useState<IProduct | null>(null);
    const [pageSize, setPageSize] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const data = await productService.find();
            setProducts(data);
        } catch (error) {
            console.error("Failed to fetch products", error);
        } finally {
            setLoading(false);
        }
    };

    const filteredProducts = useMemo(() => {
        return products.filter(p => {
            const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesCategory = filterCategory === 'All' || p.category === filterCategory;
            return matchesSearch && matchesCategory;
        });
    }, [products, searchTerm, filterCategory]);

    const paginated = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredProducts.slice(start, start + pageSize);
    }, [filteredProducts, currentPage, pageSize]);

    // Extract unique categories from products
    const categories = useMemo(() => ['All', ...Array.from(new Set(products.map(p => p.category)))], [products]);

    const columns: Column<IProduct>[] = [
        {
            header: 'Product',
            cell: (row) => (
                <div className={styles.productCell}>
                    <img src={row.images?.[0] || 'https://via.placeholder.com/40'} alt="" className={styles.productImage} />
                    <div>
                        <div className={styles.productName}>{row.name}</div>
                        <div className={styles.productId}>ID: {row._id}</div>
                    </div>
                </div>
            ),
            width: '40%'
        },
        { header: 'Category', accessorKey: 'category' },
        {
            header: 'Actions',
            cell: (row) => (
                <div className={styles.actionCell}>
                    <Button size="sm" variant="ghost" icon={<Edit2 size={16} />} onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProduct(row);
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
                title="Product List"
                breadcrumb="Product Management / List"
            />

            <Card noPadding>
                <div className={styles.filters}>
                    <div className={styles.filterSelect}>
                        <Select
                            options={categories.map(c => ({ value: c, label: c }))}
                            value={filterCategory}
                            onChange={(e) => setFilterCategory(e.target.value)}
                            style={{ marginBottom: 0 }}
                        />
                    </div>
                    <div className={styles.filterSearch}>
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
                    isLoading={false} // Table has its own loader but we are doing page level
                />
                <Pagination
                    currentPage={currentPage}
                    totalPages={Math.ceil(filteredProducts.length / pageSize)}
                    totalItems={filteredProducts.length}
                    pageSize={pageSize}
                    onPageSizeChange={setPageSize}
                    onPageChange={setCurrentPage}
                />
            </Card>

            <Modal
                isOpen={!!selectedProduct}
                onClose={() => setSelectedProduct(null)}
                title="Edit Product"
                size="lg"
            >
                {selectedProduct && (
                    <div className={styles.modalContent}>
                        {/* Mock Fields for Edit - In real app, connect to update service */}
                        <div className={styles.formGrid}>
                            <Input label="Product Name" value={selectedProduct.name} onChange={() => { }} fullWidth />
                            <Input label="Category" value={selectedProduct.category} onChange={() => { }} fullWidth />
                            <div>
                                <label className={styles.label}>Description</label>
                                <textarea
                                    className={styles.textarea}
                                    value={selectedProduct.description}
                                    onChange={() => { }}
                                />
                            </div>
                            <div className={styles.modalActions}>
                                <Button variant="secondary" onClick={() => setSelectedProduct(null)}>Cancel</Button>
                                <Button variant="primary" onClick={() => { alert('Saved!'); setSelectedProduct(null); }}>Save Changes</Button>
                            </div>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default ProductList;

import React, { useMemo, useState, useEffect } from 'react';
import { Pagination } from '../../components/common/Pagination';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import { Loader } from '../../components/Loader/Loader';
import { CheckCircle, XCircle, Search, Check, X } from 'lucide-react';
import { productService } from '../../services/product';
import { type IProduct } from '@adipeli/shared-types/src/product';
import styles from './ProductApprovals.module.css';

const ProductApprovals: React.FC = () => {
    const [products, setProducts] = useState<IProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedProduct, setSelectedProduct] = useState<IProduct | null>(null);
    const [pageSize, setPageSize] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        fetchPendingProducts();
    }, []);

    const fetchPendingProducts = async () => {
        try {
            setLoading(true);
            const data = await productService.find({ status: 'PENDING' });
            setProducts(data);
        } catch (error) {
            console.error("Failed to fetch pending products", error);
        } finally {
            setLoading(false);
        }
    };

    const filteredProducts = useMemo(() => {
        return products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [products, searchTerm]);

    const paginated = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredProducts.slice(start, start + pageSize);
    }, [filteredProducts, currentPage, pageSize]);

    const handleApprove = async (id: string) => {
        try {
            await productService.bulkUpdateStatus([id], 'active');
            setProducts(prev => prev.filter(p => p._id !== id));
            setSelectedProduct(null);
        } catch (error) {
            console.error("Failed to approve product", error);
            alert("Failed to approve product");
        }
    };

    const handleReject = async (id: string) => {
        try {
            await productService.bulkUpdateStatus([id], 'inactive'); // Or deleted/rejected
            setProducts(prev => prev.filter(p => p._id !== id));
            setSelectedProduct(null);
        } catch (error) {
            console.error("Failed to reject product", error);
            alert("Failed to reject product");
        }
    };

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
                    <Button size="sm" variant="primary" onClick={(e) => { e.stopPropagation(); handleApprove(row._id); }} icon={<Check size={14} />}>Approve</Button>
                    <Button size="sm" variant="danger" onClick={(e) => { e.stopPropagation(); handleReject(row._id); }} icon={<X size={14} />}>Reject</Button>
                </div>
            )
        }
    ];

    if (loading) {
        return <Loader message="Loading approvals..." />;
    }

    return (
        <div className={styles.page}>
            <SectionHeader
                title="Product Approvals"
                breadcrumb="Product Management / Approvals"
            />

            <Card noPadding>
                <div className={styles.filters}>
                    <div className={styles.filterSearch}>
                        <Input
                            placeholder="Search pending products..."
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
                    onRowClick={(product) => setSelectedProduct(product)}
                    isLoading={false}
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
                title="Review Product"
                size="md"
            >
                {selectedProduct && (
                    <div className={styles.modalContainer}>
                        <div className={styles.modalHeader}>
                            <img src={selectedProduct.images?.[0] || 'https://via.placeholder.com/150'} alt="" className={styles.modalImage} />
                            <div>
                                <h3 className={styles.modalTitle}>{selectedProduct.name}</h3>
                                <Badge variant="warning">Pending Approval</Badge>
                                <div className={styles.modalDetail}>Category: {selectedProduct.category}</div>
                                <div className={styles.modalDetail}>Price: ${selectedProduct.price}</div>
                            </div>
                        </div>

                        <div>
                            <div className={styles.modalSectionLabel}>Description</div>
                            <p className={styles.modalDescription}>{selectedProduct.description}</p>
                        </div>

                        <div className={styles.modalActions}>
                            <Button variant="danger" icon={<XCircle size={16} />} onClick={() => handleReject(selectedProduct._id)}>Reject</Button>
                            <Button variant="primary" icon={<CheckCircle size={16} />} onClick={() => handleApprove(selectedProduct._id)}>Approve</Button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default ProductApprovals;

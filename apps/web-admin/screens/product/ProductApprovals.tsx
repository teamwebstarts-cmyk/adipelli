import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Pagination } from '../../components/common/Pagination';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import { Loader } from '../../components/Loader/Loader';
import { CheckCircle, XCircle, Search, Check, X, Package } from 'lucide-react';
import { productService } from '../../services/product';
import { type IProduct } from '@adipeli/shared-types/src/product';
import styles from './ProductApprovals.module.css';
import toast from 'react-hot-toast';

const ProductApprovals: React.FC = () => {
    const [products, setProducts] = useState<IProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [selectedProduct, setSelectedProduct] = useState<IProduct | null>(null);
    const [pageSize, setPageSize] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
            setCurrentPage(1);
        }, 300);
        return () => { if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current); };
    }, [searchTerm]);

    useEffect(() => {
        const fetchPendingProducts = async () => {
            try {
                setLoading(true);
                const data = await productService.findPending(
                    debouncedSearchTerm.trim() ? { search: debouncedSearchTerm.trim() } : undefined
                );
                setProducts(data);
            } catch (error) {
                console.error("Failed to fetch pending products", error);
                toast.error("Failed to fetch pending products");
                setProducts([]);
            } finally {
                setLoading(false);
            }
        };
        fetchPendingProducts();
    }, [debouncedSearchTerm]);

    const filteredProducts = products;
    const paginated = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredProducts.slice(start, start + pageSize);
    }, [filteredProducts, currentPage, pageSize]);

    const handleApprove = async (id: string) => {
        try {
            // Verify product - this sets isVerified to true and tag to "new"
            await productService.verify(id);
            setProducts(prev => prev.filter(p => p._id !== id));
            if (selectedProduct?._id === id) {
                setSelectedProduct(null);
            }
            toast.success("Product Approved Successfully");
        } catch (error) {
            console.error("Failed to approve product", error);
            toast.error("Failed to approve product");
        }
    };

    const handleReject = async (id: string) => {
        try {
            // For rejection, we can delete the product or mark it as inactive
            // Using remove to delete rejected products
            await productService.remove(id);
            setProducts(prev => prev.filter(p => p._id !== id));
            if (selectedProduct?._id === id) {
                setSelectedProduct(null);
            }
            toast.success("Product Rejected Successfully");
        } catch (error) {
            console.error("Failed to reject product", error);
            toast.error("Failed to reject product");
        }
    };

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
                <div style={{ display: 'flex', gap: '8px' }} onClick={(e) => e.stopPropagation()}>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleApprove(row._id)}
                        icon={<Check size={14} />}
                    >
                        Approve
                    </Button>
                    <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleReject(row._id)}
                        icon={<X size={14} />}
                    >
                        Reject
                    </Button>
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
                title="Product Management"
                breadcrumb="Product Approvals"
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
                    onRowClick={(product) => { setSelectedProduct(product); setActiveImageIndex(0); }}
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
                            <div className={styles.imageGallery}>
                                {selectedProduct.images && selectedProduct.images.length > 0 ? (
                                    <>
                                        <div className={styles.mainImageContainer}>
                                            <img 
                                                src={selectedProduct.images[activeImageIndex]} 
                                                alt={selectedProduct.name} 
                                                className={styles.modalImage} 
                                            />
                                        </div>
                                        {selectedProduct.images.length > 1 && (
                                            <div className={styles.thumbnailContainer} style={{ display: 'flex', gap: '8px', marginTop: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
                                                {selectedProduct.images.map((img, index) => (
                                                    <img 
                                                        key={index}
                                                        src={img}
                                                        alt=""
                                                        onClick={() => setActiveImageIndex(index)}
                                                        style={{ 
                                                            width: '60px', 
                                                            height: '60px', 
                                                            objectFit: 'cover', 
                                                            borderRadius: '4px', 
                                                            cursor: 'pointer',
                                                            border: activeImageIndex === index ? '2px solid var(--primary-accent)' : '1px solid #e5e7eb',
                                                            opacity: activeImageIndex === index ? 1 : 0.7
                                                        }}
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <div className={styles.modalImage} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', color: '#94a3b8', minWidth: '100px', height: '100px' }}>
                                        <Package size={48} />
                                    </div>
                                )}
                            </div>
                            <div>
                                <h3 className={styles.modalTitle}>{selectedProduct.name}</h3>
                                <Badge variant="warning">Pending Approval</Badge>
                                <div className={styles.modalDetail}>Category: {selectedProduct.category.replace(/_/g, ' ')}</div>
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

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Pagination } from '../../components/common/Pagination';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Modal } from '../../components/common/Modal';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { SearchableSelect } from '../../components/common/SearchableSelect/SearchableSelect';
import { Loader } from '../../components/Loader/Loader';
import { Edit2, Search, Package, Trash2, Flag } from 'lucide-react';
import toast from 'react-hot-toast';
import { Toggle } from '../../components/common/Toggle';
import { productService } from '../../services/product';
import { categoryService } from '../../services/category';
import { type IProduct } from '@adipeli/shared-types/src/product';
import styles from './ProductList.module.css';
import { useNavigate } from 'react-router-dom';
import { ReportIssueModal } from '../../components/common/ReportIssueModal';

const ProductList: React.FC = () => {
    const navigate = useNavigate();
    const [products, setProducts] = useState<IProduct[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [categories, setCategories] = useState<{ value: string, label: string }[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState<string>('ALL');
    const [filterTag, setFilterTag] = useState<string>('ALL');
    const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
    const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
    const [reportIssueProduct, setReportIssueProduct] = useState<{ id: string; name: string } | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [pageSize, setPageSize] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);
    const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Load categories once on mount
    useEffect(() => {
        categoryService.find().then((categoriesData: any[]) => {
            const systemCats = new Set(categoriesData
                .filter((c: any) => (c.type || '').toLowerCase() !== 'store')
                .map((c: any) => c.name)
                .filter(Boolean));
            setCategories([{ value: 'ALL', label: 'All Categories' }, ...Array.from(systemCats).sort().map(c => ({ value: c, label: c }))]);
        }).catch(() => setCategories([{ value: 'ALL', label: 'All Categories' }]));
    }, []);

    // Debounce search term for server-side search
    useEffect(() => {
        if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
            setCurrentPage(1);
        }, 300);
        return () => { if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current); };
    }, [searchTerm]);

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const filterParams: any = {};
            if (debouncedSearchTerm.trim()) filterParams.search = debouncedSearchTerm.trim();
            if (filterCategory !== 'ALL') filterParams.category = filterCategory;
            if (filterTag !== 'ALL') filterParams.tag = filterTag;
            const skip = (currentPage - 1) * pageSize;
            const [productsData, countRes] = await Promise.all([
                productService.find({ ...filterParams, limit: pageSize, skip }),
                productService.count(filterParams)
            ]);
            setProducts(productsData);
            setTotalCount(countRes?.count ?? 0);
            if (productsData.length > 0) {
                setCategories(prev => {
                    const next = new Map(prev.map(c => [c.value, c]));
                    productsData.forEach(p => { if (p.category && !next.has(p.category)) next.set(p.category, { value: p.category, label: p.category }); });
                    return Array.from(next.values()).sort((a, b) => (a.value === 'ALL' ? -1 : b.value === 'ALL' ? 1 : a.label.localeCompare(b.label)));
                });
            }
        } catch (error) {
            console.error("Failed to fetch data", error);
            toast.error("Failed to fetch products");
            setProducts([]);
            setTotalCount(0);
        } finally {
            setLoading(false);
        }
    }, [debouncedSearchTerm, filterCategory, filterTag, currentPage, pageSize]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleDelete = async () => {
        if (!showDeleteConfirm) return;
        try {
            await productService.remove(showDeleteConfirm);
            await fetchData();
            setShowDeleteConfirm(null);
            toast.success("Product deleted successfully");
        } catch (err) {
            console.error("Delete failed", err);
            toast.error("Failed to delete product");
        }
    };

    const handleBulkDelete = async () => {
        if (selectedIds.length === 0) return;
        try {
            await Promise.all(selectedIds.map(id => productService.remove(id)));
            await fetchData();
            setSelectedIds([]);
            setShowBulkDeleteConfirm(false);
            toast.success(`${selectedIds.length} product(s) deleted successfully`);
        } catch (err) {
            console.error("Bulk delete failed", err);
            toast.error("Failed to delete some products");
        }
    };

    // Server-side filtering: products and totalCount come from API
    const paginated = products;

    // ... columns ...

    const handleToggleNew = async (id: string, currentTag: string) => {
        try {
            const newTag = currentTag === 'new' ? 'old' : 'new';
            // Optimistic update
            setProducts(prev => prev.map(p =>
                (p._id === id || (p as any).id === id) ? { ...p, tag: newTag } : p
            ));

            await productService.update(id, { tag: newTag });
        } catch (error) {
            console.error("Failed to update product tag", error);
            // Revert on failure
            setProducts(prev => prev.map(p =>
                (p._id === id || (p as any).id === id) ? { ...p, tag: currentTag as 'new' | 'old' } : p
            ));
        }
    };

    const columns: Column<IProduct>[] = [
        {
            header: 'Product',
            cell: (row) => (
                <div className={styles.productCell}>
                    <div style={{ position: 'relative' }}>
                        {row.images?.[0] ? (
                            <img src={row.images[0]} alt="" className={styles.productImage} loading="lazy" />
                        ) : (
                            <div className={styles.productImage} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', color: '#94a3b8' }}>
                                <Package size={20} />
                            </div>
                        )}
                        {row.images && row.images.length > 1 && (
                            <div style={{
                                position: 'absolute',
                                bottom: '0',
                                right: '0',
                                background: 'rgba(0,0,0,0.6)',
                                color: 'white',
                                fontSize: '10px',
                                padding: '1px 4px',
                                borderRadius: '4px 0 4px 0',
                                fontWeight: 500
                            }}>
                                +{row.images.length - 1}
                            </div>
                        )}
                    </div>
                    <div>
                        <div className={styles.productName} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '160px' }}>{row.name}</div>
                        <div className={styles.productId}>ID: {row._id}</div>
                    </div>
                </div>
            ),
            // width: '40%' - Removed to match StoreList behavior
        },
        {
            header: 'Category',
            accessorKey: 'category',
            cell: (row) => <span>{(row.category || '').replace(/_/g, ' ')}</span>
        },
        {
            header: 'SKU / UPC',
            cell: (row) => (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '12px' }}>
                    {row.sku && <div><span style={{ color: '#64748b' }}>SKU:</span> {row.sku}</div>}
                    {(row as any).upc && <div><span style={{ color: '#64748b' }}>UPC:</span> {(row as any).upc}</div>}
                    {!row.sku && !(row as any).upc && <span style={{ color: '#94a3b8' }}>-</span>}
                </div>
            )
        },
        {
            header: 'New Tag',
            cell: (row) => (
                <div onClick={(e) => e.stopPropagation()}>
                    <Toggle
                        checked={row.tag === 'new'}
                        onChange={() => handleToggleNew(row._id || (row as any).id, row.tag || 'old')}
                    />
                </div>
            )
        },
        {
            header: 'Actions',
            cell: (row) => {
                const pid = row._id || (row as any).id;
                const pname = row.name || 'Product';
                return (
                    <div className={styles.actionCell} style={{ display: 'flex', gap: '8px' }}>
                        <Button
                            size="sm"
                            variant="ghost"
                            icon={<Flag size={16} />}
                            onClick={(e) => {
                                e.stopPropagation();
                                setReportIssueProduct({ id: pid, name: pname });
                            }}
                            title="View / manage issues"
                        />
                        <Button size="sm" variant="ghost" icon={<Edit2 size={16} />} onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/product/edit/${pid}`);
                        }} />
                        <Button variant="outline" size="sm" style={{ color: '#ef4444', borderColor: '#fee2e2' }} onClick={(e) => {
                            e.stopPropagation();
                            setShowDeleteConfirm(pid);
                        }}>
                            <Trash2 size={14} />
                        </Button>
                    </div>
                );
            }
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
                            onChange={(val) => { setFilterCategory(val || 'ALL'); setCurrentPage(1); }}
                            placeholder="All Categories"
                        />
                    </div>
                    <div style={{ width: '150px' }}>
                        <Select
                            options={[
                                { value: 'ALL', label: 'All Tags' },
                                { value: 'new', label: 'New Tag Only' }
                            ]}
                            value={filterTag}
                            onChange={(e) => { setFilterTag(e.target.value); setCurrentPage(1); }}
                            style={{ marginBottom: 0 }}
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
                {/* ... pagination ... */}
                <Pagination
                    currentPage={currentPage}
                    totalPages={Math.ceil(totalCount / pageSize) || 1}
                    totalItems={totalCount}
                    pageSize={pageSize}
                    onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
                    onPageChange={setCurrentPage}
                />
            </Card>



            <Modal
                isOpen={!!showDeleteConfirm}
                onClose={() => setShowDeleteConfirm(null)}
                title="Delete Product"
                size="sm"
            >
                <div style={{ padding: '0 0 10px 0' }}>
                    <p style={{ fontSize: '14px', color: '#4b5563', marginBottom: '20px' }}>Are you sure you want to delete this product? This action cannot be undone.</p>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        <Button variant="ghost" onClick={() => setShowDeleteConfirm(null)}>Cancel</Button>
                        <Button variant="primary" style={{ background: '#ef4444', borderColor: '#ef4444' }} onClick={handleDelete}>Delete</Button>
                    </div>
                </div>
            </Modal>

            <Modal
                isOpen={showBulkDeleteConfirm}
                onClose={() => setShowBulkDeleteConfirm(false)}
                title="Delete selected products"
                size="sm"
            >
                <div style={{ padding: '0 0 10px 0' }}>
                    <p style={{ fontSize: '14px', color: '#4b5563', marginBottom: '20px' }}>Are you sure you want to delete {selectedIds.length} product(s)? This action cannot be undone.</p>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        <Button variant="ghost" onClick={() => setShowBulkDeleteConfirm(false)}>Cancel</Button>
                        <Button variant="primary" style={{ background: '#ef4444', borderColor: '#ef4444' }} onClick={handleBulkDelete}>Delete all</Button>
                    </div>
                </div>
            </Modal>

            <ReportIssueModal
                visible={!!reportIssueProduct}
                onClose={() => setReportIssueProduct(null)}
                entityType="product"
                entityId={reportIssueProduct?.id || ''}
                entityTitle={reportIssueProduct?.name}
                adminMode
            />
        </div>
    );
};

export default ProductList;

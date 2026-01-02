import React, { useEffect, useState, useMemo } from "react";
import { Pagination } from '../../components/common/Pagination';

import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Modal } from '../../components/common/Modal';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Loader } from '../../components/Loader/Loader';
import { CheckCircle, AlertCircle, Search, Check, X as XIcon } from 'lucide-react';
import { storeService } from '../../services/store';
import { type IStore } from '@adipeli/shared-types/src/store';
import { SearchableSelect } from '../../components/common/SearchableSelect/SearchableSelect';
import { categoryService } from '../../services/category';
import { type ICategory } from '@adipeli/shared-types/src/category';
import styles from './StoreApprovals.module.css';
import toast from 'react-hot-toast';

const StoreApprovals: React.FC = () => {
    const [stores, setStores] = useState<IStore[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("All");
    const [selectedStore, setSelectedStore] = useState<IStore | null>(null);
    const [pageSize, setPageSize] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);

    const [categories, setCategories] = useState<ICategory[]>([]);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [storesData, categoriesData] = await Promise.all([
                storeService.find({ verified: false }),
                categoryService.find()
            ]);

            if (storesData.length === 0) {
                setStores(DUMMY_STORES);
            } else {
                setStores(storesData);
            }
            setCategories(categoriesData);
        } catch (error) {
            console.error("Failed to fetch data", error);
            toast.error("Failed to fetch approvals data");
        } finally {
            setLoading(false);
        }
    };

    const DUMMY_STORES: IStore[] = [
        {
            _id: 'dummy_1',
            name: 'Fresh Mart (Demo)',
            category: 'Grocery',
            status: 'PENDING' as any,
            ownerId: { name: 'John Doe', email: 'john@example.com', phone: '123-456-7890' } as any,
            location: { address: '123 Green St, Springfield' },
            description: 'A dedicated store for fresh organic vegetables and fruits.',
            createdAt: new Date(),
            verified: false,
            rating: { avg: 4.5, count: 10 }
        },
        {
            _id: 'dummy_2',
            name: 'Tech World (Demo)',
            category: 'Electronics',
            status: 'PENDING' as any,
            ownerId: { name: 'Alice Smith', email: 'alice@example.com', phone: '987-654-3210' } as any,
            location: { address: '456 Tech Park, Silicon Valley' },
            description: 'Your one-stop shop for latest gadgets and accessories.',
            createdAt: new Date(Date.now() - 86400000),
            verified: false,
            rating: { avg: 4.8, count: 25 }
        },
        {
            _id: 'dummy_3',
            name: 'Urban Threads (Demo)',
            category: 'Fashion',
            status: 'PENDING' as any,
            ownerId: { name: 'Emma Wilson', email: 'emma@example.com', phone: '555-019-2834' } as any,
            location: { address: '789 Fashion Ave, New York' },
            description: 'Trendy clothing and accessories for the modern urbanite.',
            createdAt: new Date(Date.now() - 172800000),
            verified: false,
            rating: { avg: 4.2, count: 15 }
        }
    ];



    // Calculate options dynamically
    const categoryOptions = useMemo(() => {
        const storeCats = new Set(stores.map(s => s.category).filter((c): c is string => !!c));
        const systemCats = new Set(categories.map(c => c.name || '').filter((c): c is string => !!c));
        const combined = Array.from(new Set([...storeCats, ...systemCats])).sort();
        return combined.map(c => ({ value: c, label: c }));
    }, [stores, categories]);

    const filtered = useMemo(() => {
        return stores.filter(s => {
            const matchesSearch = s.name.toLowerCase().includes(search.toLowerCase());
            const matchesCategory = categoryFilter === 'All' || s.category === categoryFilter;
            return matchesSearch && matchesCategory;
        });
    }, [stores, search, categoryFilter]);

    const paginated = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filtered.slice(start, start + pageSize);
    }, [filtered, currentPage, pageSize]);

    const [confirmAction, setConfirmAction] = useState<{ type: 'APPROVE' | 'REJECT', id: string, name: string } | null>(null);

    const initiateAction = (type: 'APPROVE' | 'REJECT', store: IStore) => {
        setConfirmAction({ type, id: store._id, name: store.name });
    };

    const executeAction = async () => {
        if (!confirmAction) return;

        try {
            if (confirmAction.type === 'APPROVE') {
                // Approve: set verified to true and ensure status is ACTIVE
                await storeService.updateVerification(confirmAction.id, true);
                await storeService.updateStatus(confirmAction.id, 'ACTIVE' as any);
            } else {
                // Reject: set status to INACTIVE (verified remains false)
                await storeService.updateStatus(confirmAction.id, 'INACTIVE' as any);
            }

            setStores(prev => prev.filter(p => p._id !== confirmAction.id));
            if (selectedStore?._id === confirmAction.id) {
                setSelectedStore(null);
            }
            setConfirmAction(null);
            toast.success(`Store ${confirmAction.type === 'APPROVE' ? 'Approved' : 'Rejected'} Successfully`);
        } catch (error) {
            console.error(`Failed to ${confirmAction.type.toLowerCase()} store`, error);
            toast.error(`Failed to ${confirmAction.type.toLowerCase()} store`);
        }
    };

    const columns: Column<IStore>[] = [
        {
            header: 'Store Name',
            cell: (row) => (
                <div>
                    <div className={styles.storeName}>{row.name}</div>
                    <div className={styles.ownerId}>
                        {typeof row.ownerId === 'object' && row.ownerId !== null
                            ? (row.ownerId as any).name || (row.ownerId as any).email
                            : row.ownerId}
                    </div>
                </div>
            )
        },
        { header: 'Category', accessorKey: 'category' },
        { header: 'Location', cell: (row) => <span>{row.location?.address}</span> },
        {
            header: 'Actions',
            cell: (row) => (
                <div style={{ display: 'flex', gap: '8px' }} onClick={(e) => e.stopPropagation()}>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={() => initiateAction('APPROVE', row)}
                        icon={<Check size={14} />}
                    >
                        Approve
                    </Button>
                    <Button
                        variant="danger"
                        size="sm"
                        onClick={() => initiateAction('REJECT', row)}
                        icon={<XIcon size={14} />}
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
            <SectionHeader title="Store Management" breadcrumb="Store Approvals" />

            <Card noPadding>
                <div className={styles.filters}>
                    <div style={{ width: '220px' }}>
                        <SearchableSelect
                            options={categoryOptions}
                            value={categoryFilter === 'All' ? '' : categoryFilter}
                            onChange={(val) => setCategoryFilter(val || 'All')}
                            placeholder="All Categories"
                        />
                    </div>
                    <div className={styles.filterSearch}>
                        <Input
                            placeholder="Search pending stores..."
                            icon={<Search size={16} />}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            style={{ marginBottom: 0 }}
                        />
                    </div>
                </div>

                <Table
                    data={paginated}
                    columns={columns}
                    onRowClick={(store) => setSelectedStore(store)}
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
                isOpen={!!selectedStore}
                onClose={() => setSelectedStore(null)}
                title="Review Application"
                size="lg"
            >
                {selectedStore && (
                    <div>
                        <div className={styles.modalHeader}>
                            <div className={styles.storeAvatar}></div>
                            <div>
                                <div className={styles.modalTitle}>{selectedStore.name}</div>
                                <div className={styles.modalSubtitle}>{selectedStore.category} • {selectedStore.location?.address}</div>
                            </div>
                            <Badge variant="warning">Pending Approval</Badge>
                        </div>

                        <div className={styles.gridTwo}>
                            <div>
                                <div className={styles.label}>Description</div>
                                <div className={styles.textVal}>{selectedStore.description}</div>
                            </div>
                            <div>
                                <div className={styles.label}>Registration Details</div>
                                <div className={styles.textVal}>Owner: {typeof selectedStore.ownerId === 'object' && selectedStore.ownerId !== null
                                    ? (selectedStore.ownerId as any).name || (selectedStore.ownerId as any).email
                                    : selectedStore.ownerId}
                                </div>
                                <div className={styles.textVal}>Registered: {selectedStore.createdAt ? new Date(selectedStore.createdAt).toLocaleDateString() : 'N/A'}</div>
                            </div>

                            <div className={styles.fullWidth}>
                                <div className={styles.label}>Required Documents</div>
                                <div className={styles.docList}>
                                    <div
                                        className={styles.docBox}
                                        style={{ cursor: 'pointer' }}
                                        onClick={() => window.open((selectedStore as any).gstDocument || '#', '_blank')}
                                    >
                                        <CheckCircle size={16} color="#16a34a" /> GST Document
                                    </div>
                                    <div
                                        className={styles.docBox}
                                        style={{ cursor: 'pointer' }}
                                        onClick={() => window.open((selectedStore as any).licenseDocument || '#', '_blank')}
                                    >
                                        <AlertCircle size={16} color="#ca8a04" /> License (Pending)
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className={styles.actions}>
                            <Button variant="danger" onClick={() => initiateAction('REJECT', selectedStore)} icon={<XIcon size={16} />}>Reject</Button>
                            <Button variant="primary" onClick={() => initiateAction('APPROVE', selectedStore)} icon={<Check size={16} />}>Approve</Button>
                        </div>
                    </div>
                )}
            </Modal>

            <Modal
                isOpen={!!confirmAction}
                onClose={() => setConfirmAction(null)}
                title={`Confirm ${confirmAction?.type === 'APPROVE' ? 'Approval' : 'Rejection'}`}
                size="sm"
            >
                <div style={{ padding: '0 0 10px 0' }}>
                    <p style={{ fontSize: '14px', color: '#4b5563', marginBottom: '20px' }}>
                        Are you sure you want to {confirmAction?.type === 'APPROVE' ? 'approve' : 'reject'} access for {confirmAction?.name}?
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        <Button variant="ghost" onClick={() => setConfirmAction(null)}>Cancel</Button>
                        <Button
                            variant={confirmAction?.type === 'APPROVE' ? 'primary' : 'primary'}
                            style={confirmAction?.type === 'REJECT' ? { background: '#ef4444', borderColor: '#ef4444' } : {}}
                            onClick={executeAction}
                        >
                            Confirm
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default StoreApprovals;

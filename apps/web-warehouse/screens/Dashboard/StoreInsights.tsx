import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { storeService } from '../../services/store';
import type { IStore } from '@adipeli/shared-types/src/store';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Select } from '../../components/common/Select';
import { Pagination } from '../../components/common/Pagination';
import { Loader } from '../../components/common/Loader';
import { Search, MapPin, ChevronRight, Store as StoreIcon } from 'lucide-react';
import styles from './StoreInsights.module.css';

const StoreInsights: React.FC = () => {
    const navigate = useNavigate();
    const [stores, setStores] = useState<IStore[]>([]);
    const [loading, setLoading] = useState(true);
    
    // Filters & Pagination
    const [searchTerm, setSearchTerm] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("ALL");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    useEffect(() => {
        loadStores();
    }, []);

    const loadStores = async () => {
        setLoading(true);
        try {
            const data = await storeService.getStores();
            setStores(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Failed to load stores", error);
        } finally {
            setLoading(false);
        }
    };

    // Extract unique categories for filter
    const categoryOptions = useMemo(() => {
        const uniqueCategories = Array.from(new Set(stores.map(s => s.category || 'General').filter(Boolean)));
        return [
            { value: 'ALL', label: 'All Categories' },
            ...uniqueCategories.map(c => ({ value: c, label: c }))
        ];
    }, [stores]);

    // Client-side filtering
    const filteredStores = useMemo(() => {
        return stores.filter(store => {
            const matchesSearch = store.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                store.location?.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                store.location?.zip?.includes(searchTerm);
            
            const matchesCategory = categoryFilter === 'ALL' || (store.category || 'General') === categoryFilter;

            return matchesSearch && matchesCategory;
        });
    }, [stores, searchTerm, categoryFilter]);

    // Pagination
    const paginatedStores = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredStores.slice(start, start + pageSize);
    }, [filteredStores, currentPage, pageSize]);

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value);
        setCurrentPage(1);
    };

    const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setCategoryFilter(e.target.value);
        setCurrentPage(1);
    };

    const columns: Column<IStore>[] = [
        {
            header: 'Store Name',
            accessorKey: 'name',
            cell: (row) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div className={styles.cardIcon}>
                        <StoreIcon size={18} />
                    </div>
                    <div>
                        <div style={{ fontWeight: 500, color: '#111827' }}>{row.name}</div>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>ID: {row._id?.toString().slice(-6)}</div>
                    </div>
                </div>
            )
        },
        {
            header: 'Location',
            cell: (row) => (
                <div style={{ display: 'flex', alignItems: 'center', color: '#4b5563', fontSize: 14 }}>
                    <MapPin size={16} style={{ marginRight: 6, color: '#9ca3af' }} />
                    {row.location?.address || 'Unknown Address'}
                    {row.location?.zip ? `, ${row.location.zip}` : ''}
                </div>
            )
        },
        {
            header: 'Category',
            accessorKey: 'category',
            cell: (row) => (
                <span style={{ 
                    padding: '4px 10px', 
                    borderRadius: '99px', 
                    background: '#e0f2fe', 
                    color: '#0369a1',
                    fontSize: 12,
                    fontWeight: 600,
                    textTransform: 'uppercase'
                }}>
                    {(row.category || 'GENERAL').replace(/_/g, ' ')}
                </span>
            )
        },
        {
            header: '',
            align: 'right',
            cell: (row) => (
                <div className={styles.actions}>
                    <Button
                        size="sm"
                        variant="ghost"
                        className={styles.viewBtn}
                        onClick={() => navigate(`/dashboard/stores/${row._id}`)}
                    >
                        View Details <ChevronRight size={16} />
                    </Button>
                </div>
            )
        }
    ];

    return (
        <div className={styles.page}>
            <SectionHeader
                title="Store Insights"
                breadcrumb="Dashboard / Stores"
            />

            <Card noPadding>
                <div className={styles.filters}>
                    <div className={styles.filtersContainer}>
                        <div className={styles.leftControls}>
                            <div className={styles.searchWrapper}>
                                <Input
                                    placeholder="Search stores..."
                                    icon={<Search size={16} />}
                                    value={searchTerm}
                                    onChange={handleSearchChange}
                                    fullWidth
                                    style={{ marginBottom: 0 }}
                                />
                            </div>
                            <div className={styles.filterItem}>
                                <Select
                                    label=""
                                    name="category"
                                    value={categoryFilter}
                                    options={categoryOptions}
                                    onChange={handleCategoryChange}
                                    fullWidth
                                    style={{ marginBottom: 0 }}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <div className={styles.desktopView}>
                    <Table
                        data={paginatedStores}
                        columns={columns}
                        isLoading={loading}
                        onRowClick={(row) => navigate(`/dashboard/stores/${row._id}`)}
                    />
                </div>

                <div className={styles.mobileView}>
                    {loading ? (
                        <div className="p-8"><Loader centered message="Loading stores..." /></div>
                    ) : (
                        <div className={styles.cardGrid}>
                            {paginatedStores.map((store) => (
                                <div
                                    key={store._id}
                                    className={`${styles.mobileCard} cursor-pointer`}
                                    onClick={() => navigate(`/dashboard/stores/${store._id}`)}
                                >
                                    <div className={styles.cardHeader}>
                                        <div className={styles.cardTitle}>
                                            <div className={styles.cardIcon} style={{ width: 28, height: 28 }}>
                                                <StoreIcon size={16} />
                                            </div>
                                            {store.name}
                                        </div>
                                        <span style={{ fontSize: 11, color: '#6b7280' }}>
                                            {(store.category || 'General').replace(/_/g, ' ')}
                                        </span>
                                    </div>
                                    <div className={styles.cardBody}>
                                        <div className={styles.cardRow}>
                                            <span className={styles.cardLabel}>Location</span>
                                            <span className={styles.cardValue}>
                                                {store.location?.address || 'Unknown Address'}
                                                {store.location?.zip ? `, ${store.location.zip}` : ''}
                                            </span>
                                        </div>
                                        <div className={styles.cardActions}>
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className={styles.viewBtn}
                                                onClick={() => navigate(`/dashboard/stores/${store._id}`)}
                                            >
                                                View Details <ChevronRight size={16} />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
                
                <Pagination
                    currentPage={currentPage}
                    totalPages={Math.ceil(filteredStores.length / pageSize)}
                    totalItems={filteredStores.length}
                    pageSize={pageSize}
                    onPageSizeChange={setPageSize}
                    onPageChange={setCurrentPage}
                />
            </Card>
        </div>
    );
};

export default StoreInsights;

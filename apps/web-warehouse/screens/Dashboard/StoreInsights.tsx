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
import { Search, MapPin, ChevronRight } from 'lucide-react';
import styles from './StoreInsights.module.css';

const StoreInsights: React.FC = () => {
    const navigate = useNavigate();
    const [stores, setStores] = useState<IStore[]>([]);
    const [loading, setLoading] = useState(true);
    
    // Filters & Pagination
    const [searchTerm, setSearchTerm] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("ALL");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10); // List view typically shows fewer items per page scan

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
            const city = (store.location as any)?.city?.toLowerCase() || '';
            const matchesSearch = store.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                city.includes(searchTerm.toLowerCase()) ||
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

    return (
        <div className={styles.page}>
            <div className={styles.headerSection}>
                <h1 className={styles.headerTitle}>Store Insights</h1>
                <p className={styles.headerSubtitle}>
                    Manage and monitor performance across {stores.length} locations
                </p>
            </div>

            <div className={styles.controlsBar}>
                <div className={styles.searchContainer}>
                    <Search className={styles.searchIcon} size={20} />
                    <input
                        type="text"
                        placeholder="Search by name, city, or zip..."
                        className={styles.searchInput}
                        value={searchTerm}
                        onChange={handleSearchChange}
                    />
                </div>
                <div className={styles.filterContainer}>
                    <Select
                        label=""
                        name="category"
                        value={categoryFilter}
                        options={categoryOptions}
                        onChange={handleCategoryChange}
                        fullWidth
                        style={{ marginBottom: 0, height: '46px', borderRadius: '12px' }}
                    />
                </div>
            </div>

            {!loading ? (
                <>
                    <div className={styles.listContainer}>
                        {paginatedStores.length > 0 && (
                            <div className={styles.listHeader}>

                                <div>Store Name</div>
                                <div>Category</div>
                                <div>Location</div>
                                <div></div> {/* Action space */}
                            </div>
                        )}
                        
                        {paginatedStores.length > 0 ? (
                            paginatedStores.map((store) => {
                                const city = (store.location as any)?.city || 'Unknown City';
                                return (
                                    <div 
                                        key={store._id} 
                                        className={styles.listItem}
                                        onClick={() => navigate(`/dashboard/stores/${store._id}`)}
                                    >

                                        
                                        <div className={styles.mainInfo}>
                                            <div className={styles.storeName}>{store.name}</div>

                                            {/* Mobile View Meta Data */}
                                            <div className={styles.mobileMeta}>
                                                 <span style={{marginRight: 8}}>{city}</span>
                                                 {store.category && (
                                                     <span style={{background: '#f3f4f6', padding: '0 6px', borderRadius: 4}}>{store.category}</span>
                                                 )}
                                            </div>
                                        </div>

                                        <div className={styles.categoryCell}>
                                            <span className={styles.categoryBadge}>
                                                {store.category || 'General'}
                                            </span>
                                        </div>

                                        <div className={styles.locationCell}>
                                            <MapPin size={16} className={styles.locationIcon} />
                                            <span>
                                                {city}
                                                {store.location?.zip ? `, ${store.location.zip}` : ''}
                                            </span>
                                        </div>

                                        <div className={styles.actionCell}>
                                            <div className={styles.viewBtn}>
                                                <ChevronRight size={20} />
                                            </div>
                                        </div>
                                    </div>
                                )
                            })
                        ) : (
                            <div className={styles.emptyState}>
                                <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#374151', marginBottom: '0.5rem' }}>
                                    No stores found
                                </h3>
                                <p style={{ color: '#6B7280' }}>
                                    Try adjusting your search or filters to find what you're looking for.
                                </p>
                            </div>
                        )}
                    </div>

                    <div style={{ marginTop: '2rem' }}>
                        <Pagination
                            currentPage={currentPage}
                            totalPages={Math.ceil(filteredStores.length / pageSize)}
                            totalItems={filteredStores.length}
                            pageSize={pageSize}
                            onPageSizeChange={setPageSize}
                            onPageChange={setCurrentPage}
                        />
                    </div>
                </>
            ) : (
                <div className={styles.listContainer}>
                    {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className={styles.loadingSkeleton} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default StoreInsights;

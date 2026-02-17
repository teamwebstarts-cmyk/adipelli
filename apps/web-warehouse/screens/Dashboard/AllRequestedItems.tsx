import React, { useState, useEffect, useMemo } from 'react';
import { demandService, type IProductDemand } from '../../services/demand';
import { categoryService } from '../../services/category';
import { Table, type Column } from '../../components/common/Table';
import { Button } from '../../components/common/Button';
import SearchableSelect from '../../components/Input/SearchableSelect';
import { Search, RefreshCw } from 'lucide-react';
import SectionHeader from '../../components/Header/SectionHeader';
import styles from '../Campaigns/AnalyticsDashboard.module.css';

const AllRequestedItems: React.FC = () => {
    const [items, setItems] = useState<(IProductDemand & { _id?: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [sortColumn, setSortColumn] = useState<string>('totalDemand');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

    // Filters
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [categories, setCategories] = useState<string[]>([]);
    const [pincode, setPincode] = useState('');

    useEffect(() => {
        loadData(true);
        loadCategories();
    }, []);

    const loadData = async (initial = false) => {
        try {
            if (initial) setLoading(true);
             else setRefreshing(true);
            
            const result = await demandService.getAllItems(pincode);
            // Ensure each item has a unique id or _id for the Table component
            const itemsWithId = result.items.map((item, index) => ({
                ...item,
                _id: (item as any)._id || item.name || `item-${index}`
            }));
            setItems(itemsWithId);
        } catch (error) {
            console.error('Failed to load all items', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const loadCategories = async () => {
        try {
            const result = await categoryService.getAll();
             if (Array.isArray(result)) {
                // Assuming result is array of objects with name property based on shared implementation
                // If it's just strings, map accordingly. Based on CampaignForm it was c.name
                setCategories(result.map((c: any) => c.name || c));
            }
        } catch (error) {
            console.error('Failed to load categories', error);
        }
    };

    const handleSort = (column: string) => {
        if (sortColumn === column) {
            setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
        } else {
            setSortColumn(column);
            setSortDirection('desc'); // Default to descending for numbers
        }
    };

    const filteredItems = useMemo(() => {
        return items.filter(item => {
            const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesCategory = selectedCategory ? item.category === selectedCategory : true;
            return matchesSearch && matchesCategory;
        });
    }, [items, searchTerm, selectedCategory]);

    const sortedItems = useMemo(() => {
        return [...filteredItems].sort((a, b) => { // Sort filtering results
            const aVal = a[sortColumn as keyof IProductDemand];
            const bVal = b[sortColumn as keyof IProductDemand];

            if (typeof aVal === 'string' && typeof bVal === 'string') {
                return sortDirection === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
            }
            if (typeof aVal === 'number' && typeof bVal === 'number') {
                return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
            }
            return 0;
        });
    }, [filteredItems, sortColumn, sortDirection]);

    const columns: Column<IProductDemand & { _id?: string }>[] = [
        {
            header: 'Product Name',
            accessorKey: 'name',
            width: '35%',
            sortable: true
        },
        {
            header: 'Category',
            accessorKey: 'category',
            width: '15%',
            sortable: true
        },
        {
            header: 'Stores',
            accessorKey: 'storeCount',
            align: 'center',
            width: '10%',
            sortable: true,
            cell: (item) => <span style={{ color: '#4B5563', fontWeight: 500 }}>{item.storeCount}</span>
        },
        {
            header: 'Cart Demand',
            accessorKey: 'cartQty',
            align: 'right',
            width: '12%',
            sortable: true,
            cell: (item) => <span style={{ color: '#4F46E5' }}>{item.cartQty}</span>
        },
        {
            header: 'Total Demand',
            accessorKey: 'totalDemand',
            align: 'right',
            width: '12%',
            sortable: true,
             cell: (item) => <span style={{ fontWeight: 700, color: '#1F2937' }}>{item.totalDemand}</span>
        }
    ];

    return (
        <div className={styles.container}>
            <div style={{ marginBottom: 24 }}>
                <SectionHeader
                    title="All Requested Items"
                    breadcrumb="Dashboard / All Items"
                />
            </div>

            <div className={styles.toolbar} style={{ background: 'white', padding: '16px', borderRadius: '12px', marginBottom: '20px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
               
               {/* Search */}
               <div style={{ position: 'relative', minWidth: '240px', flex: 1 }}>
                    <Search size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                    <input 
                        type="text" 
                        placeholder="Search items by name..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{ padding: '10px 10px 10px 40px', width: '100%', borderRadius: '8px', border: '1px solid #E5E7EB', outline: 'none' }}
                    />
               </div>

                {/* Category Filter */}
               <div style={{ minWidth: '220px' }}>
                    <SearchableSelect
                        options={categories.map(c => ({ value: c, label: c }))}
                        value={selectedCategory}
                        onChange={(val) => setSelectedCategory(val === 'ALL' ? '' : val)}
                        placeholder="All Categories"
                        showAllOption={true}
                        allOptionLabel="All Categories"
                        className=""
                    />
               </div>

                {/* Pincode Filter */}
                <div style={{ display: 'flex', gap: 8 }}>
                    <input
                        type="text"
                        placeholder="Filter by zip / postal code"
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value)}
                        style={{ padding: '10px 12px', width: '140px', borderRadius: '8px', border: '1px solid #E5E7EB', outline: 'none' }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') loadData(false);
                        }}
                    />
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => loadData(false)}
                        disabled={refreshing}
                         icon={<RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />}
                    >
                       Refresh
                    </Button>
                </div>
            </div>

            <div style={{ background: 'white', borderRadius: 12, border: '1px solid #E5E7EB', padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                <Table
                    data={sortedItems}
                    columns={columns}
                    isLoading={loading}
                    sortColumn={sortColumn}
                    sortDirection={sortDirection}
                    onSort={handleSort}
                />
            </div>
        </div>
    );
};

export default AllRequestedItems;

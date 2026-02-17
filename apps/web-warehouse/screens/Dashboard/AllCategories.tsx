import React, { useState, useEffect, useMemo } from 'react';
import { demandService, type IProductDemand } from '../../services/demand';
import { Table, type Column } from '../../components/common/Table';
import { Button } from '../../components/common/Button';
import { Search, RefreshCw } from 'lucide-react';
import SectionHeader from '../../components/Header/SectionHeader';
import styles from '../Campaigns/AnalyticsDashboard.module.css';

interface ICategoryStat {
    _id: string; // acting as unique key
    name: string;
    totalDemand: number;
    itemCount: number;
    topItem: string;
}

const AllCategories: React.FC = () => {
    const [categories, setCategories] = useState<ICategoryStat[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [sortColumn, setSortColumn] = useState<string>('totalDemand');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

    // Filters
    const [searchTerm, setSearchTerm] = useState('');
    const [pincode, setPincode] = useState('');

    useEffect(() => {
        loadData(true);
    }, []);

    const loadData = async (initial = false) => {
        try {
            if (initial) setLoading(true);
            else setRefreshing(true);

            const result = await demandService.getAllItems(pincode);
            processData(result.items);
        } catch (error) {
            console.error('Failed to load items for categories', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const processData = (items: IProductDemand[]) => {
        const catMap = new Map<string, { totalDemand: number; items: IProductDemand[] }>();

        items.forEach(item => {
            if (!catMap.has(item.category)) {
                catMap.set(item.category, { totalDemand: 0, items: [] });
            }
            const cat = catMap.get(item.category)!;
            cat.totalDemand += item.totalDemand;
            cat.items.push(item);
        });

        const catStats: ICategoryStat[] = Array.from(catMap.entries()).map(([name, data]) => {
            // Find top item
            const topItem = data.items.reduce((prev, current) => (prev.totalDemand > current.totalDemand) ? prev : current, data.items[0]);

            return {
                _id: name,
                name: name,
                totalDemand: data.totalDemand,
                itemCount: data.items.length,
                topItem: topItem ? `${topItem.name} (${topItem.totalDemand})` : 'N/A'
            };
        });

        setCategories(catStats);
    };

    const handleSort = (column: string) => {
        if (sortColumn === column) {
            setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
        } else {
            setSortColumn(column);
            setSortDirection('desc');
        }
    };

    const filteredCategories = useMemo(() => {
        return categories.filter(cat =>
            cat.name.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [categories, searchTerm]);

    const sortedCategories = useMemo(() => {
        return [...filteredCategories].sort((a, b) => {
            const aVal = a[sortColumn as keyof ICategoryStat];
            const bVal = b[sortColumn as keyof ICategoryStat];

            if (typeof aVal === 'string' && typeof bVal === 'string') {
                return sortDirection === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
            }
            if (typeof aVal === 'number' && typeof bVal === 'number') {
                return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
            }
            return 0;
        });
    }, [filteredCategories, sortColumn, sortDirection]);

    const columns: Column<ICategoryStat>[] = [
        {
            header: 'Category Name',
            accessorKey: 'name',
            width: '30%',
            sortable: true,
             cell: (item) => <span style={{ fontWeight: 600, color: '#111827' }}>{item.name.replace(/_/g, ' ')}</span>
        },
        {
            header: 'Unique Items',
            accessorKey: 'itemCount',
            align: 'center',
            width: '15%',
            sortable: true
        },
        {
            header: 'Top Requested Item',
            accessorKey: 'topItem',
            width: '35%',
            cell: (item) => <span style={{ color: '#4B5563' }}>{item.topItem}</span>
        },
        {
            header: 'Total Demand',
            accessorKey: 'totalDemand',
            align: 'right',
            width: '20%',
            sortable: true,
             cell: (item) => <span style={{ fontWeight: 700, color: '#4F46E5', fontSize: 16 }}>{item.totalDemand.toLocaleString()}</span>
        }
    ];

    return (
        <div className={styles.container}>
            <div style={{ marginBottom: 24 }}>
                <SectionHeader
                    title="Demand by Category"
                    breadcrumb="Dashboard / Categories"
                />
            </div>

            <div className={styles.toolbar} style={{ background: 'white', padding: '16px', borderRadius: '12px', marginBottom: '20px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
               {/* Search */}
               <div style={{ position: 'relative', minWidth: '240px', flex: 1 }}>
                    <Search size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                    <input 
                        type="text" 
                        placeholder="Search categories..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{ padding: '10px 10px 10px 40px', width: '100%', borderRadius: '8px', border: '1px solid #E5E7EB', outline: 'none' }}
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
                    data={sortedCategories}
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

export default AllCategories;

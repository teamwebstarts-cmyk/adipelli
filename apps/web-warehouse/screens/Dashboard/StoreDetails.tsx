import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { storeService } from '../../services/store';
import { demandService } from '../../services/demand';
import type { IDemandAnalytics, IProductDemand } from '../../services/demand';
import type { IStore } from '@adipeli/shared-types/src/store';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Loader } from '../../components/common/Loader';
import { MapPin, ShoppingCart, Package, Store as StoreIcon, TrendingUp, ArrowLeft } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Button } from '../../components/common/Button';
import styles from './StoreDetails.module.css';

// Extend IProductDemand to include _id for Table component
interface IProductDemandWithId extends IProductDemand {
    _id: string;
}

const StoreDetails: React.FC = () => {
    const { storeId } = useParams<{ storeId: string }>();
    const navigate = useNavigate();
    const [store, setStore] = useState<IStore | null>(null);
    const [analytics, setAnalytics] = useState<IDemandAnalytics | null>(null);
    const [allItems, setAllItems] = useState<IProductDemandWithId[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (storeId) {
            loadStoreDetails(storeId);
        }
    }, [storeId]);

    const loadStoreDetails = async (id: string) => {
        setLoading(true);
        try {
            const [storeData, analyticsData, itemsData] = await Promise.all([
                storeService.getStore(id),
                demandService.getAnalytics(undefined, id),
                demandService.getAllItems(undefined, id)
            ]);
            setStore(storeData);
            setAnalytics(analyticsData);
            // Add _id to items for Table compatibility
            const itemsWithId = (itemsData.items || []).map((item, index) => ({
                ...item,
                _id: `item-${index}-${item.name.replace(/\s+/g, '-').toLowerCase()}`
            }));
            setAllItems(itemsWithId);
        } catch (error) {
            console.error("Failed to load store details", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <Loader centered />;
    if (!store) return <div className="p-6 text-center">Store not found</div>;

    const totalDemand = (analytics?.totalCartDemand || 0) + (analytics?.totalOrderDemand || 0);

    const columns: Column<IProductDemandWithId>[] = [
        {
            header: 'Product Name',
            accessorKey: 'name',
            cell: (row) => (
                <div style={{ fontWeight: 500, color: '#111827' }}>{row.name}</div>
            )
        },
        {
            header: 'Category',
            accessorKey: 'category',
            cell: (row) => (
                <span className={styles.tag} style={{ background: '#e0f2fe', color: '#0369a1' }}>
                    {row.category.replace(/_/g, ' ')}
                </span>
            )
        },
        {
            header: 'Status',
            cell: (row) => (
                <div className="flex flex-col text-xs">
                    <div style={{display: 'flex', alignItems: 'center', gap: 6, color: '#4b5563'}}>
                        <ShoppingCart size={12} />
                        <span>In Cart: <b>{row.cartQty}</b></span>
                    </div>
                </div>
            )
        },
        {
            header: 'Total Demand',
            accessorKey: 'totalDemand',
            align: 'right',
            cell: (row) => (
                <div style={{ fontWeight: 700, color: '#4f46e5' }}>
                    {row.totalDemand} units
                </div>
            )
        }
    ];

    // Safe access for location properties not in interface
    const locationCity = (store.location as any)?.city || 'Unknown City';
    // const locationZip = (store.location as any)?.zip || ''; // zip is in interface

    return (
        <div className={styles.container}>
            <div className="mb-6">
                <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => navigate('/dashboard/stores')}
                    style={{paddingLeft: 0, color: '#6b7280'}}
                >
                    <ArrowLeft size={16} style={{marginRight: 6}} /> Back to Stores
                </Button>
            </div>

            <div className={styles.banner}>
                <div className={styles.storeInfo}>
                    <div className={styles.storeIconLarge}>
                        <StoreIcon size={40} />
                    </div>
                    <div className={styles.storeHeaderContent}>
                        <h1 className={styles.storeTitle}>{store.name}</h1>
                        <div className={styles.storeMeta}>
                            <div className={styles.metaItem}>
                                <MapPin size={16} />
                                {store.location?.address}, {locationCity}, {store.location?.zip}
                            </div>
                            <span className={styles.badge}>{store.category || 'General'}</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className={styles.metricsGrid}>
                <div className={styles.metricCard}>
                    <div className={styles.metricHeader}>
                        <span className={styles.metricLabel}>Total Application Demand</span>
                        <div className={styles.metricIcon} style={{background: '#EEF2FF', color: '#4F46E5'}}>
                            <TrendingUp size={20} />
                        </div>
                    </div>
                    <div className={styles.metricValue}>{totalDemand.toLocaleString()}</div>
                    <div className={styles.metricSubtext}>Units required from this store</div>
                </div>

                <div className={styles.metricCard}>
                    <div className={styles.metricHeader}>
                        <span className={styles.metricLabel}>Currently in Carts</span>
                        <div className={styles.metricIcon} style={{background: '#ECFDF5', color: '#059669'}}>
                            <ShoppingCart size={20} />
                        </div>
                    </div>
                    <div className={styles.metricValue}>{(analytics?.totalCartDemand || 0).toLocaleString()}</div>
                    <div className={styles.metricSubtext}>Items waiting for checkout</div>
                </div>
                
                 <div className={styles.metricCard}>
                    <div className={styles.metricHeader}>
                        <span className={styles.metricLabel}>Unique Products</span>
                        <div className={styles.metricIcon} style={{background: '#FEF3C7', color: '#D97706'}}>
                            <Package size={20} />
                        </div>
                    </div>
                    <div className={styles.metricValue}>{allItems.length}</div>
                    <div className={styles.metricSubtext}>Distinct items requested</div>
                </div>
            </div>

            <div className={styles.contentGrid}>
                <div className={styles.mainSection}>
                    <div className={styles.sectionCard}>
                         <div className={styles.sectionHeader}>
                            <Package size={20} className="text-gray-400" />
                            <span>Products in Demand</span>
                        </div>
                        <div className={styles.tableContainer}>
                            <Table
                                data={allItems}
                                columns={columns}
                                isLoading={loading}
                            />
                        </div>
                    </div>
                </div>

                <div className={styles.sideSection}>
                    <div className={styles.sectionCard}>
                        <div className={styles.sectionHeader}>
                            <TrendingUp size={20} className="text-gray-400" />
                            <span>Top Requested Items</span>
                        </div>
                        <div className={styles.chartContainer}>
                             <ResponsiveContainer width="100%" height="100%">
                                <BarChart 
                                    data={analytics?.topRequestedItems || []} 
                                    layout="vertical" 
                                    margin={{ top: 10, right: 30, left: 10, bottom: 5 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f4f6" />
                                    <XAxis type="number" hide />
                                    <YAxis 
                                        dataKey="name" 
                                        type="category" 
                                        width={100} 
                                        tick={{fontSize: 11, fill: '#6b7280'}}
                                        tickFormatter={(val) => val.length > 12 ? `${val.substring(0, 12)}...` : val}
                                    />
                                    <Tooltip 
                                        cursor={{fill: '#f9fafb'}}
                                        contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'}} 
                                    />
                                    <Bar dataKey="totalDemand" fill="#4F46E5" radius={[0, 4, 4, 0]} barSize={24} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StoreDetails;

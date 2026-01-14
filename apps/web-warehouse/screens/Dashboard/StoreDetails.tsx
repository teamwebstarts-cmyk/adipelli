import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { storeService } from '../../services/store';
import { demandService, IDemandAnalytics, IProductDemand } from '../../services/demand';
import { IStore } from '@adipeli/shared-types/src/store';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Loader } from '../../components/common/Loader';
import { MapPin, ShoppingCart, Package } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import styles from './StoreDetails.module.css';

const StoreDetails: React.FC = () => {
    const { storeId } = useParams<{ storeId: string }>();
    const [store, setStore] = useState<IStore | null>(null);
    const [analytics, setAnalytics] = useState<IDemandAnalytics | null>(null);
    const [allItems, setAllItems] = useState<IProductDemand[]>([]);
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
            setAllItems(itemsData.items || []);
        } catch (error) {
            console.error("Failed to load store details", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <Loader centered />;
    if (!store) return <div className="p-6 text-center">Store not found</div>;

    const totalDemand = (analytics?.totalCartDemand || 0) + (analytics?.totalOrderDemand || 0);

    const columns: Column<IProductDemand>[] = [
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
            header: 'Requirement Details',
            cell: (row) => (
                <div className="flex flex-col text-xs text-gray-500">
                    <div className="flex justify-between w-32">
                        <span>In Cart:</span>
                        <span className="font-medium text-gray-700">{row.cartQty}</span>
                    </div>
                    {/* Add orderQty if relevant, currently assumming cart dominant */}
                </div>
            )
        },
        {
            header: 'Demand Unit',
            accessorKey: 'totalDemand',
            align: 'right',
            cell: (row) => (
                <div style={{ fontWeight: 700, color: '#4f46e5' }}>
                    {row.totalDemand} units
                </div>
            )
        }
    ];

    return (
        <div className={styles.container}>
            <SectionHeader
                title={store.name}
                breadcrumb="Dashboard / Stores / Details"
            />
            
            <div className={styles.summaryGrid}>
                {/* Store Info Card */}
                <div className={styles.storeCard}>
                    <div className={styles.storeTitle}>{store.name}</div>
                    <div className={styles.storeMeta}>
                        <div className={styles.metaItem}>
                            <MapPin size={16} />
                            {store.location?.address}, {store.location?.city}, {store.location?.zip}
                        </div>
                        <div className={styles.metaItem}>
                            <span className={styles.tag}>{(store.category || 'General').replace(/_/g, ' ')}</span>
                        </div>
                    </div>
                </div>

                {/* Metrics Cards */}
                <div className={styles.storeCard} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' }}>
                     <div className={styles.metricCard} style={{ flex: 1, background: '#eef2ff' }}>
                        <div className={styles.metricLabel} style={{ color: '#4f46e5' }}>Total Demand</div>
                        <div className={styles.metricValue} style={{ color: '#312e81' }}>{totalDemand.toLocaleString()}</div>
                        <div className={styles.metricUnit}>Total units needed</div>
                     </div>
                     <div className={styles.metricCard} style={{ flex: 1, background: '#f0fdf4' }}>
                        <div className={styles.metricLabel} style={{ color: '#166534' }}>In Carts</div>
                        <div className={styles.metricValue} style={{ color: '#14532d' }}>{(analytics?.totalCartDemand || 0).toLocaleString()}</div>
                        <div className={styles.metricUnit}>Adding to cart</div>
                     </div>
                </div>
            </div>

            <div className={styles.contentGrid}>
                {/* Main Table */}
                <Card title="Products in Demand" icon={<Package size={20} />} noPadding>
                    <Table
                        data={allItems}
                        columns={columns}
                        isLoading={loading}
                        // Add pagination if needed later
                    />
                </Card>

                {/* Chart Side Panel */}
                <Card title="Top Items" icon={<ComponentTrend size={20} />}>
                    <div className={styles.chartContainer}>
                         <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={analytics?.topRequestedItems || []} layout="vertical" margin={{ top: 0, right: 30, left: 40, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7EB" />
                                <XAxis type="number" hide />
                                <YAxis 
                                    dataKey="name" 
                                    type="category" 
                                    width={100} 
                                    tick={{fontSize: 11}}
                                    tickFormatter={(val) => val.length > 10 ? `${val.substring(0, 10)}...` : val}
                                />
                                <Tooltip cursor={{fill: 'transparent'}} />
                                <Bar dataKey="totalDemand" fill="#4F46E5" radius={[0, 4, 4, 0]} barSize={20} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Card>
            </div>
        </div>
    );
};

// Helper for icon
const ComponentTrend = ({ size }: { size: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
        <polyline points="17 6 23 6 23 12"></polyline>
    </svg>
);

export default StoreDetails;

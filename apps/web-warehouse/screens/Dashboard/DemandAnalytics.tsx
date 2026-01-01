import React, { useState, useEffect } from 'react';
import { type IDemandAnalytics } from '../../services/demand';
import { Button } from '../../components/common/Button';
import { ShoppingCart, Package, TrendingUp, RefreshCw } from 'lucide-react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, Legend
} from 'recharts';
import styles from '../Campaigns/AnalyticsDashboard.module.css'; // Reusing analytics styles for consistency
import SectionHeader from '../../components/Header/SectionHeader';
import { Loader } from '../../components/common/Loader';

const COLORS = ['#4F46E5', '#10B981', '#0EA5E9', '#F59E0B', '#F43F5E'];

const DUMMY_DATA: IDemandAnalytics = {
    topRequestedItems: [
        { name: "Organic Bananas", category: "Vegetables", cartQty: 120, orderQty: 50, totalDemand: 170, storeCount: 15 },
        { name: "Whole Milk", category: "Dairy", cartQty: 80, orderQty: 40, totalDemand: 120, storeCount: 12 },
        { name: "Avocados", category: "Vegetables", cartQty: 60, orderQty: 30, totalDemand: 90, storeCount: 10 },
        { name: "Sourdough Bread", category: "Bakery", cartQty: 45, orderQty: 25, totalDemand: 70, storeCount: 8 },
        { name: "Eggs (Dozen)", category: "Dairy", cartQty: 40, orderQty: 20, totalDemand: 60, storeCount: 7 },
    ],
    categoryBreakdown: [
        { name: "Vegetables", value: 450 },
        { name: "Dairy", value: 300 },
        { name: "Bakery", value: 200 },
        { name: "Snacks", value: 150 },
        { name: "Beverages", value: 100 },
    ],
    storeBreakdown: [
        { storeName: "Downtown Market", totalDemand: 350 },
        { storeName: "Westside Grocers", totalDemand: 280 },
        { storeName: "North Hills Fresh", totalDemand: 220 },
        { storeName: "Uptown Eats", totalDemand: 180 },
        { storeName: "Suburban Mart", totalDemand: 150 },
    ],
    totalStores: 42,
    totalCartDemand: 1250,
    totalOrderDemand: 680,
};

const DemandAnalytics: React.FC = () => {
    const [data, setData] = useState<IDemandAnalytics | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        loadData(true);
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const loadData = async (initial = false) => {
        try {
            if (initial) setLoading(true);
            else setRefreshing(true);

            // const result = await demandService.getAnalytics();
            // Simulate API call
            await new Promise(resolve => setTimeout(resolve, 800));
            setData(DUMMY_DATA);
        } catch (error) {
            console.error('Failed to load demand analytics', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    if (loading) {
        return <Loader centered message="Loading demand insights..." />;
    }

    if (!data) return null;

    return (
        <div className={styles.container}>
            <SectionHeader
                title="Demand Intelligence"
                breadcrumb="Dashboard / Demand"
            />

            <div className={styles.toolbar}>
                <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => loadData(false)}
                    disabled={refreshing}
                    icon={<RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />}
                >
                    {refreshing ? 'Refreshing...' : 'Refresh'}
                </Button>
            </div>

            {/* Summary Grid */}
            <div className={styles.summaryGrid}>
                {/* Live Cart Demand */}
                <div className={styles.summaryCard}>
                    <div className={styles.cardIconWrapper} style={{ background: '#EEF2FF', color: '#4F46E5' }}>
                        <ShoppingCart size={20} />
                    </div>
                    <div className={styles.cardLabel}>Live Cart Demand</div>
                    <div className={styles.cardValue}>
                        {(data.totalCartDemand || 0).toLocaleString()}
                        <span style={{ fontSize: 14, fontWeight: 400, color: '#6B7280', marginLeft: 6 }}>units</span>
                    </div>
                    <div className={styles.cardTrend}>
                        <span style={{ color: '#6B7280' }}>
                            Across <strong>{data.totalStores}</strong> active stores
                        </span>
                    </div>
                </div>

                {/* Confirmed Orders */}
                <div className={styles.summaryCard}>
                    <div className={styles.cardIconWrapper} style={{ background: '#ECFDF5', color: '#10B981' }}>
                        <Package size={20} />
                    </div>
                    <div className={styles.cardLabel}>Pending Fulfillment</div>
                    <div className={styles.cardValue}>
                        {(data.totalOrderDemand || 0).toLocaleString()}
                        <span style={{ fontSize: 14, fontWeight: 400, color: '#6B7280', marginLeft: 6 }}>units</span>
                    </div>
                    <div className={styles.cardTrend}>
                        <span style={{ color: '#6B7280' }}>Confirmed orders waiting</span>
                    </div>
                </div>

                {/* Aggregation Note */}
                <div className={styles.summaryCard} style={{ gridColumn: 'span 2', background: 'linear-gradient(to right, #4F46E5, #6366F1)', color: 'white' }}>
                    <div style={{ display: 'flex', gap: 16 }}>
                        <div style={{ background: 'rgba(255,255,255,0.2)', padding: '10px', borderRadius: '8px', height: 'fit-content' }}>
                            <TrendingUp size={24} color="white" />
                        </div>
                        <div>
                            <div style={{ fontSize: '18px', fontWeight: '600', marginBottom: '4px' }}>Collective Insights</div>
                            <div style={{ fontSize: '14px', opacity: 0.95 }}>
                                {data.totalStores > 0 ? (
                                    <>
                                        <strong>{data.totalStores} stations</strong> collectively need <strong>{(data.totalCartDemand + data.totalOrderDemand).toLocaleString()} units</strong> of your products.
                                    </>
                                ) : (
                                    "No active demand detected in store carts right now."
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Charts Section */}
            <div className={styles.chartsGrid}>
                {/* Top Requested Items */}
                <div className={styles.chartCard}>
                    <div className={styles.chartTitle}>Top Requested Items (Cart + Orders)</div>
                    <div style={{ width: '100%', height: 300, minWidth: 0 }}>
                        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                            <BarChart data={data.topRequestedItems} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7EB" />
                                <XAxis type="number" stroke="#9CA3AF" fontSize={11} />
                                <YAxis
                                    dataKey="name"
                                    type="category"
                                    width={isMobile ? 80 : 120}
                                    fontSize={isMobile ? 11 : 12}
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={(val) => isMobile && val.length > 10 ? `${val.substring(0, 10)}...` : val}
                                />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                    cursor={{ fill: '#F3F4F6' }}
                                />
                                <Bar dataKey="totalDemand" fill="#4F46E5" radius={[0, 4, 4, 0]} name="Total Units" barSize={isMobile ? 16 : 20} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Category Breakdown */}
                <div className={styles.chartCard}>
                    <div className={styles.chartTitle}>Demand by Category</div>
                    <div style={{ width: '100%', height: 300, minWidth: 0 }}>
                        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                            <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                                <Pie
                                    data={data.categoryBreakdown}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {data.categoryBreakdown.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend verticalAlign="bottom" height={36} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Demand by Store */}
            <div className={styles.chartCard}>
                <div className={styles.chartTitle}>Demand by Store</div>
                <div className="overflow-y-auto" style={{ height: 300 }}>
                    {data.storeBreakdown && data.storeBreakdown.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            {data.storeBreakdown.map((store, index) => (
                                <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f3f4f6' }}>
                                    <span style={{ fontSize: 14, color: '#374151', fontWeight: 500 }}>{store.storeName}</span>
                                    <span style={{ fontSize: 14, fontWeight: 700, color: '#4F46E5' }}>{store.totalDemand} units</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9CA3AF', fontSize: 14 }}>
                            No active store demand
                        </div>
                    )}
                </div>
            </div>
        </div>

    );
};

export default DemandAnalytics;

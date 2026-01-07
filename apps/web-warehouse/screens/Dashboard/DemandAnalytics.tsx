import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { demandService, type IDemandAnalytics } from '../../services/demand';
import { Button } from '../../components/common/Button';
import { ShoppingCart, TrendingUp, RefreshCw } from 'lucide-react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, Legend
} from 'recharts';
import styles from '../Campaigns/AnalyticsDashboard.module.css'; // Reusing analytics styles for consistency
import SectionHeader from '../../components/Header/SectionHeader';
import { Loader } from '../../components/common/Loader';

const COLORS = ['#4F46E5', '#10B981', '#0EA5E9', '#F59E0B', '#F43F5E'];

const DemandAnalytics: React.FC = () => {
    const [data, setData] = useState<IDemandAnalytics | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [pincode, setPincode] = useState("");
    const [isMobile, setIsMobile] = useState(false);
    const navigate = useNavigate();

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

            const result = await demandService.getAnalytics(pincode);
            setData(result);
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
                title="Dashboard"
                breadcrumb="Overview"
            />

            <div className={styles.toolbar} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input
                    type="text"
                    placeholder="Filter by Pincode"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    style={{
                        padding: '8px 12px',
                        border: '1px solid #D1D5DB',
                        borderRadius: '6px',
                        fontSize: '14px',
                        outline: 'none',
                        width: '200px'
                    }}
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
                    {refreshing ? 'Refreshing...' : 'Refresh'}
                </Button>
            </div>

            {/* Summary Grid */}
            <div className={styles.summaryGrid}>
                {/* Live Cart Demand */}
                <div className={styles.summaryCard} style={{ gridColumn: 'span 2' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 20, height: '100%' }}>
                        <div className={styles.cardIconWrapper} style={{ background: '#EEF2FF', color: '#4F46E5', width: 64, height: 64, marginBottom: 0 }}>
                            <ShoppingCart size={32} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                            <div className={styles.cardLabel} style={{ marginBottom: 4 }}>Live Cart Demand</div>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                                <div className={styles.cardValue} style={{ fontSize: 32 }}>
                                    {(data.totalCartDemand || 0).toLocaleString()}
                                </div>
                                <span style={{ fontSize: 14, fontWeight: 500, color: '#6B7280' }}>units pending</span>
                            </div>
                            <div className={styles.cardTrend} style={{ marginTop: 2 }}>
                                <span style={{ color: '#6B7280', fontSize: 13 }}>
                                    Detected across <strong>{data.totalStores}</strong> active stores
                                </span>
                            </div>
                        </div>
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
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                        <div className={styles.chartTitle} style={{ marginBottom: 0 }}>Top Requested Items (Cart + Orders)</div>
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => navigate('/dashboard/all-items')}
                        >
                            View All
                        </Button>
                    </div>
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
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                        <div className={styles.chartTitle} style={{ marginBottom: 0 }}>Demand by Category</div>
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => navigate('/dashboard/all-categories')}
                        >
                            View All
                        </Button>
                    </div>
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

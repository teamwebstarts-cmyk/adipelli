import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { demandService, type IDemandAnalytics } from '../../services/demand';
import { storeService } from '../../services/store';
import { streakService, type OwnerActivity } from '../../services/streak';
import { useSession } from '../../contexts/SessionContext';
import { Button } from '../../components/common/Button';
import { ShoppingCart, RefreshCw, Coffee, ChevronRight } from 'lucide-react';
import { UserRole } from '@adipeli/shared-types/src/user';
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
    const [selectedCity, setSelectedCity] = useState("");
    const [availableLocations, setAvailableLocations] = useState<{ pincode: string; city: string }[]>([]);
    const [isMobile, setIsMobile] = useState(false);
    const [streakActivity, setStreakActivity] = useState<OwnerActivity | null>(null);
    const { user } = useSession();
    const navigate = useNavigate();
    const isOwner = user?.role === UserRole.OWNER || user?.role === UserRole.STORE_MANAGER;

    // Derived state for unique cities
    const uniqueCities = React.useMemo(() => {
        const cities = new Set(availableLocations.map(l => l.city || l.pincode)); // Fallback to pincode if city missing
        return Array.from(cities).sort();
    }, [availableLocations]);

    useEffect(() => {
        loadData(true);
        fetchLocations();
        if (isOwner) {
            streakService.getOwnerActivity().then(setStreakActivity).catch(() => {});
        }
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const getPincodesForCity = (city: string) => {
        return availableLocations
            .filter(l => (l.city || l.pincode) === city)
            .map(l => l.pincode)
            .join(',');
    };

    const loadData = async (initial = false, cityOverride?: string) => {
        try {
            if (initial) setLoading(true);
            else setRefreshing(true);

            // Determine pincode(s) to send
            let queryPincode = "";
            const cityToUse = cityOverride !== undefined ? cityOverride : selectedCity;
            
            if (cityToUse) {
                queryPincode = getPincodesForCity(cityToUse);
            }

            const result = await demandService.getAnalytics(queryPincode);
            setData(result);
        } catch (error) {
            console.error('Failed to load demand analytics', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const fetchLocations = async () => {
        try {
            const { locations } = await storeService.getStoreLocations();
            setAvailableLocations(locations);
        } catch (error) {
            console.error('Failed to load store locations', error);
        }
    };

    // Memoized chart data to limit categories and prevent overflow
    const chartData = React.useMemo(() => {
        if (!data?.categoryBreakdown) return [];
        
        // Sort by value descending
        const sorted = [...data.categoryBreakdown].sort((a, b) => b.value - a.value);
        
        if (sorted.length <= 5) return sorted;

        const top5 = sorted.slice(0, 5);
        const othersValue = sorted.slice(5).reduce((sum, item) => sum + item.value, 0);

        if (othersValue > 0) {
            top5.push({ name: 'Others', value: othersValue });
        }
        
        return top5;
    }, [data]);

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
                <select
                    value={selectedCity}
                    onChange={(e) => {
                        const newVal = e.target.value;
                        setSelectedCity(newVal);
                        loadData(false, newVal);
                    }}
                    style={{
                        padding: '8px 12px',
                        border: '1px solid #D1D5DB',
                        borderRadius: '6px',
                        fontSize: '14px',
                        outline: 'none',
                        width: '200px',
                        backgroundColor: 'white',
                        cursor: 'pointer'
                    }}
                >
                    <option value="">All Cities</option>
                    {uniqueCities.map(city => (
                        <option key={city} value={city}>
                            {city}
                        </option>
                    ))}
                </select>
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

            {/* Streak Banner (Owner only) */}
            {isOwner && streakActivity && (streakActivity.stats.activeStreaks > 0 || streakActivity.stores.length > 0) && (
                <div
                    onClick={() => navigate('/streak/completions')}
                    style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '16px 20px', borderRadius: '12px', cursor: 'pointer',
                        background: 'linear-gradient(135deg, #166534, #15803d)',
                        color: '#fff', marginBottom: '20px',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <Coffee size={24} />
                        <div>
                            <div style={{ fontWeight: 600, fontSize: '15px' }}>
                                Coffee Streak Program
                            </div>
                            <div style={{ fontSize: '13px', opacity: 0.85 }}>
                                {streakActivity.stats.activeStreaks} active streak{streakActivity.stats.activeStreaks !== 1 ? 's' : ''}
                                {' · '}
                                {streakActivity.stats.completedRewards} reward{streakActivity.stats.completedRewards !== 1 ? 's' : ''} given
                            </div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 500 }}>
                        View Completions
                        <ChevronRight size={16} />
                    </div>
                </div>
            )}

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
                                    data={chartData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {chartData.map((_, index) => (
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
        </div>

    );
};

export default DemandAnalytics;


import React, { useState, useEffect, useMemo } from 'react';

import { campaignService } from '../../services/campaign';
import { Button } from '../../components/common/Button';
import { Select } from '../../components/common/Select';
import { MousePointer, Eye, DollarSign, Target, RefreshCw } from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    BarChart, Bar
} from 'recharts';
import styles from './AnalyticsDashboard.module.css';
import type { IAdCampaign } from '@adipeli/shared-types/src/adCampaign';
import SectionHeader from '../../components/Header/SectionHeader';
import { Loader } from '../../components/common/Loader';

// --- Mock Data Generator for Charts (since we only have totals in DB) ---
// Simulates distribution over the selected number of days
const generateTrendData = (campaigns: IAdCampaign[], days: number) => {
    const data = [];
    const now = new Date();

    // Calculate total metrics to distribute
    const totalImpressions = campaigns.reduce((sum, c) => sum + (c.metrics?.impressions || 0), 0);
    const totalClicks = campaigns.reduce((sum, c) => sum + (c.metrics?.clicks || 0), 0);

    for (let i = days - 1; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);

        // Random distribution logic to create a believable curve
        // Using seeded randomness based on date to keep it consistent on re-renders
        const seed = date.getDate() + date.getMonth() + campaigns.length;
        const factor = 1 + (Math.sin(seed) * 0.3);

        // Distribute totals roughly over the days
        const avgImp = totalImpressions / days;
        const avgClick = totalClicks / days;

        const imp = Math.floor(avgImp * factor);
        const clicks = Math.floor(avgClick * factor);

        data.push({
            name: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
            impressions: Math.max(0, imp),
            clicks: Math.max(0, clicks),
        });
    }
    return data;
};

const dateRangeOptions = [
    { value: '7', label: 'Last 7 Days' },
    { value: '15', label: 'Last 15 Days' },
    { value: '30', label: 'Last 30 Days' },
    { value: '90', label: 'Last 3 Months' },
];

const AnalyticsDashboard: React.FC = () => {
    const [campaigns, setCampaigns] = useState<IAdCampaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [dateRange, setDateRange] = useState('7');

    useEffect(() => {
        loadData(true);
    }, []);

    const loadData = async (initial = false) => {
        try {
            if (initial) setLoading(true);
            else setRefreshing(true);

            // Fetch all campaigns for this user
            const data = await campaignService.getAll();
            setCampaigns(data);
        } catch (error) {
            console.error('Failed to load analytics', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    // --- Metrics Aggregation ---
    const visibleCampaigns = useMemo(() => {
        // In a real app with historical data, we would filter by date.
        // For now, we still show all active campaigns, 
        // OR we could filter campaigns that were active within the last N days based on startAt/endAt
        // Let's filter by active window overlap to be closer to "correct".
        const days = parseInt(dateRange);
        const rangeStart = new Date();
        rangeStart.setDate(rangeStart.getDate() - days);

        return campaigns.filter(c => {
            if (!c.startAt) return true; // Include draft/unknowns? Maybe.
            const start = new Date(c.startAt);
            // If ends before range starts, exclude
            if (c.endAt && new Date(c.endAt) < rangeStart) return false;
            // If starts after now (future), exclude
            if (start > new Date()) return false;
            return true;
        });
    }, [campaigns, dateRange]);

    const metrics = useMemo(() => {
        const totalBudget = visibleCampaigns.reduce((sum, c) => sum + (c.budget || 0), 0);
        const totalImpressions = visibleCampaigns.reduce((sum, c) => sum + (c.metrics?.impressions || 0), 0);
        const totalClicks = visibleCampaigns.reduce((sum, c) => sum + (c.metrics?.clicks || 0), 0);
        const totalConversions = visibleCampaigns.reduce((sum, c) => sum + (c.metrics?.conversions || 0), 0);

        const ctr = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) : '0.00';
        const conversionRate = totalClicks > 0 ? ((totalConversions / totalClicks) * 100).toFixed(2) : '0.00';

        // Simulating spend based on clicks
        const estimatedSpend = totalClicks * 0.5;

        return {
            totalBudget,
            estimatedSpend,
            totalImpressions,
            totalClicks,
            totalConversions,
            ctr,
            conversionRate
        };
    }, [visibleCampaigns]);

    const chartData = useMemo(() => generateTrendData(visibleCampaigns, parseInt(dateRange)), [visibleCampaigns, dateRange]);

    const conversionData = useMemo(() => {
        // Top 5 campaigns by conversion
        return [...visibleCampaigns]
            .sort((a, b) => (b.metrics?.conversions || 0) - (a.metrics?.conversions || 0))
            .slice(0, 5)
            .map(c => ({
                name: c.name.length > 15 ? c.name.substring(0, 15) + '...' : c.name,
                conversions: c.metrics?.conversions || 0,
                clicks: c.metrics?.clicks || 0
            }));
    }, [visibleCampaigns]);

    if (loading) {
        return <Loader centered message="Loading analytics..." />;
    }

    return (

        <div className={styles.container} style={{ padding: 0, background: 'transparent', minHeight: 'auto' }}>
            <SectionHeader
                title="Ad Performance"
                breadcrumb="Dashboard / Performance"
            />

            <div className={styles.toolbar}>
                <div style={{ width: 180 }}>
                    <Select
                        label=""
                        name="dateRange"
                        value={dateRange}
                        options={dateRangeOptions}
                        onChange={(e) => setDateRange(e.target.value)}
                        fullWidth
                        style={{ marginBottom: 0 }}
                    />
                </div>
                <Button
                    variant="primary"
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
                {/* Total Spend */}
                <div className={styles.summaryCard}>
                    <div className={styles.cardIconWrapper} style={{ background: '#EEF2FF', color: '#4F46E5' }}>
                        <DollarSign size={20} />
                    </div>
                    <div className={styles.cardLabel}>Estimated Spend</div>
                    <div className={styles.cardValue}>${metrics.estimatedSpend.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                    <div className={styles.cardTrend}>
                        <span style={{ color: '#6B7280' }}>Calculated from interactions</span>
                    </div>
                </div>

                {/* Impressions */}
                <div className={styles.summaryCard}>
                    <div className={styles.cardIconWrapper} style={{ background: '#ECFDF5', color: '#10B981' }}>
                        <Eye size={20} />
                    </div>
                    <div className={styles.cardLabel}>Total Impressions</div>
                    <div className={styles.cardValue}>{metrics.totalImpressions.toLocaleString()}</div>
                    <div className={styles.cardTrend}>
                        <span style={{ color: '#6B7280' }}>Views across all ads</span>
                    </div>
                </div>

                {/* Clicks */}
                <div className={styles.summaryCard}>
                    <div className={styles.cardIconWrapper} style={{ background: '#EFF6FF', color: '#3B82F6' }}>
                        <MousePointer size={20} />
                    </div>
                    <div className={styles.cardLabel}>Total Clicks</div>
                    <div className={styles.cardValue}>{metrics.totalClicks.toLocaleString()}</div>
                    <div className={styles.cardTrend}>
                        <span className={styles.cardLabel}>CTR: </span>
                        <span style={{ fontWeight: 600, color: '#111827', marginLeft: 4 }}>{metrics.ctr}%</span>
                    </div>
                </div>

                {/* Conversions */}
                <div className={styles.summaryCard}>
                    <div className={styles.cardIconWrapper} style={{ background: '#FFF7ED', color: '#F97316' }}>
                        <Target size={20} />
                    </div>
                    <div className={styles.cardLabel}>Conversions</div>
                    <div className={styles.cardValue}>{metrics.totalConversions.toLocaleString()}</div>
                    <div className={styles.cardTrend}>
                        <span className={styles.cardLabel}>Conv. Rate: </span>
                        <span style={{ fontWeight: 600, color: '#111827', marginLeft: 4 }}>{metrics.conversionRate}%</span>
                    </div>
                </div>
            </div>

            {/* Charts Section */}
            <div className={styles.chartsGrid}>
                {/* Main Trend Chart */}
                <div className={styles.chartCard}>
                    <div className={styles.chartTitle}>Performance Trends (Last {dateRange} Days)</div>
                    <div style={{ width: '100%', height: 300, minWidth: 0 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorImp" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.2} />
                                        <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="colorClick" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                                        <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                                <YAxis stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                />
                                <Area type="monotone" dataKey="impressions" stroke="#4F46E5" fillOpacity={1} fill="url(#colorImp)" name="Impressions" strokeWidth={2} />
                                <Area type="monotone" dataKey="clicks" stroke="#10B981" fillOpacity={1} fill="url(#colorClick)" name="Clicks" strokeWidth={2} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Conversion Bar Chart */}
                <div className={styles.chartCard}>
                    <div className={styles.chartTitle}>Top Campaigns by Conversion</div>
                    <div style={{ width: '100%', height: 300, minWidth: 0 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={conversionData} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" width={100} fontSize={12} tickLine={false} axisLine={false} />
                                <Tooltip cursor={{ fill: '#F3F4F6' }} />
                                <Bar dataKey="conversions" fill="#F97316" radius={[0, 4, 4, 0]} name="Conversions" barSize={20} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnalyticsDashboard;

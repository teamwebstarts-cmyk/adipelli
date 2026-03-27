import React, { useEffect, useState } from 'react';
import { TrendingUp, Coffee, Award, AlertTriangle, RefreshCw } from 'lucide-react';
import SectionHeader from '../../components/Header/SectionHeader';
import { Loader } from '../../components/Loader/Loader';
import { streakService, type StreakAnalytics } from '../../services/streak';
import toast from 'react-hot-toast';

const StreakAnalyticsPage: React.FC = () => {
    const [analytics, setAnalytics] = useState<StreakAnalytics | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchAnalytics = async () => {
        try {
            setLoading(true);
            const data = await streakService.getAnalytics();
            setAnalytics(data);
        } catch (error) {
            toast.error('Failed to load streak analytics');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAnalytics();
    }, []);

    if (loading) {
        return <Loader message="Loading analytics..." centered />;
    }

    const stats = [
        {
            title: 'Active Streaks',
            value: analytics?.activeStreaks?.toLocaleString() || '0',
            description: 'Customers currently on a streak',
            icon: TrendingUp,
            color: '#3B82F6',
            bg: '#EFF6FF',
        },
        {
            title: 'Completed Streaks',
            value: analytics?.completionsToday?.toLocaleString() || '0',
            description: 'Awaiting reward claim',
            icon: Coffee,
            color: '#F97316',
            bg: '#FFF7ED',
        },
        {
            title: 'Total Redeemed',
            value: analytics?.totalRedeemed?.toLocaleString() || '0',
            description: 'Free coffees given',
            icon: Award,
            color: '#22C55E',
            bg: '#F0FDF4',
        },
        {
            title: 'Flagged Receipts',
            value: analytics?.flaggedReceipts?.toLocaleString() || '0',
            description: 'Pending manual review',
            icon: AlertTriangle,
            color: '#EF4444',
            bg: '#FEF2F2',
        },
    ];

    return (
        <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
            <SectionHeader title="Streak Analytics" breadcrumb="Loyalty Program / Analytics">
                <button
                    onClick={fetchAnalytics}
                    style={{
                        display: 'flex', alignItems: 'center', gap: '6px',
                        padding: '8px 16px', borderRadius: '8px',
                        border: '1px solid #e5e7eb', background: '#fff',
                        cursor: 'pointer', fontSize: '13px', fontWeight: 500, color: '#374151',
                    }}
                >
                    <RefreshCw size={14} />
                    Refresh
                </button>
            </SectionHeader>

            {/* Stats Grid */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '20px',
                marginTop: '24px',
            }}>
                {stats.map((stat, i) => (
                    <div key={i} style={{
                        background: '#fff',
                        borderRadius: '12px',
                        padding: '24px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                        border: '1px solid #f3f4f6',
                        position: 'relative',
                        overflow: 'hidden',
                    }}>
                        <div style={{
                            position: 'absolute', bottom: 0, left: 0, right: 0,
                            height: '3px', background: stat.color,
                        }} />
                        <div style={{
                            width: '40px', height: '40px', borderRadius: '10px',
                            background: stat.bg, color: stat.color,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            marginBottom: '16px',
                        }}>
                            <stat.icon size={20} />
                        </div>
                        <div style={{ fontSize: '28px', fontWeight: 700, color: '#111827', marginBottom: '4px' }}>
                            {stat.value}
                        </div>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: '#374151', marginBottom: '2px' }}>
                            {stat.title}
                        </div>
                        <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                            {stat.description}
                        </div>
                    </div>
                ))}
            </div>

            {/* Info Section */}
            <div style={{
                marginTop: '32px',
                background: '#fff',
                borderRadius: '12px',
                padding: '24px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                border: '1px solid #f3f4f6',
            }}>
                <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#111827', marginBottom: '12px' }}>
                    How Coffee Streak Works
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                    {[
                        { step: '1', text: 'Store owner enables Streak Plan in Cart-Sync' },
                        { step: '2', text: 'Customer buys coffee and scans receipt daily' },
                        { step: '3', text: '7 consecutive days at the SAME store' },
                        { step: '4', text: 'Owner confirms free coffee given in Cart-Sync' },
                    ].map((item) => (
                        <div key={item.step} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                            <div style={{
                                width: '28px', height: '28px', borderRadius: '50%',
                                background: '#166534', color: '#fff',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '13px', fontWeight: 700, flexShrink: 0,
                            }}>
                                {item.step}
                            </div>
                            <p style={{ fontSize: '13px', color: '#6b7280', margin: 0, paddingTop: '4px' }}>
                                {item.text}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default StreakAnalyticsPage;

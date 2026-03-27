import React, { useEffect, useState } from 'react';
import {
  ShoppingBag,
  Users,
  Package,
  ArrowUpRight,
  ArrowDownRight,
  Bell,
  TrendingUp,
  Coffee,
  Award,
  AlertTriangle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import SectionHeader from '../../components/Header/SectionHeader';
import { Loader } from '../../components/Loader/Loader';
import { dashboardService, type DashboardStats } from '../../services/dashboard';
import { streakService, type StreakAnalytics } from '../../services/streak';
import { Select } from '../../components/common/Select';
import styles from './Dashboard.module.css';

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [streakStats, setStreakStats] = useState<StreakAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Stores Added Chart Logic
  const [timeFilter, setTimeFilter] = useState('7d');
  const [chartData, setChartData] = useState<{ label: string, value: number, height: number }[]>([]);

  useEffect(() => {
    if (!stats?.stores) {
      setChartData([]); // Clear chart if no stats/stores
      return;
    }

    const now = new Date();
    const filterDate = new Date();

    switch (timeFilter) {
      case '7d': filterDate.setDate(now.getDate() - 7); break;
      case '14d': filterDate.setDate(now.getDate() - 14); break;
      case '1m': filterDate.setMonth(now.getMonth() - 1); break;
      case '3m': filterDate.setMonth(now.getMonth() - 3); break;
      case '1y': filterDate.setFullYear(now.getFullYear() - 1); break;
      case '3y': filterDate.setFullYear(now.getFullYear() - 3); break;
      default: filterDate.setDate(now.getDate() - 7);
    }

    const filteredStores = stats.stores.filter((s: any) => new Date(s.createdAt) >= filterDate);

    // Aggregate by date (or month for longer periods)
    const aggregated: Record<string, number> = {};
    const isLongPeriod = ['1y', '3y'].includes(timeFilter);

    filteredStores.forEach((s: any) => {
      const date = new Date(s.createdAt);
      const key = isLongPeriod
        ? date.toLocaleString('default', { month: 'short', year: '2-digit' }) // e.g. "Jan 24"
        : date.toLocaleDateString('default', { month: 'short', day: 'numeric' }); // e.g. "Jan 24"

      aggregated[key] = (aggregated[key] || 0) + 1;
    });

    const data = Object.entries(aggregated).map(([label, value]) => ({ label, value }));
    const sortedData = data.sort(() => 0); // Keep insertion order

    const maxChartVal = Math.max(...sortedData.map(d => d.value), 5);
    setChartData(sortedData.map(d => ({ ...d, height: (d.value / maxChartVal) * 100 })));

  }, [stats, timeFilter]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [data, streak] = await Promise.all([
          dashboardService.getStats(),
          streakService.getAnalytics().catch(() => null),
        ]);
        setStats(data);
        setStreakStats(streak);
      } catch (error) {
        console.error("Failed to fetch dashboard stats", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  interface StatCard {
    title: string;
    value: string;
    change: string;
    isPositive: boolean;
    icon: React.ElementType;
    color: string;
    onClick: () => void;
  }

  const statCards: StatCard[] = [
    {
      title: 'Total Stores',
      value: stats?.totalStores?.toLocaleString() || '0',
      change: `${stats?.pendingStores || 0} Pending`,
      isPositive: false, // Pending is neutral/actionable
      icon: Users,
      color: 'blue',
      onClick: () => navigate('/store/list')
    },
    {
      title: 'Active Stores',
      value: (stats?.stores?.filter((s: any) => (s.status === 'active' || s.status === 'ACTIVE') && s.verified)?.length || 0).toLocaleString(),
      change: 'Approved',
      isPositive: true,
      icon: ShoppingBag,
      color: 'green',
      onClick: () => navigate('/store/list')
    },
    {
      title: 'Store Applications',
      value: stats?.pendingStores?.toLocaleString() || '0',
      change: 'Action Required',
      isPositive: false,
      icon: Bell,
      color: 'orange',
      onClick: () => navigate('/store/approvals')
    },
    {
      title: 'Total Products',
      value: stats?.totalProducts?.toLocaleString() || '0',
      change: `${stats?.pendingProducts || 0} Pending`,
      isPositive: true, // Just a metric
      icon: Package,
      color: 'purple',
      onClick: () => navigate('/product/list')
    }
  ];

  if (loading) {
    return <Loader message="Loading dashboard..." centered />;
  }

  // Stores Added Chart Logic (Hooks moved to top)

  return (
    <div className={styles.page}>
      <SectionHeader
        title="Dashboard Overview"
        breadcrumb="Home / Dashboard"
      >
        {/* Search removed as requested */}
      </SectionHeader>

      {/* Stats Grid */}
      <div className={styles.statsGrid}>
        {statCards.map((stat, index) => (
          <div key={index} className={styles.statCard} onClick={stat.onClick} style={{ cursor: 'pointer' }}>
            <div className={styles.statHeader}>
              <div className={`${styles.iconWrapper} ${styles[stat.color]}`} style={{
                width: '36px', height: '36px', borderRadius: '8px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: stat.color === 'blue' ? '#EFF6FF' : stat.color === 'purple' ? '#F3E8FF' : stat.color === 'orange' ? '#FFF7ED' : '#F0FDF4',
                color: stat.color === 'blue' ? '#3B82F6' : stat.color === 'purple' ? '#A855F7' : stat.color === 'orange' ? '#F97316' : '#22C55E'
              }}>
                <stat.icon size={18} />
              </div>
              <div className={`${styles.changeBadge} ${stat.isPositive ? styles.positive : styles.negative}`} style={{
                display: 'flex', alignItems: 'center', gap: '3px', fontSize: '11px', fontWeight: 500,
                color: stat.isPositive ? '#16A34A' : '#EF4444',
                background: stat.isPositive ? '#DCFCE7' : '#FEE2E2',
                padding: '2px 6px', borderRadius: '12px'
              }}>
                {stat.isPositive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                {stat.change}
              </div>
            </div>
            <div className={styles.statValue} style={{ marginTop: '16px' }}>{stat.value}</div>
            <div className={styles.statLabel}>{stat.title}</div>
            <div className={styles.statAccent} style={{ background: stat.color === 'blue' ? '#3B82F6' : stat.color === 'purple' ? '#A855F7' : stat.color === 'orange' ? '#F97316' : '#22C55E' }} />
          </div>
        ))}
      </div>

      {/* Streak Analytics Widget */}
      {streakStats && (
        <div style={{ marginTop: '24px' }}>
          <div style={{ fontSize: '16px', fontWeight: 600, color: '#111827', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Coffee size={18} color="#166534" />
            Coffee Streak Program
          </div>
          <div className={styles.statsGrid}>
            {[
              { title: 'Active Streaks', value: streakStats.activeStreaks, icon: TrendingUp, color: 'blue', onClick: () => navigate('/streak/analytics') },
              { title: 'Pending Rewards', value: streakStats.completionsToday, icon: Coffee, color: 'orange', onClick: () => navigate('/streak/analytics') },
              { title: 'Total Redeemed', value: streakStats.totalRedeemed, icon: Award, color: 'green', onClick: () => navigate('/streak/analytics') },
              { title: 'Flagged Receipts', value: streakStats.flaggedReceipts, icon: AlertTriangle, color: 'purple', onClick: () => navigate('/streak/flagged') },
            ].map((stat, index) => (
              <div key={index} className={styles.statCard} onClick={stat.onClick} style={{ cursor: 'pointer' }}>
                <div className={styles.statHeader}>
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '8px',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: stat.color === 'blue' ? '#EFF6FF' : stat.color === 'purple' ? '#F3E8FF' : stat.color === 'orange' ? '#FFF7ED' : '#F0FDF4',
                    color: stat.color === 'blue' ? '#3B82F6' : stat.color === 'purple' ? '#A855F7' : stat.color === 'orange' ? '#F97316' : '#22C55E'
                  }}>
                    <stat.icon size={18} />
                  </div>
                </div>
                <div className={styles.statValue} style={{ marginTop: '16px' }}>{(stat.value || 0).toLocaleString()}</div>
                <div className={styles.statLabel}>{stat.title}</div>
                <div className={styles.statAccent} style={{ background: stat.color === 'blue' ? '#3B82F6' : stat.color === 'purple' ? '#A855F7' : stat.color === 'orange' ? '#F97316' : '#22C55E' }} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Content Grid (Charts) */}
      <div className={styles.contentGrid}>
        {/* Stores Added Chart */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <div className={styles.cardTitle}>Stores Added</div>
              <div className={styles.cardHint}>Distribution of new stores over time</div>
            </div>
            <div style={{ width: '150px' }}>
              <Select
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value)}
                options={[
                  { value: "7d", label: "Past 7 days" },
                  { value: "14d", label: "Past 14 days" },
                  { value: "1m", label: "Past 1 month" },
                  { value: "3m", label: "Past 3 months" },
                  { value: "1y", label: "Past 1 year" },
                  { value: "3y", label: "Past 3 years" }
                ]}
                style={{ marginBottom: 0 }}
              />
            </div>
          </div>

          <div className={styles.chartWrapper}>
            {/* Y-Axis */}
            <div className={styles.yAxis}>
              {[100, 75, 50, 25, 0].map((pct) => (
                <div key={pct} className={styles.yAxisTick}>
                  {Math.round((Math.max(...chartData.map(d => d.value), 5) * (pct / 100)))}
                </div>
              ))}
            </div>

            <div className={styles.chart}>
              {chartData.length > 0 ? (
                chartData.map((data, i) => (
                  <div key={i} className={styles.barGroup}>
                    <div className={styles.barContainer}>
                      <div className={styles.bar} style={{ height: `${data.height}%`, background: '#6366F1' }}>
                        <div className={styles.tooltip}>{data.value} Stores</div>
                      </div>
                    </div>
                    <div className={styles.barLabel} title={data.label}>{data.label}</div>
                  </div>
                ))
              ) : (
                <div style={{ display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>No data for selected period</div>
              )}
            </div>
          </div>
        </div>

        {/* Categories Summary (Pie Placeholder replacement) */}
        {/* Top Categories */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div className={styles.cardTitle}>Top Categories</div>
          </div>

          <div className={styles.categoryList}>
            {Object.entries(stats?.productsByCategory || {})
              .sort(([, a], [, b]) => b - a)
              .slice(0, 5) // Top 5
              .map(([name, count], index) => {
                const maxCount = Math.max(...Object.values(stats?.productsByCategory || {}));
                const percent = maxCount > 0 ? (count / maxCount) * 100 : 0;
                const colors = ['#6366F1', '#EC4899', '#8B5CF6', '#F59E0B', '#10B981'];

                return (
                  <div key={index} className={styles.categoryItem}>
                    <div className={styles.categoryInfo}>
                      <span className={styles.categoryName}>{name.replace(/_/g, ' ')}</span>
                      <span className={styles.categoryCount}>{count} items</span>
                    </div>
                    <div className={styles.categoryBarBg}>
                      <div
                        className={styles.categoryBarFill}
                        style={{ width: `${percent}%`, background: colors[index % colors.length] }}
                      />
                    </div>
                  </div>
                );
              })}

            {Object.keys(stats?.productsByCategory || {}).length === 0 && (
              <div style={{ color: '#94a3b8', fontSize: '12px', textAlign: 'center', padding: '20px' }}>No products found</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
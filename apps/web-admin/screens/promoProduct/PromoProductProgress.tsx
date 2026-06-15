import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, TrendingUp, Coins, Users, Wallet, BarChart3 } from 'lucide-react';
import {
  promoProductService,
  type AdminProgress,
  type AdminUserRow,
  type UserRowStatus,
} from '../../services/promoProduct';
import { formatDate } from '../../utils/date';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Table, type Column } from '../../components/common/Table';
import { Select } from '../../components/common/Select';
import { Pagination } from '../../components/common/Pagination';
import { Loader } from '../../components/Loader/Loader';
import styles from './PromoProductProgress.module.css';

type SortField = 'claimsUsed' | 'totalSpent' | 'lastEarnedAt';
type SortDir = 'asc' | 'desc';

const STATUS_OPTIONS: { value: UserRowStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'maxed_out', label: 'Maxed out' },
  { value: 'cooldown', label: 'In cooldown' },
  { value: 'not_started', label: 'Not started' },
];

const SORT_OPTIONS: { value: SortField; label: string }[] = [
  { value: 'claimsUsed', label: 'Claims used' },
  { value: 'totalSpent', label: 'Total spend' },
  { value: 'lastEarnedAt', label: 'Last earned' },
];

const STATUS_BADGE_VARIANT: Record<UserRowStatus, 'success' | 'warning' | 'danger' | 'info' | 'neutral'> = {
  active: 'success',
  maxed_out: 'warning',
  cooldown: 'info',
  not_started: 'neutral',
};

const STATUS_BADGE_LABEL: Record<UserRowStatus, string> = {
  active: 'Active',
  maxed_out: 'Maxed out',
  cooldown: 'Cooldown',
  not_started: 'Not started',
};

function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-US').format(n);
}

function formatUsd(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(n);
}

const BAR_BG = '#f1f5f9';
const BAR_FILL = '#FF5C00';
const BAR_FILL_HOVER = '#e65100';
const AXIS_LABEL = '#94a3b8';

type Metric = 'claims' | 'coinsDistributed' | 'spend';

const METRIC_OPTIONS: { value: Metric; label: string }[] = [
  { value: 'claims', label: 'Claims' },
  { value: 'coinsDistributed', label: 'Coins distributed' },
  { value: 'spend', label: 'Spend ($)' },
];

const TrendChart: React.FC<{
  trend: AdminProgress['trend'];
  metric: Metric;
  onMetricChange: (m: Metric) => void;
}> = ({ trend, metric, onMetricChange }) => {
  const [hover, setHover] = useState<{ idx: number; x: number; y: number } | null>(null);

  const max = useMemo(() => {
    const values = trend.map((t) => Number(t[metric] ?? 0));
    return Math.max(1, ...values);
  }, [trend, metric]);

  // Fixed 1000x200 viewBox; 30 bars * 30 wide + 4 gap = 1020. We compute
  // positions in viewBox units so the chart stays sharp at any size.
  const viewW = 1000;
  const viewH = 200;
  const padL = 44;
  const padR = 12;
  const padT = 16;
  const padB = 36;
  const innerW = viewW - padL - padR;
  const innerH = viewH - padT - padB;
  const barCount = trend.length;
  const slotW = barCount > 0 ? innerW / barCount : innerW;
  const barW = Math.max(2, slotW * 0.7);
  const barGap = slotW - barW;

  const valueLabel = (v: number) => {
    if (metric === 'spend') return formatUsd(v);
    if (metric === 'coinsDistributed') return `${formatNumber(v)} coins`;
    return `${formatNumber(v)} claim${v === 1 ? '' : 's'}`;
  };

  return (
    <div className={styles.chartCard}>
      <div className={styles.chartHeader}>
        <div>
          <div className={styles.chartTitle}>Last 30 days</div>
          <div className={styles.chartHint}>Daily totals bucketed by UTC date of last claim.</div>
        </div>
        <div style={{ width: 180 }}>
          <Select
            value={metric}
            onChange={(e) => onMetricChange(e.target.value as Metric)}
            options={METRIC_OPTIONS}
            fullWidth
          />
        </div>
      </div>
      <div className={styles.chartArea}>
        <svg
          className={styles.chartSvg}
          viewBox={`0 0 ${viewW} ${viewH}`}
          preserveAspectRatio="xMidYMid meet"
          onMouseLeave={() => setHover(null)}
        >
          {/* Y axis label */}
          <text className={styles.axisLabel} x={4} y={padT + 6}>
            {valueLabel(max)}
          </text>
          <text className={styles.axisLabel} x={4} y={padT + innerH}>
            0
          </text>

          {trend.map((t, i) => {
            const v = Number(t[metric] ?? 0);
            const ratio = v > 0 ? v / max : 0;
            const h = Math.max(1, ratio * innerH);
            const x = padL + i * slotW + barGap / 2;
            const y = padT + innerH - h;
            const isHover = hover?.idx === i;
            return (
              <g
                key={t.date}
                onMouseEnter={() => setHover({ idx: i, x, y })}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={x}
                  y={padT}
                  width={barW}
                  height={innerH}
                  fill={BAR_BG}
                  rx={2}
                />
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={h}
                  fill={isHover ? BAR_FILL_HOVER : BAR_FILL}
                  rx={2}
                />
                {/* Sparse x labels: every 5th day */}
                {i % 5 === 0 ? (
                  <text
                    className={styles.axisLabel}
                    x={x + barW / 2}
                    y={viewH - 8}
                    textAnchor="middle"
                    fill={AXIS_LABEL}
                  >
                    {t.date.slice(5)}
                  </text>
                ) : null}
              </g>
            );
          })}

          {hover && trend[hover.idx] ? (
            <g>
              <rect
                x={Math.min(viewW - 220, Math.max(8, hover.x - 60))}
                y={4}
                width={210}
                height={56}
                rx={6}
                fill="#1f2937"
                opacity={0.95}
              />
              <text x={Math.min(viewW - 212, Math.max(16, hover.x - 52))} y={22} fill="#fff" fontSize={11} fontWeight={600}>
                {trend[hover.idx].date}
              </text>
              <text x={Math.min(viewW - 212, Math.max(16, hover.x - 52))} y={38} fill="#f9fafb" fontSize={11}>
                {valueLabel(Number(trend[hover.idx][metric] ?? 0))}
              </text>
              <text x={Math.min(viewW - 212, Math.max(16, hover.x - 52))} y={52} fill="#cbd5e1" fontSize={10}>
                {formatNumber(trend[hover.idx].claims)} claim{trend[hover.idx].claims === 1 ? '' : 's'}
                {' · '}
                {formatNumber(trend[hover.idx].coinsDistributed)} coins
              </text>
            </g>
          ) : null}
        </svg>
      </div>
    </div>
  );
};

const KPI: React.FC<{
  icon: React.ReactNode;
  value: React.ReactNode;
  label: string;
  hint?: string;
}> = ({ icon, value, label, hint }) => (
  <div className={styles.kpiCard}>
    <div className={styles.kpiIcon}>{icon}</div>
    <div className={styles.kpiValue}>{value}</div>
    <div className={styles.kpiLabel}>{label}</div>
    {hint ? <div className={styles.kpiHint}>{hint}</div> : null}
  </div>
);

const PromoProductProgress: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [progress, setProgress] = useState<AdminProgress | null>(null);
  const [loadingProgress, setLoadingProgress] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [status, setStatus] = useState<UserRowStatus | 'all'>('all');
  const [sort, setSort] = useState<SortField>('claimsUsed');
  const [dir, setDir] = useState<SortDir>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [userRows, setUserRows] = useState<(AdminUserRow & { _id: string })[]>([]);
  const [total, setTotal] = useState(0);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const [metric, setMetric] = useState<Metric>('claims');

  const fetchProgress = useCallback(async () => {
    if (!id) return;
    setLoadingProgress(true);
    setError(null);
    try {
      const data = await promoProductService.getAdminProgress(id);
      setProgress(data);
    } catch (e: unknown) {
      let msg = 'Failed to load progress';
      if (e && typeof e === 'object' && 'response' in e) {
        const r = (e as { response?: { data?: { message?: string } } }).response;
        if (r?.data?.message) msg = r.data.message;
      } else if (e instanceof Error) {
        msg = e.message;
      }
      setError(msg);
      toast.error(msg);
    } finally {
      setLoadingProgress(false);
    }
  }, [id]);

  const fetchUsers = useCallback(async () => {
    if (!id) return;
    setLoadingUsers(true);
    try {
      const res = await promoProductService.getAdminUserProgress(id, {
        page,
        pageSize,
        status,
        sort,
        dir,
      });
      setUserRows(res.rows.map((r) => ({ ...r, _id: r.userId })));
      setTotal(res.total);
    } catch (e: unknown) {
      let msg = 'Failed to load user progress';
      if (e && typeof e === 'object' && 'response' in e) {
        const r = (e as { response?: { data?: { message?: string } } }).response;
        if (r?.data?.message) msg = r.data.message;
      }
      toast.error(msg);
      setUserRows([]);
      setTotal(0);
    } finally {
      setLoadingUsers(false);
    }
  }, [id, page, pageSize, status, sort, dir]);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    // Reset to page 1 whenever filters change.
    setPage(1);
  }, [status, sort, dir, pageSize]);

  const userColumns: Column<AdminUserRow & { _id: string }>[] = [
    {
      header: 'User',
      cell: (row) => (
        <div className={styles.userCell}>
          <span className={styles.userName}>{row.userName || row.userId}</span>
          {row.userEmail ? <span className={styles.userEmail}>{row.userEmail}</span> : null}
        </div>
      ),
    },
    { header: 'Claims used', cell: (row) => <span>{formatNumber(row.claimsUsed)}</span>, align: 'right' },
    { header: 'Total spend', cell: (row) => <span>{formatUsd(row.totalSpent)}</span>, align: 'right' },
    {
      header: 'Coin balance',
      cell: (row) => <span>{formatNumber(row.coinBalanceAfterLastClaim)}</span>,
      align: 'right',
    },
    { header: 'Last earned', cell: (row) => <span>{formatDate(row.lastEarnedAt)}</span> },
    {
      header: 'Status',
      cell: (row) => (
        <Badge variant={STATUS_BADGE_VARIANT[row.status]}>{STATUS_BADGE_LABEL[row.status]}</Badge>
      ),
    },
  ];

  const sortOptions = useMemo(
    () => SORT_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
    []
  );
  const sortDirOptions = useMemo(
    () => [
      { value: 'desc', label: 'Descending' },
      { value: 'asc', label: 'Ascending' },
    ],
    []
  );

  if (loadingProgress && !progress) {
    return <Loader message="Loading progress..." centered />;
  }

  if (error && !progress) {
    return (
      <div className={styles.page}>
        <SectionHeader title="Promo progress" breadcrumb="Promo management">
          <button
            type="button"
            className={styles.backLink}
            onClick={() => navigate('/promo-product/list')}
          >
            <ArrowLeft size={16} /> Back to list
          </button>
        </SectionHeader>
        <Card>
          <div className={styles.emptyState}>{error}</div>
        </Card>
      </div>
    );
  }

  if (!progress) {
    return null;
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className={styles.page}>
      <SectionHeader
        title={progress.title}
        breadcrumb="Promo management / Progress"
      >
        <button
          type="button"
          className={styles.backLink}
          onClick={() => navigate('/promo-product/list')}
        >
          <ArrowLeft size={16} /> Back to list
        </button>
      </SectionHeader>

      <div className={styles.metaRow}>
        <Badge variant={progress.status === 'active' ? 'success' : progress.status === 'paused' ? 'warning' : 'neutral'}>
          {progress.status}
        </Badge>
        <span className={styles.metaText}>
          Coin reward: <strong>{formatNumber(progress.coinReward)}</strong> · Max claims:{' '}
          <strong>{formatNumber(progress.maxClaims)}</strong> · Spend threshold:{' '}
          <strong>{formatUsd(progress.spendThreshold)}</strong> · Currency:{' '}
          <strong>{progress.currency}</strong>
        </span>
        <span className={styles.metaText}>
          Active: {formatDate(progress.startsAt)} → {formatDate(progress.endsAt)}
        </span>
      </div>

      <div className={styles.kpiGrid}>
        <KPI
          icon={<Users size={20} />}
          value={formatNumber(progress.kpis.usersWithAtLeastOneClaim)}
          label="Users with ≥1 claim"
          hint="Distinct users who have earned at least one claim"
        />
        <KPI
          icon={<Coins size={20} />}
          value={formatNumber(progress.kpis.totalCoinsDistributed)}
          label="Total coins distributed"
          hint="Sum of (claimsUsed × coinReward) across all users"
        />
        <KPI
          icon={<Wallet size={20} />}
          value={formatUsd(progress.kpis.totalSpendRecorded)}
          label="Total spend recorded"
          hint="Approximate, based on claims × threshold + residual"
        />
        <KPI
          icon={<TrendingUp size={20} />}
          value={progress.kpis.averageClaimsPerUser.toFixed(2)}
          label="Avg claims / user"
          hint={`${progress.kpis.cooldownActiveUsers} user${progress.kpis.cooldownActiveUsers === 1 ? '' : 's'} currently in cooldown`}
        />
        <KPI
          icon={<BarChart3 size={20} />}
          value={formatUsd(progress.kpis.averageSpendPerUser)}
          label="Avg spend / user"
          hint="Approximate"
        />
      </div>

      <Card>
        <TrendChart trend={progress.trend} metric={metric} onMetricChange={setMetric} />
      </Card>

      <Card title="Per-user progress" action={<span className={styles.totalCount}>{formatNumber(total)} user{total === 1 ? '' : 's'}</span>}>
        <div className={styles.filters}>
          <div style={{ width: 200 }}>
            <Select
              value={status}
              onChange={(e) => setStatus(e.target.value as UserRowStatus | 'all')}
              options={STATUS_OPTIONS}
              fullWidth
            />
          </div>
          <div style={{ width: 200 }}>
            <Select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortField)}
              options={sortOptions}
              fullWidth
            />
          </div>
          <div style={{ width: 180 }}>
            <Select
              value={dir}
              onChange={(e) => setDir(e.target.value as SortDir)}
              options={sortDirOptions}
              fullWidth
            />
          </div>
        </div>

        <Table<AdminUserRow & { _id: string }>
          data={userRows}
          columns={userColumns}
          isLoading={loadingUsers}
          getRowId={(row) => row.userId}
        />

        {total > 0 ? (
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
            totalItems={total}
            pageSize={pageSize}
            onPageSizeChange={(n) => setPageSize(n)}
          />
        ) : null}
      </Card>
    </div>
  );
};

export default PromoProductProgress;

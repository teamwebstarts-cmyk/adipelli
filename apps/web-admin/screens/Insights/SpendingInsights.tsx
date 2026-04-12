import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import SectionHeader from "../../components/Header/SectionHeader";
import { Loader } from "../../components/Loader/Loader";
import { Select } from "../../components/common/Select";
import {
  findCustomerSpendingInsightsService,
  type FindCustomerSpendingInsights,
} from "../../services/findCustomerSpendingInsights";
import styles from "./SpendingInsights.module.css";

function formatUsd(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(n);
}

const SpendingInsights: React.FC = () => {
  const [weeks, setWeeks] = useState("8");
  const [data, setData] = useState<FindCustomerSpendingInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const w = Number(weeks) || 8;
        const res = await findCustomerSpendingInsightsService.get(w);
        if (!cancelled) setData(res);
      } catch (e: unknown) {
        if (!cancelled) {
          let msg = "Failed to load insights";
          if (axios.isAxiosError(e)) {
            const d = e.response?.data as { message?: string } | undefined;
            msg = d?.message || e.message || msg;
          } else if (e instanceof Error) {
            msg = e.message;
          }
          setError(msg);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [weeks]);

  const chart = useMemo(() => {
    if (!data?.weekly?.length) return null;
    const values = data.weekly.map((w) => w.totalSpend);
    const maxSpend = Math.max(...values, 1);
    const w = 640;
    const h = 200;
    const padL = 44;
    const padR = 12;
    const padT = 16;
    const padB = 36;
    const innerW = w - padL - padR;
    const innerH = h - padT - padB;
    const n = data.weekly.length;
    const step = n > 1 ? innerW / (n - 1) : innerW;

    const points = data.weekly.map((row, i) => {
      const x = padL + i * step;
      const y = padT + innerH - (row.totalSpend / maxSpend) * innerH;
      return { x, y, row };
    });

    const lineD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const areaD =
      points.length > 0
        ? `${lineD} L ${points[points.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
        : "";

    return { w, h, points, lineD, areaD, maxSpend, padL, padT, innerH };
  }, [data]);

  const topMax = useMemo(() => {
    if (!data?.topLineItems?.length) return 1;
    return Math.max(...data.topLineItems.map((t) => t.spend), 1);
  }, [data]);

  if (loading) {
    return <Loader message="Loading spending insights..." centered />;
  }

  if (error) {
    return (
      <div className={styles.page}>
        <SectionHeader title="Spending Insights" breadcrumb="Home / Find customers / Spending insights" />
        <div className={styles.emptyState}>{error}</div>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const { summary, period, topLineItems } = data;

  return (
    <div className={styles.page}>
      <SectionHeader title="Spending Insights" breadcrumb="Home / Find customers / Spending insights">
        <div style={{ width: 160 }}>
          <Select
            value={weeks}
            onChange={(e) => setWeeks(e.target.value)}
            options={[
              { value: "4", label: "Last 4 weeks" },
              { value: "8", label: "Last 8 weeks" },
              { value: "12", label: "Last 12 weeks" },
              { value: "26", label: "Last 26 weeks" },
            ]}
            style={{ marginBottom: 0 }}
          />
        </div>
      </SectionHeader>

      <p className={styles.cardHint} style={{ marginBottom: 20, maxWidth: 720 }}>
        Receipt scans from the Find app rewards flow (digital receipts). Totals use each receipt’s grand total; line-item
        rankings come from OCR names on those receipts. Range: {period.rangeStart} → {period.rangeEnd} (UTC dates).
      </p>

      <div className={styles.summaryGrid}>
        <div className={styles.summaryCard}>
          <div className={styles.summaryValue}>{formatUsd(summary.totalSpend)}</div>
          <div className={styles.summaryLabel}>Total receipt spend</div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryValue}>{summary.receiptCount.toLocaleString()}</div>
          <div className={styles.summaryLabel}>Receipts scanned</div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryValue}>{summary.uniqueCustomers.toLocaleString()}</div>
          <div className={styles.summaryLabel}>Active customers</div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryValue}>{formatUsd(summary.avgReceipt)}</div>
          <div className={styles.summaryLabel}>Avg. receipt total</div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryValue}>{formatUsd(summary.avgSpendPerActiveCustomer)}</div>
          <div className={styles.summaryLabel}>Avg. spend / customer</div>
        </div>
      </div>

      <div className={styles.contentGrid}>
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <div className={styles.cardTitle}>Weekly spending</div>
              <div className={styles.cardHint}>Contiguous 7-day buckets from the start of the selected range.</div>
            </div>
          </div>

          {chart && summary.receiptCount > 0 ? (
            <>
              <div className={styles.chartArea}>
                <svg className={styles.chartSvg} viewBox={`0 0 ${chart.w} ${chart.h}`} preserveAspectRatio="xMidYMid meet">
                  <defs>
                    <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.5" />
                      <stop offset="100%" stopColor="#14b8a6" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <text className={styles.axisLabel} x={4} y={chart.padT + 6}>
                    {formatUsd(chart.maxSpend)}
                  </text>
                  <text className={styles.axisLabel} x={4} y={chart.padT + chart.innerH}>
                    $0
                  </text>
                  <path className={styles.areaPath} d={chart.areaD} />
                  <path className={styles.linePath} d={chart.lineD} />
                  {chart.points.map((p, i) => (
                    <circle key={i} className={styles.dot} cx={p.x} cy={p.y} r={4} />
                  ))}
                  {chart.points.map((p, i) => (
                    <text
                      key={`l-${i}`}
                      className={styles.axisLabel}
                      x={p.x}
                      y={chart.h - 8}
                      textAnchor="middle"
                    >
                      {p.row.weekLabel}
                    </text>
                  ))}
                </svg>
              </div>
              <div className={styles.legendRow}>
                <span className={styles.legendSwatch} />
                <span>Sum of receipt grand totals per week</span>
              </div>
            </>
          ) : (
            <div className={styles.emptyState}>No rewards receipts in this period yet.</div>
          )}
        </div>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <div className={styles.cardTitle}>Top line items</div>
              <div className={styles.cardHint}>Aggregated from receipt line names (OCR). Useful for category-style signals.</div>
            </div>
          </div>

          {topLineItems.length === 0 ? (
            <div className={styles.emptyState}>No line items to show.</div>
          ) : (
            <div className={styles.barRow}>
              {topLineItems.map((item, index) => {
                const pct = (item.spend / topMax) * 100;
                return (
                  <div key={`${item.name}-${index}`} className={styles.barItem}>
                    <div className={styles.barTop}>
                      <span className={styles.barName} title={item.name}>
                        {item.name}
                      </span>
                      <span className={styles.barMeta}>
                        {formatUsd(item.spend)} · {item.lines} line{item.lines === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className={styles.barBg}>
                      <div className={styles.barFill} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SpendingInsights;

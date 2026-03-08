import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, ScrollView } from 'react-native';
import Svg, {
  Path,
  Circle,
  Line,
  Defs,
  LinearGradient,
  Stop,
  G,
  Text as SvgText,
} from 'react-native-svg';
import { ChevronDown, ShoppingCart, BarChart3 } from 'lucide-react-native';
import { IPurchase } from '@adipeli/shared-types/src/purchase';

const MIN_YEAR = 2026;
const X_LABEL_MIN_WIDTH = 44;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = Math.min(SCREEN_WIDTH - 72, 320);
const CHART_HEIGHT = 200;
const PAD_LEFT = 38;
const PAD_RIGHT = 12;
const PAD_TOP = 16;
const PAD_BOTTOM = 32;
const PLOT_W = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_H = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;
const Y_TICKS = 4;

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_MS = 24 * 60 * 60 * 1000;

type Period = 'week' | 'month' | 'year';
type ChartPoint = { date: string; label: string; count: number };

function toDateKey(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getMonthKey(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

// Smooth bezier curve through points (cubic S-curve per segment)
const smoothCurvePath = (pts: { x: number; y: number }[]): string => {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x},${pts[0].y}`;
  let d = `M ${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const cpx = (prev.x + curr.x) / 2;
    d += ` C ${cpx},${prev.y} ${cpx},${curr.y} ${curr.x},${curr.y}`;
  }
  return d;
};

const getNiceTicks = (maxVal: number, count: number): number[] => {
  if (maxVal <= 0) return Array.from({ length: count + 1 }, (_, i) => i);
  const step = Math.ceil(maxVal / count);
  return Array.from({ length: count + 1 }, (_, i) => i * step);
};

interface PurchaseHistoryChartProps {
  purchases: IPurchase[];
}

export const PurchaseHistoryChart: React.FC<PurchaseHistoryChartProps> = ({ purchases }) => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const defaultYear = currentYear >= MIN_YEAR ? currentYear : MIN_YEAR;

  const [period, setPeriod] = useState<Period>('week');
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(defaultYear);
  const [monthDropdownOpen, setMonthDropdownOpen] = useState(false);
  const [yearDropdownOpen, setYearDropdownOpen] = useState(false);

  const years = useMemo(() => {
    const end = Math.max(currentYear, MIN_YEAR);
    return Array.from({ length: end - MIN_YEAR + 1 }, (_, i) => MIN_YEAR + i);
  }, [currentYear]);

  const data = useMemo((): ChartPoint[] => {
    const weekDayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    if (period === 'week') {
      const endDate = new Date(now);
      endDate.setUTCHours(23, 59, 59, 999);
      const startDate = new Date(endDate.getTime() - 6 * DAY_MS);
      startDate.setUTCHours(0, 0, 0, 0);
      const points: ChartPoint[] = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(startDate.getTime() + i * DAY_MS);
        const key = toDateKey(d);
        const count = purchases.filter((p) => {
          const created = new Date(p.createdAt || 0);
          return toDateKey(created) === key;
        }).length;
        const dayName = weekDayNames[d.getUTCDay()];
        points.push({ date: key, label: i === 0 ? `${dayName} ${d.getUTCDate()}` : dayName, count });
      }
      return points;
    }

    if (period === 'month') {
      // Use in-month date ranges only (1-7, 8-14, 15-21, 22-28, 29-31) so we never include previous month
      const lastDay = new Date(Date.UTC(selectedYear, selectedMonth, 0)).getUTCDate();
      const ranges: { start: number; end: number }[] = [
        { start: 1, end: 7 },
        { start: 8, end: 14 },
        { start: 15, end: 21 },
        { start: 22, end: 28 },
      ];
      if (lastDay >= 29) {
        ranges.push({ start: 29, end: lastDay });
      }
      const points: ChartPoint[] = [];
      ranges.forEach(({ start, end }) => {
        const endInMonth = Math.min(end, lastDay);
        if (start > lastDay) return;
        const monthStart = new Date(Date.UTC(selectedYear, selectedMonth - 1, start, 0, 0, 0, 0));
        const monthEnd = new Date(Date.UTC(selectedYear, selectedMonth - 1, endInMonth, 23, 59, 59, 999));
        const count = purchases.filter((p) => {
          const created = new Date(p.createdAt || 0).getTime();
          return created >= monthStart.getTime() && created <= monthEnd.getTime();
        }).length;
        const label = endInMonth === lastDay && start === 29 ? `${start}-${lastDay}` : `${start}-${endInMonth}`;
        const dateKey = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(start).padStart(2, '0')}`;
        points.push({ date: dateKey, label, count });
      });
      return points;
    }

    // year
    const points: ChartPoint[] = [];
    for (let m = 1; m <= 12; m++) {
      const key = `${selectedYear}-${String(m).padStart(2, '0')}`;
      const count = purchases.filter((p) => {
        const created = new Date(p.createdAt || 0);
        return getMonthKey(created) === key;
      }).length;
      points.push({ date: key, label: MONTH_NAMES[m - 1], count });
    }
    return points;
  }, [purchases, period, selectedMonth, selectedYear, now]);

  const maxCount = useMemo(() => Math.max(1, ...data.map((d) => d.count)), [data]);
  const yTicks = useMemo(() => getNiceTicks(maxCount, Y_TICKS), [maxCount]);
  const maxTick = yTicks[yTicks.length - 1];

  const scaleY = (c: number) => PAD_TOP + PLOT_H - (c / maxTick) * PLOT_H;
  const scaleX = (i: number) => PAD_LEFT + (i / Math.max(1, data.length - 1)) * PLOT_W;

  const points = useMemo(
    () => data.map((d, i) => ({ x: scaleX(i), y: scaleY(d.count) })),
    [data, maxTick],
  );

  const linePath = useMemo(() => smoothCurvePath(points), [points]);

  const fillPath = useMemo(() => {
    if (points.length === 0) return '';
    const bottomY = scaleY(0);
    return `${linePath} L ${points[points.length - 1].x},${bottomY} L ${points[0].x},${bottomY} Z`;
  }, [linePath, points]);

  const totalInView = data.reduce((sum, d) => sum + d.count, 0);
  const hasAnyData = totalInView > 0;

  const periodUnit = period === 'week' ? 'days' : period === 'month' ? 'weeks' : 'months';
  const periodLabel =
    period === 'week'
      ? 'Last 7 days'
      : period === 'month'
      ? `${MONTH_NAMES[selectedMonth - 1]} ${selectedYear}`
      : `Year ${selectedYear}`;

  return (
    <View style={styles.wrapper}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerIconWrap}>
          <ShoppingCart size={15} color="#166534" />
        </View>
        <View>
          <Text style={styles.sectionTitle}>Purchase History</Text>
          <Text style={styles.periodLabel}>{periodLabel}</Text>
        </View>
      </View>

      {/* Period Tabs */}
      <View style={styles.tabs}>
        {(['week', 'month', 'year'] as const).map((p) => (
          <TouchableOpacity
            key={p}
            style={[styles.tab, period === p && styles.tabActive]}
            onPress={() => setPeriod(p)}
          >
            <Text style={[styles.tabText, period === p && styles.tabTextActive]}>
              {p === 'week' ? 'Past 7 days' : p.charAt(0).toUpperCase() + p.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Date Filters */}
      {(period === 'month' || period === 'year') && (
        <View style={styles.dropdownRow}>
          {period === 'month' && (
            <View style={styles.dropdownWrap}>
              <Text style={styles.dropdownLabel}>Month</Text>
              <TouchableOpacity
                style={styles.dropdown}
                onPress={() => {
                  setMonthDropdownOpen(!monthDropdownOpen);
                  setYearDropdownOpen(false);
                }}
              >
                <Text style={styles.dropdownText}>{MONTH_NAMES[selectedMonth - 1]}</Text>
                <ChevronDown size={15} color="#9CA3AF" />
              </TouchableOpacity>
              {monthDropdownOpen && (
                <View style={styles.dropdownPanel}>
                  <ScrollView
                    style={styles.dropdownScroll}
                    nestedScrollEnabled
                    showsVerticalScrollIndicator
                    keyboardShouldPersistTaps="handled"
                  >
                    {MONTH_NAMES.map((name, i) => (
                      <TouchableOpacity
                        key={name}
                        style={[
                          styles.dropdownOption,
                          selectedMonth === i + 1 && styles.dropdownOptionSelected,
                        ]}
                        onPress={() => {
                          setSelectedMonth(i + 1);
                          setMonthDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownOptionText,
                            selectedMonth === i + 1 && styles.dropdownOptionTextSelected,
                          ]}
                        >
                          {name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>
          )}
          <View style={styles.dropdownWrap}>
            <Text style={styles.dropdownLabel}>Year</Text>
            <TouchableOpacity
              style={styles.dropdown}
              onPress={() => {
                setYearDropdownOpen(!yearDropdownOpen);
                setMonthDropdownOpen(false);
              }}
            >
              <Text style={styles.dropdownText}>{selectedYear}</Text>
              <ChevronDown size={15} color="#9CA3AF" />
            </TouchableOpacity>
            {yearDropdownOpen && (
              <View style={styles.dropdownPanel}>
                <ScrollView
                  style={styles.dropdownScroll}
                  nestedScrollEnabled
                  showsVerticalScrollIndicator
                  keyboardShouldPersistTaps="handled"
                >
                  {years.map((y) => (
                    <TouchableOpacity
                      key={y}
                      style={[
                        styles.dropdownOption,
                        selectedYear === y && styles.dropdownOptionSelected,
                      ]}
                      onPress={() => {
                        setSelectedYear(y);
                        setYearDropdownOpen(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.dropdownOptionText,
                          selectedYear === y && styles.dropdownOptionTextSelected,
                        ]}
                      >
                        {y}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Empty state */}
      {!hasAnyData ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconWrap}>
            <BarChart3 size={32} color="#166534" />
          </View>
          <Text style={styles.emptyTitle}>No purchases this period</Text>
          <Text style={styles.emptySubtitle}>
            Purchase activity will appear here as a chart once orders are placed during this period.
          </Text>
          <View style={styles.emptyStatRow}>
            <View style={styles.emptyStatChip}>
              <Text style={styles.emptyStatLabel}>{data.length} {periodUnit}</Text>
              <Text style={styles.emptyStatSub}>tracked</Text>
            </View>
            <View style={styles.emptyStatDivider} />
            <View style={styles.emptyStatChip}>
              <Text style={styles.emptyStatLabel}>0</Text>
              <Text style={styles.emptyStatSub}>purchases</Text>
            </View>
          </View>
        </View>
      ) : (
        <>
          {/* Summary chip */}
          <View style={styles.summaryRow}>
            <View style={styles.summaryChip}>
              <Text style={styles.summaryCount}>{totalInView}</Text>
              <Text style={styles.summaryLabel}>
                {totalInView === 1 ? 'purchase' : 'purchases'} · {data.length} {periodUnit}
              </Text>
            </View>
          </View>

          {/* Chart */}
          <View style={styles.chartContainer}>
            <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
              <Defs>
                <LinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#166534" stopOpacity="0.15" />
                  <Stop offset="1" stopColor="#166534" stopOpacity="0.01" />
                </LinearGradient>
              </Defs>

              {/* Y-axis grid lines + labels */}
              {yTicks.map((tick) => {
                const y = scaleY(tick);
                return (
                  <G key={tick}>
                    <Line
                      x1={PAD_LEFT}
                      y1={y}
                      x2={PAD_LEFT + PLOT_W}
                      y2={y}
                      stroke={tick === 0 ? '#D1D5DB' : '#F3F4F6'}
                      strokeWidth={tick === 0 ? 1.5 : 1}
                      strokeDasharray={tick === 0 ? undefined : '4,3'}
                    />
                    <SvgText
                      x={PAD_LEFT - 6}
                      y={y + 4}
                      fontSize={9}
                      fill="#9CA3AF"
                      textAnchor="end"
                      fontWeight="500"
                    >
                      {tick}
                    </SvgText>
                  </G>
                );
              })}

              {/* Gradient fill */}
              <Path d={fillPath} fill="url(#areaGrad)" />

              {/* Line */}
              <Path
                d={linePath}
                stroke="#166534"
                strokeWidth={2.5}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Data points */}
              {data.map((d, i) => (
                <G key={`${d.date}-${i}`}>
                  <Circle cx={points[i].x} cy={points[i].y} r={7} fill="#166534" opacity={0.12} />
                  <Circle
                    cx={points[i].x}
                    cy={points[i].y}
                    r={3.5}
                    fill="#166534"
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                </G>
              ))}
            </Svg>

            {/* X-axis labels */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.xLabelsScroll}
              contentContainerStyle={[
                styles.xLabelsScrollContent,
                { width: Math.max(CHART_WIDTH, PAD_LEFT + data.length * X_LABEL_MIN_WIDTH + PAD_RIGHT) },
              ]}
            >
              {data.map((d, i) => (
                <Text
                  key={`${d.date}-${i}`}
                  style={[styles.xLabel, { width: X_LABEL_MIN_WIDTH }]}
                  numberOfLines={1}
                >
                  {d.label}
                </Text>
              ))}
            </ScrollView>
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 4,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  headerIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#D1FAE5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  periodLabel: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '500',
    marginTop: 1,
  },

  // Tabs
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 3,
    marginBottom: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  tabTextActive: {
    color: '#166534',
  },

  // Dropdowns
  dropdownRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  dropdownWrap: {
    flex: 1,
    position: 'relative',
  },
  dropdownLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    marginBottom: 5,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  dropdownText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  dropdownPanel: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '100%',
    marginTop: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    maxHeight: 220,
    minHeight: 120,
    zIndex: 10,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    overflow: 'hidden',
  },
  dropdownScroll: {
    maxHeight: 216,
  },
  dropdownOption: {
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  dropdownOptionSelected: {
    backgroundColor: '#F0FDF4',
  },
  dropdownOptionText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  dropdownOptionTextSelected: {
    color: '#166534',
    fontWeight: '700',
  },

  // Summary
  summaryRow: {
    marginBottom: 12,
  },
  summaryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#F0FDF4',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#D1FAE5',
  },
  summaryCount: {
    fontSize: 14,
    fontWeight: '700',
    color: '#166534',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },

  // Chart
  chartContainer: {
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    paddingTop: 8,
    paddingBottom: 4,
  },
  xLabelsScroll: {
    marginTop: 2,
    maxWidth: CHART_WIDTH,
  },
  xLabelsScrollContent: {
    flexDirection: 'row',
    paddingLeft: PAD_LEFT,
    paddingRight: PAD_RIGHT,
  },
  xLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    fontWeight: '500',
    textAlign: 'center',
  },

  // Empty state
  emptyState: {
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 6,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#D1FAE5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#374151',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 240,
    marginTop: 2,
  },
  emptyStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  emptyStatChip: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  emptyStatLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#374151',
  },
  emptyStatSub: {
    fontSize: 10,
    color: '#9CA3AF',
    fontWeight: '500',
    marginTop: 1,
  },
  emptyStatDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#E5E7EB',
  },
});

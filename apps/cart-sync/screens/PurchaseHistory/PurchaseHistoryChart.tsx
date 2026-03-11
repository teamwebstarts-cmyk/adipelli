import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, ScrollView, Modal } from 'react-native';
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
import { Ionicons } from '@expo/vector-icons';
import { ShoppingCart, BarChart3 } from 'lucide-react-native';
import { IPurchase } from '@adipeli/shared-types/src/purchase';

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

const MONTH_NAMES_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_NAMES_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function daysInMonth(month: number, year: number) { return new Date(year, month, 0).getDate(); }

function formatChartDate(date: Date) {
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export const PurchaseHistoryChart: React.FC<PurchaseHistoryChartProps> = ({ purchases }) => {
  const now = new Date();
  const currentYear = now.getFullYear();

  // Default ranges per period
  const getDefaultRange = (p: Period): [Date, Date] => {
    if (p === 'week') {
      const end = new Date(now); end.setHours(23, 59, 59, 999);
      const start = new Date(now.getTime() - 6 * DAY_MS); start.setHours(0, 0, 0, 0);
      return [start, end];
    }
    if (p === 'month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      const end = new Date(now); end.setHours(23, 59, 59, 999);
      return [start, end];
    }
    // year
    const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    const end = new Date(now); end.setHours(23, 59, 59, 999);
    return [start, end];
  };

  const [period, setPeriod] = useState<Period>('week');
  const [chartStart, setChartStart] = useState<Date>(() => getDefaultRange('week')[0]);
  const [chartEnd, setChartEnd] = useState<Date>(() => getDefaultRange('week')[1]);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [pickingFor, setPickingFor] = useState<'start' | 'end'>('start');
  const [pickerDay, setPickerDay] = useState(now.getDate());
  const [pickerMonth, setPickerMonth] = useState(now.getMonth() + 1);
  const [pickerYear, setPickerYear] = useState(currentYear);

  const availableYears = useMemo(() => {
    const years = new Set<number>();
    years.add(currentYear);
    purchases.forEach(p => years.add(new Date(p.createdAt || 0).getFullYear()));
    return Array.from(years).sort((a, b) => b - a);
  }, [purchases, currentYear]);

  const handleSetPeriod = (p: Period) => {
    setPeriod(p);
    const [s, e] = getDefaultRange(p);
    setChartStart(s);
    setChartEnd(e);
  };

  const openChartDatePicker = (which: 'start' | 'end') => {
    const date = which === 'start' ? chartStart : chartEnd;
    setPickerDay(date.getDate());
    setPickerMonth(date.getMonth() + 1);
    setPickerYear(date.getFullYear());
    setPickingFor(which);
    setDatePickerVisible(true);
  };

  const confirmChartDatePicker = () => {
    const safeDay = Math.min(pickerDay, daysInMonth(pickerMonth, pickerYear));
    if (pickingFor === 'start') {
      const d = new Date(pickerYear, pickerMonth - 1, safeDay, 0, 0, 0, 0);
      setChartStart(d);
      if (d.getTime() > chartEnd.getTime()) setChartEnd(new Date(pickerYear, pickerMonth - 1, safeDay, 23, 59, 59, 999));
    } else {
      const d = new Date(pickerYear, pickerMonth - 1, safeDay, 23, 59, 59, 999);
      setChartEnd(d);
      if (d.getTime() < chartStart.getTime()) setChartStart(new Date(pickerYear, pickerMonth - 1, safeDay, 0, 0, 0, 0));
    }
    setDatePickerVisible(false);
  };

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
      // Daily points within selected date range
      const startMs = chartStart.getTime();
      const endMs = chartEnd.getTime();
      const points: ChartPoint[] = [];
      let cur = new Date(chartStart); cur.setHours(0, 0, 0, 0);
      while (cur.getTime() <= endMs) {
        const key = toDateKey(cur);
        const dayEnd = new Date(cur); dayEnd.setHours(23, 59, 59, 999);
        const count = purchases.filter((p) => {
          const t = new Date(p.createdAt || 0).getTime();
          return t >= cur.getTime() && t <= dayEnd.getTime();
        }).length;
        const dayName = weekDayNames[cur.getDay()];
        points.push({ date: key, label: `${dayName} ${cur.getDate()}`, count });
        cur = new Date(cur.getTime() + DAY_MS);
        if (points.length > 62) break; // cap at 62 days
      }
      return points;
    }

    // year — monthly aggregates within selected date range
    const points: ChartPoint[] = [];
    const startYear = chartStart.getFullYear();
    const startMonthIdx = chartStart.getMonth();
    const endYear = chartEnd.getFullYear();
    const endMonthIdx = chartEnd.getMonth();
    let y = startYear;
    let m = startMonthIdx;
    while (y < endYear || (y === endYear && m <= endMonthIdx)) {
      const monthStart = new Date(y, m, 1, 0, 0, 0, 0);
      const monthEnd = new Date(y, m + 1, 0, 23, 59, 59, 999);
      const rangeStart = Math.max(monthStart.getTime(), chartStart.getTime());
      const rangeEnd = Math.min(monthEnd.getTime(), chartEnd.getTime());
      const count = purchases.filter((p) => {
        const t = new Date(p.createdAt || 0).getTime();
        return t >= rangeStart && t <= rangeEnd;
      }).length;
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      points.push({ date: key, label: MONTH_NAMES_SHORT[m], count });
      m++;
      if (m > 11) { m = 0; y++; }
    }
    return points;
  }, [purchases, period, chartStart, chartEnd, now]);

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

  const periodUnit = period === 'week' ? 'days' : period === 'month' ? 'days' : 'months';
  const periodLabel =
    period === 'week'
      ? 'Last 7 days'
      : `${formatChartDate(chartStart)} – ${formatChartDate(chartEnd)}`;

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
            onPress={() => handleSetPeriod(p)}
          >
            <Text style={[styles.tabText, period === p && styles.tabTextActive]}>
              {p === 'week' ? 'Past 7 days' : p.charAt(0).toUpperCase() + p.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Date Range Picker (for month / year tabs) */}
      {(period === 'month' || period === 'year') && (
        <View style={styles.dateRangeRow}>
          <TouchableOpacity style={styles.dateRangeField} onPress={() => openChartDatePicker('start')}>
            <Text style={styles.dateRangeLabel}>FROM</Text>
            <View style={styles.dateRangeValueRow}>
              <Text style={styles.dateRangeText}>{formatChartDate(chartStart)}</Text>
            </View>
            <Ionicons name="calendar-outline" size={14} color="#9CA3AF" />
          </TouchableOpacity>
          <View style={styles.dateRangeSep}>
            <Text style={styles.dateRangeSepText}>—</Text>
          </View>
          <TouchableOpacity style={styles.dateRangeField} onPress={() => openChartDatePicker('end')}>
            <Text style={styles.dateRangeLabel}>TO</Text>
            <View style={styles.dateRangeValueRow}>
              <Text style={styles.dateRangeText}>{formatChartDate(chartEnd)}</Text>
            </View>
            <Ionicons name="calendar-outline" size={14} color="#9CA3AF" />
          </TouchableOpacity>
        </View>
      )}

      {/* Chart Date Picker Modal */}
      <Modal visible={datePickerVisible} transparent animationType="fade">
        <TouchableOpacity style={styles.pickerOverlay} activeOpacity={1} onPress={() => setDatePickerVisible(false)}>
          <TouchableOpacity style={styles.pickerContent} activeOpacity={1} onPress={() => {}}>
            <Text style={styles.pickerTitle}>
              {pickingFor === 'start' ? 'Select Start Date' : 'Select End Date'}
            </Text>
            <View style={{ flexDirection: 'row', gap: 6, marginBottom: 16 }}>
              {/* Day */}
              <View style={{ flex: 1 }}>
                <Text style={[styles.pickerColLabel]}>DAY</Text>
                <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false}>
                  {Array.from({ length: daysInMonth(pickerMonth, pickerYear) }, (_, i) => i + 1).map(d => (
                    <TouchableOpacity
                      key={d}
                      style={[styles.pickerOption, pickerDay === d && styles.pickerOptionActive]}
                      onPress={() => setPickerDay(d)}
                    >
                      <Text style={[styles.pickerOptionText, pickerDay === d && styles.pickerOptionTextActive]}>
                        {String(d).padStart(2, '0')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
              {/* Month */}
              <View style={{ flex: 2 }}>
                <Text style={[styles.pickerColLabel]}>MONTH</Text>
                <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false}>
                  {MONTH_NAMES_FULL.map((name, i) => (
                    <TouchableOpacity
                      key={i}
                      style={[styles.pickerOption, pickerMonth === i + 1 && styles.pickerOptionActive]}
                      onPress={() => {
                        const nm = i + 1;
                        setPickerMonth(nm);
                        const max = daysInMonth(nm, pickerYear);
                        if (pickerDay > max) setPickerDay(max);
                      }}
                    >
                      <Text style={[styles.pickerOptionText, pickerMonth === i + 1 && styles.pickerOptionTextActive]}>{name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
              {/* Year */}
              <View style={{ flex: 1 }}>
                <Text style={[styles.pickerColLabel]}>YEAR</Text>
                <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false}>
                  {availableYears.map(y => (
                    <TouchableOpacity
                      key={y}
                      style={[styles.pickerOption, pickerYear === y && styles.pickerOptionActive]}
                      onPress={() => {
                        setPickerYear(y);
                        const max = daysInMonth(pickerMonth, y);
                        if (pickerDay > max) setPickerDay(max);
                      }}
                    >
                      <Text style={[styles.pickerOptionText, pickerYear === y && styles.pickerOptionTextActive]}>{y}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>
            <TouchableOpacity
              style={styles.pickerConfirmBtn}
              onPress={confirmChartDatePicker}
            >
              <Text style={styles.pickerConfirmText}>Confirm</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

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

  // Date range row
  dateRangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  dateRangeField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 6,
  },
  dateRangeValueRow: {
    flex: 1,
  },
  dateRangeLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  dateRangeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
    marginTop: 1,
  },
  dateRangeSep: {
    paddingHorizontal: 2,
  },
  dateRangeSepText: {
    fontSize: 14,
    color: '#D1D5DB',
    fontWeight: '600',
  },

  // Picker modal
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  pickerContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    maxHeight: '75%',
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
    textAlign: 'center',
  },
  pickerColLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    textAlign: 'center',
    marginBottom: 6,
  },
  pickerScroll: {
    maxHeight: 200,
  },
  pickerOption: {
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
    marginBottom: 2,
    alignItems: 'center',
  },
  pickerOptionActive: {
    backgroundColor: '#dcfce7',
  },
  pickerOptionText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#1F2937',
    textAlign: 'center',
  },
  pickerOptionTextActive: {
    fontWeight: '700',
    color: '#166534',
  },
  pickerConfirmBtn: {
    backgroundColor: '#166534',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  pickerConfirmText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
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

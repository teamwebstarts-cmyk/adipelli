import React, { useState, useMemo, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, ScrollView, Modal, Platform } from 'react-native';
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
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { BarChart3 } from 'lucide-react-native';
import { IPurchase } from '@adipeli/shared-types/src/purchase';

const X_LABEL_MIN_WIDTH = 44;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - 40;
const CHART_HEIGHT = 200;
const SVG_HEIGHT = CHART_HEIGHT + 24; // extra space for x-axis labels inside the SVG
const PAD_LEFT = 38;
const PAD_RIGHT = 12;
const PAD_TOP = 16;
const PAD_BOTTOM = 32;
const PLOT_W = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_H = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;
const Y_TICKS = 4;

const DAY_MS = 24 * 60 * 60 * 1000;

type Period = 'week' | 'month' | 'year';
type Metric = 'amount' | 'count';
type ChartPoint = { date: string; label: string; count: number; amount: number; startMs: number; endMs: number };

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
  /** Figma activity sheet: Parkinsans + #083b30 / soft green chrome */
  activitySheet?: boolean;
}

const MONTH_NAMES_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function formatChartDate(date: Date) {
  return date.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
}

function getPurchaseAmount(purchase: IPurchase): number {
  const lineSum = (purchase.items || []).reduce((sum, item: any) => sum + (Number(item?.totalPrice) || 0), 0);
  const raw = purchase.totals?.grandTotal ?? purchase.totals?.subTotal ?? lineSum;
  const amount = Number(raw);
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

function formatCurrency(amount: number): string {
  if (amount === undefined || amount === null || !Number.isFinite(amount)) return '$0.00';
  let numericAmount = Number(amount);
  let hasPlus = false;
  if (Math.abs(numericAmount) > 999999.99) {
    return '$999,999.9+';
  }
  const formatted = numericAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `$${formatted}`;
}

const FIGMA_HEADER = '#083b30';
const FIGMA_MUTED = '#9f9e9e';
const FIGMA_CARD_BORDER = '#efefef';
const FIGMA_SEG_SEL = 'rgba(4,193,41,0.1)';

export const PurchaseHistoryChart: React.FC<PurchaseHistoryChartProps> = ({ purchases, activitySheet }) => {
  // Stable "now" — created once on mount so it doesn't break useMemo deps every render
  const nowRef = useRef(new Date());
  const now = nowRef.current;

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
  const [metric, setMetric] = useState<Metric>('amount');
  const [chartStart, setChartStart] = useState<Date>(() => getDefaultRange('week')[0]);
  const [chartEnd, setChartEnd] = useState<Date>(() => getDefaultRange('week')[1]);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [pickingFor, setPickingFor] = useState<'start' | 'end'>('start');
  const [iosPickerTempDate, setIosPickerTempDate] = useState<Date>(new Date());
  const [selectedPointIdx, setSelectedPointIdx] = useState<number | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  // Dynamic chart dimensions based on actual container width
  const chartWidth = containerWidth > 0 ? containerWidth : CHART_WIDTH;

  const handleSetPeriod = (p: Period) => {
    setPeriod(p);
    const [s, e] = getDefaultRange(p);
    setChartStart(s);
    setChartEnd(e);
    setSelectedPointIdx(null);
  };

  const openChartDatePicker = (which: 'start' | 'end') => {
    setIosPickerTempDate(which === 'start' ? chartStart : chartEnd);
    setPickingFor(which);
    setDatePickerVisible(true);
  };

  const applyChartDate = (date: Date) => {
    if (pickingFor === 'start') {
      const d = new Date(date); d.setHours(0, 0, 0, 0);
      setChartStart(d);
      if (d.getTime() > chartEnd.getTime()) { const e = new Date(date); e.setHours(23, 59, 59, 999); setChartEnd(e); }
    } else {
      const d = new Date(date); d.setHours(23, 59, 59, 999);
      setChartEnd(d);
      if (d.getTime() < chartStart.getTime()) { const s = new Date(date); s.setHours(0, 0, 0, 0); setChartStart(s); }
    }
  };

  const onChartPickerChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setDatePickerVisible(false);
      if (event.type === 'dismissed' || !selected) return;
      applyChartDate(selected);
    } else {
      if (selected) setIosPickerTempDate(selected);
    }
  };

  const confirmIosChartPicker = () => {
    applyChartDate(iosPickerTempDate);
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
        const periodPurchases = purchases.filter((p) => {
          const created = new Date(p.createdAt || 0);
          return toDateKey(created) === key;
        });
        const count = periodPurchases.length;
        const amount = periodPurchases.reduce((sum, p) => sum + getPurchaseAmount(p), 0);
        const dayName = weekDayNames[d.getUTCDay()];
        const startMs = d.getTime();
        const endMs = d.getTime() + DAY_MS - 1;
        points.push({ date: key, label: i === 0 ? `${dayName} ${d.getUTCDate()}` : dayName, count, amount, startMs, endMs });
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
        const periodPurchases = purchases.filter((p) => {
          const t = new Date(p.createdAt || 0).getTime();
          return t >= cur.getTime() && t <= dayEnd.getTime();
        });
        const count = periodPurchases.length;
        const amount = periodPurchases.reduce((sum, p) => sum + getPurchaseAmount(p), 0);
        const dayName = weekDayNames[cur.getDay()];
        points.push({ date: key, label: `${dayName} ${cur.getDate()}`, count, amount, startMs: cur.getTime(), endMs: dayEnd.getTime() });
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
      const periodPurchases = purchases.filter((p) => {
        const t = new Date(p.createdAt || 0).getTime();
        return t >= rangeStart && t <= rangeEnd;
      });
      const count = periodPurchases.length;
      const amount = periodPurchases.reduce((sum, p) => sum + getPurchaseAmount(p), 0);
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      points.push({ date: key, label: MONTH_NAMES_SHORT[m], count, amount, startMs: rangeStart, endMs: rangeEnd });
      m++;
      if (m > 11) { m = 0; y++; }
    }
    return points;
  }, [purchases, period, chartStart, chartEnd]);

  const getMetricValue = useMemo(
    () => (point: ChartPoint) => (metric === 'amount' ? point.amount : point.count),
    [metric],
  );

  const maxMetric = useMemo(() => Math.max(1, ...data.map((d) => getMetricValue(d))), [data, getMetricValue]);
  const yTicks = useMemo(() => getNiceTicks(maxMetric, Y_TICKS), [maxMetric]);
  const maxTick = yTicks[yTicks.length - 1];

  const minChartWidthForPoints =
    data.length <= 1 ? chartWidth : PAD_LEFT + (data.length - 1) * X_LABEL_MIN_WIDTH + PAD_RIGHT;
  const effectiveChartWidth = Math.max(chartWidth, minChartWidthForPoints);
  const plotW = effectiveChartWidth - PAD_LEFT - PAD_RIGHT;

  const scaleY = (value: number) => PAD_TOP + PLOT_H - (value / maxTick) * PLOT_H;
  const scaleX = (i: number) => PAD_LEFT + (i / Math.max(1, data.length - 1)) * plotW;

  const points = useMemo(
    () => data.map((d, i) => ({ x: scaleX(i), y: scaleY(getMetricValue(d)) })),
    [data, maxTick, plotW, getMetricValue],
  );

  const linePath = useMemo(() => smoothCurvePath(points), [points]);

  const fillPath = useMemo(() => {
    if (points.length === 0) return '';
    const bottomY = scaleY(0);
    return `${linePath} L ${points[points.length - 1].x},${bottomY} L ${points[0].x},${bottomY} Z`;
  }, [linePath, points]);

  const totalInView = data.reduce((sum, d) => sum + d.count, 0);
  const totalSpendInView = data.reduce((sum, d) => sum + d.amount, 0);
  const totalOrdersInView = totalInView;
  const hasAnyData = totalInView > 0;

  const periodUnit = period === 'week' ? 'days' : period === 'month' ? 'days' : 'months';

  const brand = activitySheet ? FIGMA_HEADER : '#166534';
  const brandSoft = activitySheet ? 'rgba(4,193,41,0.15)' : '#166534';

  const tabRowOuter = activitySheet ? styles.tabsSheet : styles.tabs;
  const tabBase = activitySheet ? styles.tabSheet : styles.tab;
  const tabActiveStyle = activitySheet ? styles.tabActiveSheet : styles.tabActive;
  const tabTextStyle = activitySheet ? styles.tabTextSheet : styles.tabText;
  const tabTextActiveStyle = activitySheet ? styles.tabTextActiveSheet : styles.tabTextActive;

  return (
    <View style={[styles.wrapper, activitySheet && styles.wrapperSheet]} onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}>
      {/* Period Tabs */}
      <View style={tabRowOuter}>
        {(['week', 'month', 'year'] as const).map((p) => (
          <TouchableOpacity
            key={p}
            style={[tabBase, period === p && tabActiveStyle]}
            onPress={() => handleSetPeriod(p)}
          >
            <Text style={[tabTextStyle, period === p && tabTextActiveStyle]}>
              {p === 'week' ? 'Past 7 days' : p.charAt(0).toUpperCase() + p.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Metric Toggle */}
      <View style={tabRowOuter}>
        {([
          { key: 'amount', label: 'Expenditure' },
          { key: 'count', label: 'Orders' },
        ] as const).map((m) => (
          <TouchableOpacity
            key={m.key}
            style={[tabBase, metric === m.key && tabActiveStyle]}
            onPress={() => setMetric(m.key)}
          >
            <Text style={[tabTextStyle, metric === m.key && tabTextActiveStyle]}>
              {m.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Date Range Picker (for month / year tabs) */}
      {(period === 'month' || period === 'year') && (
        <View style={[styles.dateRangeRow, activitySheet && styles.dateRangeRowSheet]}>
          <TouchableOpacity
            style={[styles.dateRangeField, activitySheet && styles.dateRangeFieldSheet]}
            onPress={() => openChartDatePicker('start')}
          >
            <View style={styles.dateRangeTextContainer}>
              <Text style={[styles.dateRangeLabel, activitySheet && styles.dateRangeLabelSheet]}>FROM</Text>
              <Text style={[styles.dateRangeText, activitySheet && styles.dateRangeTextSheet]} numberOfLines={1} ellipsizeMode="tail">
                {formatChartDate(chartStart)}
              </Text>
            </View>
            <Ionicons name="calendar-outline" size={14} color={activitySheet ? FIGMA_MUTED : '#9CA3AF'} />
          </TouchableOpacity>
          <View style={styles.dateRangeSep}>
            <Text style={styles.dateRangeSepText}>—</Text>
          </View>
          <TouchableOpacity
            style={[styles.dateRangeField, activitySheet && styles.dateRangeFieldSheet]}
            onPress={() => openChartDatePicker('end')}
          >
            <View style={styles.dateRangeTextContainer}>
              <Text style={[styles.dateRangeLabel, activitySheet && styles.dateRangeLabelSheet]}>TO</Text>
              <Text style={[styles.dateRangeText, activitySheet && styles.dateRangeTextSheet]} numberOfLines={1} ellipsizeMode="tail">
                {formatChartDate(chartEnd)}
              </Text>
            </View>
            <Ionicons name="calendar-outline" size={14} color={activitySheet ? FIGMA_MUTED : '#9CA3AF'} />
          </TouchableOpacity>
        </View>
      )}

      {/* Date Picker — Android: native dialog, iOS: modal with spinner */}
      {datePickerVisible && Platform.OS === 'android' && (
        <DateTimePicker
          value={pickingFor === 'start' ? chartStart : chartEnd}
          mode="date"
          display="default"
          onChange={onChartPickerChange}
        />
      )}
      {datePickerVisible && Platform.OS === 'ios' && (
        <Modal visible transparent animationType="fade">
          <TouchableOpacity style={styles.pickerOverlay} activeOpacity={1} onPress={() => setDatePickerVisible(false)}>
            <TouchableOpacity style={styles.pickerContent} activeOpacity={1} onPress={() => {}}>
              <Text style={styles.pickerTitle}>
                {pickingFor === 'start' ? 'Select Start Date' : 'Select End Date'}
              </Text>
              <DateTimePicker
                value={iosPickerTempDate}
                mode="date"
                display="spinner"
                themeVariant="light"
                textColor="#111827"
                onChange={onChartPickerChange}
                style={{ width: '100%', height: 216, backgroundColor: '#FFFFFF' }}
              />
              <TouchableOpacity
                style={[styles.pickerConfirmBtn, activitySheet && styles.pickerConfirmBtnSheet]}
                onPress={confirmIosChartPicker}
              >
                <Text style={styles.pickerConfirmText}>Confirm</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      )}

      {/* Empty state */}
      {!hasAnyData ? (
        <View style={[styles.emptyState, activitySheet && styles.emptyStateSheet]}>
          <View style={[styles.emptyIconWrap, activitySheet && styles.emptyIconWrapSheet]}>
            <BarChart3 size={32} color={brand} />
          </View>
          <Text style={[styles.emptyTitle, activitySheet && styles.emptyTitleSheet]}>No purchases this period</Text>
          <Text style={[styles.emptySubtitle, activitySheet && styles.emptySubtitleSheet]}>
            Purchase activity will appear here as a chart once orders are placed during this period.
          </Text>
          <View style={[styles.emptyStatRow, activitySheet && styles.emptyStatRowSheet]}>
            <View style={styles.emptyStatChip}>
              <Text style={[styles.emptyStatLabel, activitySheet && styles.emptyStatLabelSheet]}>
                {data.length} {periodUnit}
              </Text>
              <Text style={[styles.emptyStatSub, activitySheet && styles.emptyStatSubSheet]}>tracked</Text>
            </View>
            <View style={styles.emptyStatDivider} />
            <View style={styles.emptyStatChip}>
              <Text style={[styles.emptyStatLabel, activitySheet && styles.emptyStatLabelSheet]}>0</Text>
              <Text style={[styles.emptyStatSub, activitySheet && styles.emptyStatSubSheet]}>purchases</Text>
            </View>
          </View>
        </View>
      ) : (
        <>
          {/* Summary chip */}
          <View style={[styles.summaryRow, activitySheet && styles.summaryRowSheet]}>
            <View style={[styles.summaryChip, activitySheet && styles.summaryChipSheet]}>
              <Text style={[styles.summaryCount, activitySheet && styles.summaryCountSheet]}>
                {metric === 'amount' ? formatCurrency(totalSpendInView) : totalOrdersInView}
              </Text>
              <Text style={[styles.summaryLabel, activitySheet && styles.summaryLabelSheet]}>
                {metric === 'amount'
                  ? `Spent · ${data.length} ${periodUnit}`
                  : `${totalOrdersInView === 1 ? 'purchase' : 'purchases'} · ${data.length} ${periodUnit}`}
              </Text>
            </View>
            <View style={[styles.summaryChip, activitySheet && styles.summaryChipSheet]}>
              <Text style={[styles.summaryCount, activitySheet && styles.summaryCountSheet]}>
                {metric === 'amount' ? totalOrdersInView : formatCurrency(totalSpendInView)}
              </Text>
              <Text style={[styles.summaryLabel, activitySheet && styles.summaryLabelSheet]}>
                {metric === 'amount' ? 'Total orders' : 'Total expenditure'}
              </Text>
            </View>
          </View>

          {/* Stats card on point tap */}
          {selectedPointIdx !== null && data[selectedPointIdx] && (() => {
            const pt = data[selectedPointIdx];
            const periodPurchases = purchases.filter((p) => {
              const t = new Date(p.createdAt || 0).getTime();
              return t >= pt.startMs && t <= pt.endMs;
            });
            const itemMap: Record<string, { name: string; sku: string; qty: number }> = {};
            periodPurchases.forEach((purchase) => {
              (purchase.items || []).forEach((item) => {
                const key = item.snapshot?.sku || String(item.productId);
                if (itemMap[key]) {
                  itemMap[key].qty += item.qty;
                } else {
                  itemMap[key] = {
                    name: item.snapshot?.name || 'Unknown Product',
                    sku: item.snapshot?.sku || key,
                    qty: item.qty,
                  };
                }
              });
            });
            const items = Object.values(itemMap);
            return (
              <View style={[styles.statsCard, activitySheet && styles.statsCardSheet]}>
                <View style={styles.statsCardHeader}>
                  <View>
                    <Text style={[styles.statsCardDate, activitySheet && styles.statsCardDateSheet]}>{pt.label}</Text>
                    <Text style={[styles.statsCardCount, activitySheet && styles.statsCardCountSheet]}>
                      {pt.count} {pt.count === 1 ? 'purchase' : 'purchases'}
                    </Text>
                    <Text style={[styles.statsCardSpend, activitySheet && styles.statsCardSpendSheet]}>
                      {metric === 'amount'
                        ? `${formatCurrency(pt.amount)} spent`
                        : `${pt.count} ${pt.count === 1 ? 'order' : 'orders'}`}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setSelectedPointIdx(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name="close-circle" size={20} color="#9CA3AF" />
                  </TouchableOpacity>
                </View>
                {items.length > 0 ? (
                  <View style={styles.statsItemsList}>
                    {items.map((item, idx) => (
                      <View key={idx} style={[styles.statsItemRow, idx < items.length - 1 && styles.statsItemRowBorder]}>
                        <View style={styles.statsItemLeft}>
                          <Text style={styles.statsItemName} numberOfLines={1}>{item.name}</Text>
                          <Text style={styles.statsItemSku}>{item.sku}</Text>
                        </View>
                        <View style={styles.statsItemQtyBadge}>
                          <Text style={styles.statsItemQty}>×{item.qty}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.statsNoItems}>No item details available</Text>
                )}
              </View>
            );
          })()}

          {/* Chart */}
          <View style={[styles.chartContainer, activitySheet && styles.chartContainerSheet]}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ alignSelf: 'stretch' }}
              contentContainerStyle={{ width: effectiveChartWidth }}
            >
              <Svg width={effectiveChartWidth} height={SVG_HEIGHT}>
              <Defs>
                <LinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={brand} stopOpacity="0.15" />
                  <Stop offset="1" stopColor={brand} stopOpacity="0.01" />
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
                      x2={PAD_LEFT + plotW}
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
                      {metric === 'amount'
                        ? (tick >= 1000 ? `$${Math.round(tick / 1000)}k` : `$${Math.round(tick)}`)
                        : `${Math.round(tick)}`}
                    </SvgText>
                  </G>
                );
              })}

              {/* Gradient fill */}
              <Path d={fillPath} fill="url(#areaGrad)" />

              {/* Line */}
              <Path
                d={linePath}
                stroke={brand}
                strokeWidth={2.5}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Data points */}
              {data.map((d, i) => {
                const isSelected = selectedPointIdx === i;
                return (
                  <G key={`${d.date}-${i}`} onPress={() => setSelectedPointIdx(isSelected ? null : i)}>
                    <Circle cx={points[i].x} cy={points[i].y} r={isSelected ? 18 : 7} fill={brandSoft} opacity={isSelected ? 0.18 : 0.12} />
                    {isSelected && (
                      <Circle cx={points[i].x} cy={points[i].y} r={9} fill={brandSoft} opacity={0.25} />
                    )}
                    <Circle
                      cx={points[i].x}
                      cy={points[i].y}
                      r={isSelected ? 5 : 3.5}
                      fill={isSelected ? (activitySheet ? FIGMA_HEADER : '#0D4429') : brand}
                      stroke="#FFFFFF"
                      strokeWidth={isSelected ? 2 : 1.5}
                    />
                  </G>
                );
              })}
              {/* X-axis labels (aligned to points) */}
              {data.map((d, i) => (
                <SvgText
                  key={`xlabel-${d.date}-${i}`}
                  x={points[i].x}
                  y={CHART_HEIGHT + 14}
                  fontSize={10}
                  fill="#9CA3AF"
                  textAnchor="middle"
                  fontWeight="500"
                >
                  {d.label}
                </SvgText>
              ))}
              </Svg>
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
  wrapperSheet: {
    marginTop: 0,
  },

  tabsSheet: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FIGMA_CARD_BORDER,
    padding: 8,
    marginBottom: 10,
    gap: 6,
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.43,
    shadowRadius: 22.5,
    elevation: 3,
  },
  tabSheet: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  tabActiveSheet: {
    backgroundColor: FIGMA_SEG_SEL,
  },
  tabTextSheet: {
    fontSize: 12,
    fontFamily: 'Parkinsans_400Regular',
    color: FIGMA_MUTED,
  },
  tabTextActiveSheet: {
    fontFamily: 'Parkinsans_500Medium',
    color: FIGMA_HEADER,
  },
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
  dateRangeTextContainer: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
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
    marginTop: 2,
  },
  dateRangeSep: {
    paddingHorizontal: 2,
  },
  dateRangeSepText: {
    fontSize: 14,
    color: '#D1D5DB',
    fontWeight: '600',
  },

  dateRangeRowSheet: {
    marginBottom: 12,
    gap: 8,
  },
  dateRangeFieldSheet: {
    backgroundColor: '#ffffff',
    borderColor: FIGMA_CARD_BORDER,
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.43,
    shadowRadius: 45,
    elevation: 4,
  },
  dateRangeLabelSheet: {
    fontFamily: 'Parkinsans_500Medium',
    color: FIGMA_MUTED,
  },
  dateRangeTextSheet: {
    fontFamily: 'Parkinsans_500Medium',
    color: FIGMA_HEADER,
    textTransform: 'capitalize',
  },

  // Picker modal (iOS)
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
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
    textAlign: 'center',
  },
  pickerConfirmBtn: {
    backgroundColor: '#166534',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  pickerConfirmText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },

  pickerConfirmBtnSheet: {
    backgroundColor: FIGMA_HEADER,
  },

  // Stats card
  statsCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    padding: 14,
    marginBottom: 12,
  },
  statsCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  statsCardDate: {
    fontSize: 14,
    fontWeight: '700',
    color: '#166534',
  },
  statsCardCount: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '500',
    marginTop: 2,
  },
  statsCardSpend: {
    fontSize: 13,
    color: '#166534',
    fontWeight: '700',
    marginTop: 4,
  },
  statsCardSheet: {
    backgroundColor: 'rgba(4,193,41,0.08)',
    borderColor: 'rgba(4,193,41,0.2)',
  },
  statsCardDateSheet: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: FIGMA_HEADER,
  },
  statsCardCountSheet: {
    fontFamily: 'Parkinsans_400Regular',
    color: FIGMA_HEADER,
  },
  statsCardSpendSheet: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: FIGMA_HEADER,
  },

  statsItemsList: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1FAE5',
    overflow: 'hidden',
  },
  statsItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  statsItemRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F0FDF4',
  },
  statsItemLeft: {
    flex: 1,
    marginRight: 8,
  },
  statsItemName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
  },
  statsItemSku: {
    fontSize: 10,
    color: '#9CA3AF',
    fontWeight: '500',
    marginTop: 1,
  },
  statsItemQtyBadge: {
    backgroundColor: '#D1FAE5',
    borderRadius: 8,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  statsItemQty: {
    fontSize: 12,
    fontWeight: '700',
    color: '#166534',
  },
  statsNoItems: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    paddingVertical: 8,
  },

  // Summary
  summaryRow: {
    marginBottom: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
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

  summaryRowSheet: {
    marginBottom: 10,
  },
  summaryChipSheet: {
    backgroundColor: FIGMA_SEG_SEL,
    borderColor: 'rgba(4,193,41,0.2)',
    borderRadius: 5,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  summaryCountSheet: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: FIGMA_HEADER,
  },
  summaryLabelSheet: {
    fontFamily: 'Parkinsans_400Regular',
    color: FIGMA_HEADER,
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
  chartContainerSheet: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    borderRadius: 0,
    paddingTop: 4,
  },

  xLabelsScroll: {
    marginTop: 2,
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
  emptyStateSheet: {
    backgroundColor: '#ffffff',
    borderColor: FIGMA_CARD_BORDER,
  },
  emptyIconWrapSheet: {
    backgroundColor: FIGMA_SEG_SEL,
  },
  emptyTitleSheet: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: FIGMA_HEADER,
  },
  emptySubtitleSheet: {
    fontFamily: 'Parkinsans_400Regular',
    color: FIGMA_MUTED,
  },
  emptyStatRowSheet: {
    borderColor: FIGMA_CARD_BORDER,
  },
  emptyStatLabelSheet: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: FIGMA_HEADER,
  },
  emptyStatSubSheet: {
    fontFamily: 'Parkinsans_400Regular',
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

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Modal,
  Platform,
} from 'react-native';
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
import { inventoryService } from '../../services';
import { ProductDetailHistoryEmptyIcon } from './productDetailsSvgAssets';

const FIGMA_HEADER = '#083b30';
const FIGMA_MUTED = '#9f9e9e';
const FIGMA_CARD_BORDER = '#efefef';
const FIGMA_SEG_SEL = 'rgba(4,193,41,0.1)';

const DAY_MS = 24 * 60 * 60 * 1000;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - 40;
const CHART_HEIGHT = 200;
const PAD_LEFT = 38;
const PAD_RIGHT = 12;
const PAD_TOP = 16;
const PAD_BOTTOM = 32;
const PLOT_W = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_H = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;
const Y_TICKS = 4;

const STATUS_COLORS = {
  in_stock: '#04c129',
  low_stock: '#ffc508',
  out_of_stock: '#9f9e9e',
};

const STATUS_LABELS: Record<string, string> = {
  in_stock: 'In Stock',
  low_stock: 'Low Stock',
  out_of_stock: 'Out of Stock',
};

type Period = 'week' | 'month' | 'year';
type HistoryPoint = { date: string; label: string; quantity: number; status: string };

interface ProductStockHistoryChartProps {
  inventoryId: string;
  productId: string;
}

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

/** Parse point date to timestamp for x-axis positioning. Handles week: "YYYY-MM-DD", month: "1-7"/"8-14" or "YYYY-MM-DD", year: "YYYY-MM". */
const getPointTimestamp = (d: HistoryPoint, chartStart: Date, period: Period): number => {
  const dateStr = d.date;
  if (period === 'week') {
    return new Date(dateStr).getTime();
  }
  if (period === 'month') {
    const parts = dateStr.split('-').map(Number);
    if (parts.length >= 3 && parts[0] > 2000) {
      return new Date(dateStr).getTime();
    }
    const startDay = parts[0];
    const endDay = parts[1] ?? startDay;
    const midDay = Math.floor((startDay + endDay) / 2);
    return new Date(chartStart.getFullYear(), chartStart.getMonth(), midDay, 12, 0, 0, 0).getTime();
  }
  const [y, m] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, 15, 12, 0, 0, 0).getTime();
};

/** Check if point's date range overlaps with chart range. Uses overlap for month/year so partial months are included. */
const pointOverlapsRange = (
  d: HistoryPoint,
  chartStart: Date,
  chartEnd: Date,
  period: Period
): boolean => {
  const startTs = chartStart.getTime();
  const endTs = chartEnd.getTime();
  if (period === 'week') {
    const t = new Date(d.date).getTime();
    return !isNaN(t) && t >= startTs && t <= endTs;
  }
  if (period === 'month') {
    const parts = d.date.split('-').map(Number);
    if (parts.length >= 3 && parts[0] > 2000) {
      const midDate = new Date(d.date);
      const midDay = midDate.getDate();
      const bucketStartDay = Math.floor((midDay - 1) / 7) * 7 + 1;
      const bucketEndDay = Math.min(bucketStartDay + 6, new Date(midDate.getFullYear(), midDate.getMonth() + 1, 0).getDate());
      const bucketStart = new Date(midDate.getFullYear(), midDate.getMonth(), bucketStartDay, 0, 0, 0, 0).getTime();
      const bucketEnd = new Date(midDate.getFullYear(), midDate.getMonth(), bucketEndDay, 23, 59, 59, 999).getTime();
      return bucketStart <= endTs && bucketEnd >= startTs;
    }
    const startDay = parts[0];
    const endDay = parts[1] ?? startDay;
    const y = chartStart.getFullYear();
    const m = chartStart.getMonth();
    const bucketStart = new Date(y, m, startDay, 0, 0, 0, 0).getTime();
    const bucketEnd = new Date(y, m, endDay, 23, 59, 59, 999).getTime();
    return bucketStart <= endTs && bucketEnd >= startTs;
  }
  const [y, monthNum] = d.date.split('-').map(Number);
  const monthStart = new Date(y, monthNum - 1, 1, 0, 0, 0, 0).getTime();
  const monthEnd = new Date(y, monthNum, 0, 23, 59, 59, 999).getTime();
  return monthStart <= endTs && monthEnd >= startTs;
};

function formatPickerDate(date: Date): string {
  return date.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
}

export const ProductStockHistoryChart: React.FC<ProductStockHistoryChartProps> = ({
  inventoryId,
  productId,
}) => {
  const now = new Date();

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
  const [iosPickerTempDate, setIosPickerTempDate] = useState<Date>(new Date());
  const [selectedPointIdx, setSelectedPointIdx] = useState<number | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  const [data, setData] = useState<HistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Dynamic chart dimensions based on actual container width
  const chartWidth = containerWidth > 0 ? containerWidth : CHART_WIDTH;
  const plotW = chartWidth - PAD_LEFT - PAD_RIGHT;

  const handleSetPeriod = (p: Period) => {
    setPeriod(p);
    const [s, e] = getDefaultRange(p);
    setChartStart(s);
    setChartEnd(e);
    setSelectedPointIdx(null);
  };

  const openDatePicker = (which: 'start' | 'end') => {
    setIosPickerTempDate(which === 'start' ? chartStart : chartEnd);
    setPickingFor(which);
    setDatePickerVisible(true);
  };

  const applyDate = (date: Date) => {
    if (pickingFor === 'start') {
      const d = new Date(date); d.setHours(0, 0, 0, 0);
      setChartStart(d);
      if (d.getTime() > chartEnd.getTime()) { const e = new Date(date); e.setHours(23, 59, 59, 999); setChartEnd(e); }
    } else {
      const d = new Date(date); d.setHours(23, 59, 59, 999);
      setChartEnd(d);
      if (d.getTime() < chartStart.getTime()) { const s = new Date(date); s.setHours(0, 0, 0, 0); setChartStart(s); }
    }
    setSelectedPointIdx(null);
  };

  const onPickerChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setDatePickerVisible(false);
      if (event.type === 'dismissed' || !selected) return;
      applyDate(selected);
    } else {
      if (selected) setIosPickerTempDate(selected);
    }
  };

  const confirmIosPicker = () => {
    applyDate(iosPickerTempDate);
    setDatePickerVisible(false);
  };

  const fetchHistory = useCallback(async () => {
    if (!inventoryId || !productId) return;
    setLoading(true);
    setError(null);
    try {
      if (period === 'month') {
        const startMonth = chartStart.getMonth() + 1;
        const startYear = chartStart.getFullYear();
        const endMonth = chartEnd.getMonth() + 1;
        const endYear = chartEnd.getFullYear();
        const monthsToFetch: { month: number; year: number }[] = [];
        let y = startYear;
        let m = startMonth;
        while (y < endYear || (y === endYear && m <= endMonth)) {
          monthsToFetch.push({ month: m, year: y });
          m++;
          if (m > 12) {
            m = 1;
            y++;
          }
        }
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const allPoints: HistoryPoint[] = [];
        for (const { month, year } of monthsToFetch) {
          const result = await inventoryService.getProductHistory(inventoryId, productId, {
            period: 'month',
            month,
            year,
          });
          const pts = Array.isArray(result) ? result : [];
          for (const p of pts) {
            const parts = p.date.split('-').map(Number);
            const startDay = parts[0];
            const endDay = parts[1] ?? startDay;
            const midDay = Math.floor((startDay + endDay) / 2);
            const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(midDay).padStart(2, '0')}`;
            const label = monthsToFetch.length > 1 ? `${monthNames[month - 1]} ${p.label}` : p.label;
            allPoints.push({ ...p, date: dateStr, label });
          }
        }
        setData(allPoints);
      } else if (period === 'year') {
        const startYear = chartStart.getFullYear();
        const endYear = chartEnd.getFullYear();
        const allPoints: HistoryPoint[] = [];
        const needsYearInLabel = endYear > startYear;
        for (let y = startYear; y <= endYear; y++) {
          const result = await inventoryService.getProductHistory(inventoryId, productId, {
            period: 'year',
            year: y,
          });
          const pts = Array.isArray(result) ? result : [];
          for (const p of pts) {
            const label = needsYearInLabel ? `${p.label} ${y}` : p.label;
            allPoints.push({ ...p, label });
          }
        }
        setData(allPoints);
      } else {
        const result = await inventoryService.getProductHistory(inventoryId, productId, { period: 'week' });
        setData(Array.isArray(result) ? result : []);
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to load history');
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [inventoryId, productId, period, chartStart, chartEnd]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // Client-side filter by selected date range (month/year tabs only)
  const filteredData = useMemo((): HistoryPoint[] => {
    if (period === 'week') return data;
    return data
      .filter((d) => pointOverlapsRange(d, chartStart, chartEnd, period))
      .sort((a, b) => getPointTimestamp(a, chartStart, period) - getPointTimestamp(b, chartStart, period));
  }, [data, period, chartStart, chartEnd]);

  const maxQty = useMemo(() => Math.max(1, ...filteredData.map((d) => d.quantity)), [filteredData]);
  const yTicks = useMemo(() => getNiceTicks(maxQty, Y_TICKS), [maxQty]);
  const maxTick = yTicks[yTicks.length - 1];

  const rangeMs = useMemo(() => {
    const startMs = chartStart.getTime();
    const endMs = chartEnd.getTime();
    return { startMs, endMs, spanMs: Math.max(1, endMs - startMs) };
  }, [chartStart, chartEnd]);

  const scaleY = (q: number) => PAD_TOP + PLOT_H - (q / maxTick) * PLOT_H;
  const scaleXFromTimestamp = (ts: number) =>
    PAD_LEFT + Math.max(0, Math.min(1, (ts - rangeMs.startMs) / rangeMs.spanMs)) * plotW;

  const points = useMemo(
    () =>
      filteredData.map((d) => {
        const ts = getPointTimestamp(d, chartStart, period);
        return { x: scaleXFromTimestamp(ts), y: scaleY(d.quantity) };
      }),
    [filteredData, maxTick, plotW, chartStart, period, rangeMs],
  );

  const linePath = useMemo(() => smoothCurvePath(points), [points]);

  const fillPath = useMemo(() => {
    if (points.length === 0) return '';
    const bottomY = scaleY(0);
    return `${linePath} L ${points[points.length - 1].x},${bottomY} L ${points[0].x},${bottomY} Z`;
  }, [linePath, points]);

  const statusCounts = useMemo(() => {
    const counts = { in_stock: 0, low_stock: 0, out_of_stock: 0 };
    filteredData.forEach((d) => {
      if (d.status === 'in_stock') counts.in_stock++;
      else if (d.status === 'low_stock') counts.low_stock++;
      else counts.out_of_stock++;
    });
    return counts;
  }, [filteredData]);

  const brand = FIGMA_HEADER;
  const brandSoft = 'rgba(4,193,41,0.15)';

  return (
    <View style={styles.wrapper} onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}>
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

      {(period === 'month' || period === 'year') && (
        <View style={styles.dateRangeRow}>
          <TouchableOpacity style={styles.dateRangeField} onPress={() => openDatePicker('start')}>
            <View style={styles.dateRangeTextContainer}>
              <Text style={styles.dateRangeLabel}>FROM</Text>
              <Text style={styles.dateRangeText} numberOfLines={1} ellipsizeMode="tail">
                {formatPickerDate(chartStart)}
              </Text>
            </View>
            <Ionicons name="calendar-outline" size={14} color={FIGMA_MUTED} />
          </TouchableOpacity>
          <View style={styles.dateRangeSep}>
            <Text style={styles.dateRangeSepText}>—</Text>
          </View>
          <TouchableOpacity style={styles.dateRangeField} onPress={() => openDatePicker('end')}>
            <View style={styles.dateRangeTextContainer}>
              <Text style={styles.dateRangeLabel}>TO</Text>
              <Text style={styles.dateRangeText} numberOfLines={1} ellipsizeMode="tail">
                {formatPickerDate(chartEnd)}
              </Text>
            </View>
            <Ionicons name="calendar-outline" size={14} color={FIGMA_MUTED} />
          </TouchableOpacity>
        </View>
      )}

      {/* DateTimePicker — Android: native dialog, iOS: modal with spinner */}
      {datePickerVisible && Platform.OS === 'android' && (
        <DateTimePicker
          value={pickingFor === 'start' ? chartStart : chartEnd}
          mode="date"
          display="default"
          onChange={onPickerChange}
        />
      )}
      {datePickerVisible && Platform.OS === 'ios' && (
        <Modal visible transparent animationType="fade">
          <TouchableOpacity style={styles.pickerOverlay} activeOpacity={1} onPress={() => setDatePickerVisible(false)}>
            <TouchableOpacity style={styles.pickerContent} activeOpacity={1} onPress={() => { }}>
              <Text style={styles.pickerTitle}>
                {pickingFor === 'start' ? 'Select Start Date' : 'Select End Date'}
              </Text>
              <DateTimePicker
                value={iosPickerTempDate}
                mode="date"
                display="spinner"
                themeVariant="light"
                textColor="#111827"
                onChange={onPickerChange}
                style={{ width: '100%', height: 216, backgroundColor: '#FFFFFF' }}
              />
              <TouchableOpacity style={styles.pickerConfirmBtn} onPress={confirmIosPicker}>
                <Text style={styles.pickerConfirmText}>Confirm</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      )}

      {/* Content */}
      {loading ? (
        <View style={styles.chartPlaceholder}>
          <ActivityIndicator size="small" color={FIGMA_HEADER} />
          <Text style={styles.loadingText}>Loading history...</Text>
        </View>
      ) : error ? (
        <View style={styles.chartPlaceholder}>
          <Ionicons name="alert-circle-outline" size={28} color="#EF4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={fetchHistory} style={styles.retryBtn}>
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : filteredData.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconWrap}>
            <ProductDetailHistoryEmptyIcon width={48} height={48} />
          </View>
          <Text style={styles.emptyTitle}>No data for this period</Text>
          <Text style={styles.emptySubtitle}>
            Stock changes will appear here as a chart once you update inventory quantities.
          </Text>
          <View style={styles.emptyLegendRow}>
            {([
              ['#04c129', 'In stock'],
              ['#ffc508', 'Low stock'],
              ['#9f9e9e', 'Out of stock'],
            ] as [string, string][]).map(([color, label]) => (
              <View key={label} style={styles.emptyLegendChip}>
                <View style={[styles.emptyLegendDot, { backgroundColor: color }]} />
                <Text style={styles.emptyLegendText}>{label}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : (
        <>
          {/* Legend chips */}
          <View style={styles.legend}>
            {(
              [
                ['in_stock', 'In stock', statusCounts.in_stock],
                ['low_stock', 'Low stock', statusCounts.low_stock],
                ['out_of_stock', 'Out of stock', statusCounts.out_of_stock],
              ] as [string, string, number][]
            ).map(([key, label, count]) => (
              <View key={key} style={styles.legendChip}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: STATUS_COLORS[key as keyof typeof STATUS_COLORS] },
                  ]}
                />
                <Text style={styles.legendText}>{label}</Text>
                <View
                  style={[
                    styles.legendBadge,
                    { backgroundColor: STATUS_COLORS[key as keyof typeof STATUS_COLORS] + '20' },
                  ]}
                >
                  <Text
                    style={[
                      styles.legendBadgeText,
                      { color: STATUS_COLORS[key as keyof typeof STATUS_COLORS] },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {/* Stats card on point tap */}
          {selectedPointIdx !== null && filteredData[selectedPointIdx] && (() => {
            const pt = filteredData[selectedPointIdx];
            const color = STATUS_COLORS[pt.status as keyof typeof STATUS_COLORS] || '#10B981';
            const statusLabel = STATUS_LABELS[pt.status] || pt.status;
            return (
              <View style={styles.statsCard}>
                <View style={styles.statsCardHeader}>
                  <Text style={styles.statsCardDate}>{pt.label}</Text>
                  <TouchableOpacity
                    onPress={() => setSelectedPointIdx(null)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="close-circle" size={20} color={FIGMA_MUTED} />
                  </TouchableOpacity>
                </View>
                <View style={styles.statsCardBody}>
                  <View style={styles.statsQtyBlock}>
                    <Text style={styles.statsQtyNum}>{pt.quantity}</Text>
                    <Text style={styles.statsQtyLabel}>units</Text>
                  </View>
                  <View style={[styles.statsStatusBadge, { backgroundColor: color + '20', borderColor: color + '40' }]}>
                    <View style={[styles.statsStatusDot, { backgroundColor: color }]} />
                    <Text style={[styles.statsStatusText, { color }]}>{statusLabel}</Text>
                  </View>
                </View>
              </View>
            );
          })()}

          {/* Chart */}
          <View style={styles.chartContainer}>
            <Svg width={chartWidth} height={CHART_HEIGHT}>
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
                stroke={brand}
                strokeWidth={2.5}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Data points */}
              {filteredData.map((d, i) => {
                const color = STATUS_COLORS[d.status as keyof typeof STATUS_COLORS] || '#10B981';
                const isSelected = selectedPointIdx === i;
                return (
                  <G key={`${d.date}-${i}`} onPress={() => setSelectedPointIdx(isSelected ? null : i)}>
                    <Circle
                      cx={points[i].x}
                      cy={points[i].y}
                      r={isSelected ? 18 : 7}
                      fill={isSelected ? brandSoft : color}
                      opacity={isSelected ? 0.18 : 0.12}
                    />
                    {isSelected && (
                      <Circle cx={points[i].x} cy={points[i].y} r={9} fill={brandSoft} opacity={0.25} />
                    )}
                    <Circle
                      cx={points[i].x}
                      cy={points[i].y}
                      r={isSelected ? 5 : 3.5}
                      fill={isSelected ? brand : color}
                      stroke="#FFFFFF"
                      strokeWidth={isSelected ? 2 : 1.5}
                    />
                  </G>
                );
              })}

              {/* X-axis labels — positioned at same x as each point for proper alignment */}
              {filteredData.map((d, i) => (
                <SvgText
                  key={`xlabel-${d.date}-${i}`}
                  x={points[i].x}
                  y={CHART_HEIGHT - 8}
                  fontSize={10}
                  fill="#9CA3AF"
                  textAnchor="middle"
                  fontWeight="500"
                >
                  {d.label}
                </SvgText>
              ))}
            </Svg>
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 0,
  },

  tabs: {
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
  tab: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  tabActive: {
    backgroundColor: FIGMA_SEG_SEL,
  },
  tabText: {
    fontSize: 12,
    fontFamily: 'Parkinsans_400Regular',
    color: FIGMA_MUTED,
  },
  tabTextActive: {
    fontFamily: 'Parkinsans_500Medium',
    color: FIGMA_HEADER,
  },

  dateRangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  dateRangeField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: FIGMA_CARD_BORDER,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 6,
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.43,
    shadowRadius: 45,
    elevation: 4,
  },
  dateRangeTextContainer: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
  },
  dateRangeLabel: {
    fontSize: 9,
    fontFamily: 'Parkinsans_500Medium',
    color: FIGMA_MUTED,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  dateRangeText: {
    fontSize: 12,
    fontFamily: 'Parkinsans_500Medium',
    color: FIGMA_HEADER,
    textTransform: 'capitalize',
    marginTop: 2,
  },
  dateRangeSep: {
    paddingHorizontal: 2,
  },
  dateRangeSepText: {
    fontSize: 14,
    color: FIGMA_MUTED,
    fontFamily: 'Parkinsans_500Medium',
  },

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
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#070606',
    marginBottom: 4,
    textAlign: 'center',
  },
  pickerConfirmBtn: {
    backgroundColor: FIGMA_HEADER,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  pickerConfirmText: {
    color: '#FFFFFF',
    fontFamily: 'Parkinsans_600SemiBold',
    fontSize: 15,
  },

  statsCard: {
    backgroundColor: 'rgba(4,193,41,0.08)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(4,193,41,0.2)',
    padding: 14,
    marginBottom: 12,
  },
  statsCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statsCardDate: {
    fontSize: 14,
    fontFamily: 'Parkinsans_600SemiBold',
    color: FIGMA_HEADER,
  },
  statsCardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statsQtyBlock: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  statsQtyNum: {
    fontSize: 28,
    fontFamily: 'Parkinsans_700Bold',
    color: '#070606',
  },
  statsQtyLabel: {
    fontSize: 13,
    fontFamily: 'Parkinsans_400Regular',
    color: FIGMA_MUTED,
  },
  statsStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 5,
    paddingHorizontal: 12,
  },
  statsStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statsStatusText: {
    fontSize: 12,
    fontFamily: 'Parkinsans_600SemiBold',
  },

  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  legendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#ffffff',
    borderRadius: 5,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: 'rgba(4,193,41,0.2)',
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  legendText: {
    fontSize: 11,
    fontFamily: 'Parkinsans_400Regular',
    color: FIGMA_HEADER,
  },
  legendBadge: {
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
    marginLeft: 2,
  },
  legendBadgeText: {
    fontSize: 10,
    fontFamily: 'Parkinsans_600SemiBold',
  },

  chartContainer: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingTop: 4,
    paddingBottom: 4,
  },
  chartPlaceholder: {
    height: CHART_HEIGHT + 50,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FIGMA_CARD_BORDER,
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    fontFamily: 'Parkinsans_400Regular',
    color: FIGMA_MUTED,
  },
  errorText: {
    fontSize: 13,
    fontFamily: 'Parkinsans_400Regular',
    color: '#EF4444',
    textAlign: 'center',
    paddingHorizontal: 24,
    marginTop: 4,
  },
  retryBtn: {
    marginTop: 4,
    backgroundColor: '#ffeded',
    paddingVertical: 8,
    paddingHorizontal: 22,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ff6c6c',
  },
  retryText: {
    fontSize: 13,
    fontFamily: 'Parkinsans_500Medium',
    color: '#EF4444',
  },

  emptyState: {
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FIGMA_CARD_BORDER,
    gap: 6,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: FIGMA_SEG_SEL,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#070606',
  },
  emptySubtitle: {
    fontSize: 13,
    fontFamily: 'Parkinsans_400Regular',
    color: FIGMA_MUTED,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 240,
    marginTop: 2,
  },
  emptyLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  emptyLegendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: FIGMA_SEG_SEL,
    borderRadius: 5,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(4,193,41,0.2)',
  },
  emptyLegendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  emptyLegendText: {
    fontSize: 11,
    fontFamily: 'Parkinsans_400Regular',
    color: FIGMA_HEADER,
  },
});

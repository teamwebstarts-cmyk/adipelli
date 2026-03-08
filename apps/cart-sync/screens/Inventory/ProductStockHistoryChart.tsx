import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  ScrollView,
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
import { ChevronDown, TrendingUp, AlertCircle, BarChart3 } from 'lucide-react-native';
import { inventoryService } from '../../services';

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

const STATUS_COLORS = {
  in_stock: '#10B981',
  low_stock: '#F59E0B',
  out_of_stock: '#EF4444',
};

type Period = 'week' | 'month' | 'year';
type HistoryPoint = { date: string; label: string; quantity: number; status: string };

interface ProductStockHistoryChartProps {
  inventoryId: string;
  productId: string;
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

export const ProductStockHistoryChart: React.FC<ProductStockHistoryChartProps> = ({
  inventoryId,
  productId,
}) => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const defaultYear = currentYear >= MIN_YEAR ? currentYear : MIN_YEAR;

  const [period, setPeriod] = useState<Period>('week');
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(defaultYear);
  const [data, setData] = useState<HistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [monthDropdownOpen, setMonthDropdownOpen] = useState(false);
  const [yearDropdownOpen, setYearDropdownOpen] = useState(false);

  const fetchHistory = useCallback(async () => {
    if (!inventoryId || !productId) return;
    setLoading(true);
    setError(null);
    try {
      const params: { period: Period; month?: number; year?: number } = { period };
      if (period === 'month' || period === 'year') {
        params.year = selectedYear;
        if (period === 'month') params.month = selectedMonth;
      }
      const result = await inventoryService.getProductHistory(inventoryId, productId, params);
      setData(Array.isArray(result) ? result : []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load history');
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [inventoryId, productId, period, selectedMonth, selectedYear]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const years = useMemo(() => {
    const end = Math.max(currentYear, MIN_YEAR);
    return Array.from({ length: end - MIN_YEAR + 1 }, (_, i) => MIN_YEAR + i);
  }, [currentYear]);

  const maxQty = useMemo(() => Math.max(1, ...data.map((d) => d.quantity)), [data]);
  const yTicks = useMemo(() => getNiceTicks(maxQty, Y_TICKS), [maxQty]);
  const maxTick = yTicks[yTicks.length - 1];

  const scaleY = (q: number) => PAD_TOP + PLOT_H - (q / maxTick) * PLOT_H;
  const scaleX = (i: number) => PAD_LEFT + (i / Math.max(1, data.length - 1)) * PLOT_W;

  const points = useMemo(
    () => data.map((d, i) => ({ x: scaleX(i), y: scaleY(d.quantity) })),
    [data, maxTick],
  );

  const linePath = useMemo(() => smoothCurvePath(points), [points]);

  const fillPath = useMemo(() => {
    if (points.length === 0) return '';
    const bottomY = scaleY(0);
    return `${linePath} L ${points[points.length - 1].x},${bottomY} L ${points[0].x},${bottomY} Z`;
  }, [linePath, points]);

  const statusCounts = useMemo(() => {
    const counts = { in_stock: 0, low_stock: 0, out_of_stock: 0 };
    data.forEach((d) => {
      if (d.status === 'in_stock') counts.in_stock++;
      else if (d.status === 'low_stock') counts.low_stock++;
      else counts.out_of_stock++;
    });
    return counts;
  }, [data]);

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
          <TrendingUp size={15} color="#166534" />
        </View>
        <View>
          <Text style={styles.sectionTitle}>Stock History</Text>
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
              {p.charAt(0).toUpperCase() + p.slice(1)}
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

      {/* Content */}
      {loading ? (
        <View style={styles.chartPlaceholder}>
          <ActivityIndicator size="small" color="#166534" />
          <Text style={styles.loadingText}>Loading history...</Text>
        </View>
      ) : error ? (
        <View style={styles.chartPlaceholder}>
          <AlertCircle size={26} color="#EF4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={fetchHistory} style={styles.retryBtn}>
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : data.length === 0 ? (
        /* ── Empty State ── */
        <View style={styles.emptyState}>
          <View style={styles.emptyIconWrap}>
            <BarChart3 size={32} color="#166534" />
          </View>
          <Text style={styles.emptyTitle}>No data for this period</Text>
          <Text style={styles.emptySubtitle}>
            Stock changes will appear here as a chart once you update inventory quantities.
          </Text>
          <View style={styles.emptyLegendRow}>
            {([
              ['#10B981', 'In stock'],
              ['#F59E0B', 'Low stock'],
              ['#EF4444', 'Out of stock'],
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
              {data.map((d, i) => {
                const color =
                  STATUS_COLORS[d.status as keyof typeof STATUS_COLORS] || '#10B981';
                return (
                  <G key={`${d.date}-${i}`}>
                    <Circle
                      cx={points[i].x}
                      cy={points[i].y}
                      r={7}
                      fill={color}
                      opacity={0.15}
                    />
                    <Circle
                      cx={points[i].x}
                      cy={points[i].y}
                      r={3.5}
                      fill={color}
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  </G>
                );
              })}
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

  // Legend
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
    backgroundColor: '#F9FAFB',
    borderRadius: 20,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  legendText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
  legendBadge: {
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
    marginLeft: 2,
  },
  legendBadgeText: {
    fontSize: 10,
    fontWeight: '700',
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

  // Loading / Error placeholder
  chartPlaceholder: {
    height: CHART_HEIGHT + 50,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  errorText: {
    fontSize: 13,
    color: '#EF4444',
    textAlign: 'center',
    paddingHorizontal: 24,
    fontWeight: '500',
    marginTop: 4,
  },
  retryBtn: {
    marginTop: 4,
    backgroundColor: '#FEE2E2',
    paddingVertical: 8,
    paddingHorizontal: 22,
    borderRadius: 8,
  },
  retryText: {
    fontSize: 13,
    color: '#DC2626',
    fontWeight: '600',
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
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  emptyLegendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  emptyLegendText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
});

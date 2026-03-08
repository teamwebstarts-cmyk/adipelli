import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, ActivityIndicator, ScrollView } from 'react-native';
import Svg, { Path, Circle, Line } from 'react-native-svg';
import { ChevronDown } from 'lucide-react-native';
import { inventoryService } from '../../services';

const MIN_YEAR = 2026;
const X_LABEL_MIN_WIDTH = 44;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = Math.min(SCREEN_WIDTH - 72, 320);
const CHART_HEIGHT = 180;
const PAD_LEFT = 8;
const PAD_RIGHT = 8;
const PAD_TOP = 8;
const PAD_BOTTOM = 28;
const PLOT_W = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_H = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

type Period = 'week' | 'month' | 'year';
type HistoryPoint = { date: string; label: string; quantity: number; status: string };

interface ProductStockHistoryChartProps {
  inventoryId: string;
  productId: string;
}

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
  const scaleY = (q: number) => PAD_TOP + PLOT_H - (q / maxQty) * PLOT_H;
  const scaleX = (i: number) => PAD_LEFT + (i / Math.max(1, data.length - 1)) * PLOT_W;

  const pathD = useMemo(() => {
    if (data.length === 0) return '';
    const pts = data.map((d, i) => `${scaleX(i)},${scaleY(d.quantity)}`);
    return `M ${pts.join(' L ')}`;
  }, [data, maxQty]);

  const statusCounts = useMemo(() => {
    const counts = { in_stock: 0, low_stock: 0, out_of_stock: 0 };
    data.forEach((d) => {
      if (d.status === 'in_stock') counts.in_stock++;
      else if (d.status === 'low_stock') counts.low_stock++;
      else counts.out_of_stock++;
    });
    return counts;
  }, [data]);

  const periodUnit = period === 'week' ? 'days' : period === 'month' ? 'weeks' : 'months';
  const legendSubtitle = period === 'week' ? 'Past 7 days' : undefined;

  return (
    <View style={styles.wrapper}>
      <Text style={styles.sectionTitle}>Stock History</Text>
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
      {(period === 'month' || period === 'year') && (
        <View style={styles.dropdownRow}>
          {period === 'month' && (
            <View style={styles.dropdownWrap}>
              <Text style={styles.dropdownLabel}>Month</Text>
              <TouchableOpacity
                style={styles.dropdown}
                onPress={() => { setMonthDropdownOpen(!monthDropdownOpen); setYearDropdownOpen(false); }}
              >
                <Text style={styles.dropdownText}>{MONTH_NAMES[selectedMonth - 1]}</Text>
                <ChevronDown size={18} color="#6B7280" />
              </TouchableOpacity>
              {monthDropdownOpen && (
                <View style={styles.dropdownPanel}>
                  <ScrollView
                    style={styles.dropdownScroll}
                    nestedScrollEnabled
                    showsVerticalScrollIndicator={true}
                    keyboardShouldPersistTaps="handled"
                  >
                    {MONTH_NAMES.map((name, i) => (
                      <TouchableOpacity
                        key={name}
                        style={styles.dropdownOption}
                        onPress={() => { setSelectedMonth(i + 1); setMonthDropdownOpen(false); }}
                      >
                        <Text style={[styles.dropdownOptionText, selectedMonth === i + 1 && styles.dropdownOptionTextSelected]}>{name}</Text>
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
              onPress={() => { setYearDropdownOpen(!yearDropdownOpen); setMonthDropdownOpen(false); }}
            >
              <Text style={styles.dropdownText}>{selectedYear}</Text>
              <ChevronDown size={18} color="#6B7280" />
            </TouchableOpacity>
            {yearDropdownOpen && (
              <View style={styles.dropdownPanel}>
                <ScrollView
                  style={styles.dropdownScroll}
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={true}
                  keyboardShouldPersistTaps="handled"
                >
                  {years.map((y) => (
                    <TouchableOpacity
                      key={y}
                      style={styles.dropdownOption}
                      onPress={() => { setSelectedYear(y); setYearDropdownOpen(false); }}
                    >
                      <Text style={[styles.dropdownOptionText, selectedYear === y && styles.dropdownOptionTextSelected]}>{y}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        </View>
      )}
      <View style={styles.legend}>
        {legendSubtitle ? (
          <Text style={[styles.legendText, styles.legendBold]}>{legendSubtitle}</Text>
        ) : null}
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
          <Text style={styles.legendText}>In stock ({statusCounts.in_stock} {periodUnit})</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} />
          <Text style={styles.legendText}>Low stock ({statusCounts.low_stock} {periodUnit})</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
          <Text style={styles.legendText}>Out of stock ({statusCounts.out_of_stock} {periodUnit})</Text>
        </View>
      </View>
      {loading ? (
        <View style={styles.chartPlaceholder}>
          <ActivityIndicator size="small" color="#166534" />
        </View>
      ) : error ? (
        <View style={styles.chartPlaceholder}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : data.length === 0 ? (
        <View style={styles.chartPlaceholder}>
          <Text style={styles.emptyText}>No history for this period. Changes will appear as you update stock.</Text>
        </View>
      ) : (
        <View style={styles.chartContainer}>
          <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
            {/* Y-axis guideline at 0 */}
            <Line x1={PAD_LEFT} y1={scaleY(0)} x2={PAD_LEFT + PLOT_W} y2={scaleY(0)} stroke="#E5E7EB" strokeWidth={1} strokeDasharray="4,2" />
            {/* Line */}
            <Path d={pathD} stroke="#166534" strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            {/* Points */}
            {data.map((d, i) => (
              <Circle
                key={`${d.date}-${i}`}
                cx={scaleX(i)}
                cy={scaleY(d.quantity)}
                r={4}
                fill={d.status === 'out_of_stock' ? '#EF4444' : d.status === 'low_stock' ? '#F59E0B' : '#10B981'}
                stroke="#FFFFFF"
                strokeWidth={1.5}
              />
            ))}
          </Svg>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={true}
            style={styles.xLabelsScroll}
            contentContainerStyle={[styles.xLabelsScrollContent, { width: Math.max(CHART_WIDTH, data.length * X_LABEL_MIN_WIDTH) }]}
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
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  tabTextActive: {
    color: '#166534',
  },
  dropdownRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  dropdownWrap: {
    flex: 1,
    position: 'relative',
  },
  dropdownLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    fontWeight: '500',
  },
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderWidth: 1.5,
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
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    maxHeight: 220,
    minHeight: 120,
    zIndex: 10,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    overflow: 'hidden',
  },
  dropdownScroll: {
    maxHeight: 216,
  },
  dropdownOption: {
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  dropdownOptionText: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
  },
  dropdownOptionTextSelected: {
    color: '#166534',
    fontWeight: '700',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  legendBold: {
    fontWeight: '700',
    color: '#166534',
    marginBottom: 4,
  },
  chartContainer: {
    alignItems: 'center',
  },
  chartPlaceholder: {
    height: CHART_HEIGHT + 24,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
  },
  errorText: {
    fontSize: 13,
    color: '#EF4444',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  emptyText: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  xLabelsScroll: {
    marginTop: 4,
    maxWidth: CHART_WIDTH,
  },
  xLabelsScrollContent: {
    flexDirection: 'row',
    paddingRight: 16,
  },
  xLabel: {
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '500',
    textAlign: 'center',
  },
});

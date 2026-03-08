import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, ScrollView } from 'react-native';
import Svg, { Path, Circle, Line } from 'react-native-svg';
import { ChevronDown } from 'lucide-react-native';
import { IPurchase } from '@adipeli/shared-types/src/purchase';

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
  const scaleY = (c: number) => PAD_TOP + PLOT_H - (c / maxCount) * PLOT_H;
  const scaleX = (i: number) => PAD_LEFT + (i / Math.max(1, data.length - 1)) * PLOT_W;

  const pathD = useMemo(() => {
    if (data.length === 0) return '';
    const pts = data.map((d, i) => `${scaleX(i)},${scaleY(d.count)}`);
    return `M ${pts.join(' L ')}`;
  }, [data, maxCount]);

  const periodUnit = period === 'week' ? 'days' : period === 'month' ? 'weeks' : 'months';
  const totalInView = data.reduce((sum, d) => sum + d.count, 0);
  const legendSubtitle =
    period === 'week' ? 'Past 7 days' : period === 'month' ? undefined : undefined;

  return (
    <View style={styles.wrapper}>
      <Text style={styles.sectionTitle}>Number of purchases</Text>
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
                onPress={() => {
                  setMonthDropdownOpen(!monthDropdownOpen);
                  setYearDropdownOpen(false);
                }}
              >
                <Text style={styles.dropdownText}>{MONTH_NAMES[selectedMonth - 1]}</Text>
                <ChevronDown size={18} color="#6B7280" />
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
                        style={styles.dropdownOption}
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
              <ChevronDown size={18} color="#6B7280" />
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
                      style={styles.dropdownOption}
                      onPress={() => {
                        setSelectedYear(y);
                        setYearDropdownOpen(false);
                      }}
                    >
                      <Text
                        style={[styles.dropdownOptionText, selectedYear === y && styles.dropdownOptionTextSelected]}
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
      <View style={styles.legend}>
        <Text style={styles.legendText}>
          {legendSubtitle ? (
            <>
              <Text style={styles.legendBold}>{legendSubtitle}</Text>
              {' · '}
              <Text style={styles.legendBold}>{totalInView}</Text> purchases ({data.length} {periodUnit})
            </>
          ) : (
            <>
              Total in view: <Text style={styles.legendBold}>{totalInView}</Text> purchases ({data.length} {periodUnit})
            </>
          )}
        </Text>
      </View>
      {data.length === 0 ? (
        <View style={styles.chartPlaceholder}>
          <Text style={styles.emptyText}>No purchases in this period.</Text>
        </View>
      ) : (
        <View style={styles.chartContainer}>
          <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
            <Line
              x1={PAD_LEFT}
              y1={scaleY(0)}
              x2={PAD_LEFT + PLOT_W}
              y2={scaleY(0)}
              stroke="#E5E7EB"
              strokeWidth={1}
              strokeDasharray="4,2"
            />
            <Path
              d={pathD}
              stroke="#166534"
              strokeWidth={2.5}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {data.map((d, i) => (
              <Circle
                key={`${d.date}-${i}`}
                cx={scaleX(i)}
                cy={scaleY(d.count)}
                r={4}
                fill="#166534"
                stroke="#FFFFFF"
                strokeWidth={1.5}
              />
            ))}
          </Svg>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator
            style={styles.xLabelsScroll}
            contentContainerStyle={[
              styles.xLabelsScrollContent,
              { width: Math.max(CHART_WIDTH, data.length * X_LABEL_MIN_WIDTH) },
            ]}
          >
            {data.map((d, i) => (
              <Text key={`${d.date}-${i}`} style={[styles.xLabel, { width: X_LABEL_MIN_WIDTH }]} numberOfLines={1}>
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
    marginBottom: 10,
  },
  legendText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  legendBold: {
    fontWeight: '700',
    color: '#166534',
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

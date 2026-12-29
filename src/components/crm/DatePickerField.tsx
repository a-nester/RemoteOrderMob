import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { toIsoDate } from '../../utils/price.utils';

const MONTH_NAMES_UK = [
  'Січень',
  'Лютий',
  'Березень',
  'Квітень',
  'Травень',
  'Червень',
  'Липень',
  'Серпень',
  'Вересень',
  'Жовтень',
  'Листопад',
  'Грудень',
];

const WEEKDAYS_UK = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

export function parseIsoDateParts(iso?: string): { year: number; month: number; day: number } | null {
  if (!iso) return null;
  const clean = iso.trim().slice(0, 10);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1; // 0-based
  const day = Number(m[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export function formatIsoToDisplay(iso?: string): string {
  const p = parseIsoDateParts(iso);
  if (!p) return iso || '';
  const dd = String(p.day).padStart(2, '0');
  const mm = String(p.month + 1).padStart(2, '0');
  return `${dd}.${mm}.${p.year}`;
}

function buildIso(year: number, month: number, day: number): string {
  const mm = String(month + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

interface CalendarModalProps {
  visible: boolean;
  value?: string;
  title?: string;
  allowClear?: boolean;
  minDate?: string;
  maxDate?: string;
  onSelect: (isoDate: string) => void;
  onClose: () => void;
}

export const CalendarModal: React.FC<CalendarModalProps> = ({
  visible,
  value,
  title = 'Оберіть дату',
  allowClear = false,
  minDate,
  maxDate,
  onSelect,
  onClose,
}) => {
  const { colors, isDark } = useTheme();
  const todayIso = toIsoDate(new Date());
  const todayParts = parseIsoDateParts(todayIso)!;

  const initialParts = parseIsoDateParts(value) || todayParts;
  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month);
  const [pickerMode, setPickerMode] = useState<'days' | 'yearMonth'>('days');

  useEffect(() => {
    if (visible) {
      const p = parseIsoDateParts(value) || parseIsoDateParts(toIsoDate(new Date()))!;
      setViewYear(p.year);
      setViewMonth(p.month);
      setPickerMode('days');
    }
  }, [visible, value]);

  const selectedIso = useMemo(() => {
    const p = parseIsoDateParts(value);
    return p ? buildIso(p.year, p.month, p.day) : '';
  }, [value]);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    // Monday = 0 ... Sunday = 6
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: {
      iso: string;
      day: number;
      inCurrentMonth: boolean;
    }[] = [];

    // Leading days from previous month
    const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
    const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      cells.push({
        iso: buildIso(prevYear, prevMonth, d),
        day: d,
        inCurrentMonth: false,
      });
    }

    // Days in current month
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        iso: buildIso(viewYear, viewMonth, d),
        day: d,
        inCurrentMonth: true,
      });
    }

    // Trailing days from next month to fill full weeks (35 or 42 cells)
    const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
    const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
    const remainder = cells.length % 7;
    if (remainder !== 0) {
      const needed = 7 - remainder;
      for (let d = 1; d <= needed; d++) {
        cells.push({
          iso: buildIso(nextYear, nextMonth, d),
          day: d,
          inCurrentMonth: false,
        });
      }
    }

    return cells;
  }, [viewYear, viewMonth]);

  const years = useMemo(() => {
    const base = todayParts.year;
    const list: number[] = [];
    for (let y = base - 5; y <= base + 3; y++) {
      list.push(y);
    }
    return list;
  }, [todayParts.year]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const isDisabledDay = (iso: string) => {
    if (minDate && iso < minDate) return true;
    if (maxDate && iso > maxDate) return true;
    return false;
  };

  const handlePickDay = (iso: string) => {
    if (isDisabledDay(iso)) return;
    onSelect(iso);
    onClose();
  };

  const surfaceSubtle = isDark ? '#1F2937' : '#F3F4F6';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity
        style={styles.backdrop}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={[
            styles.dialog,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>{title}</Text>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Month / Year Navigation Bar */}
          <View style={styles.monthNav}>
            <TouchableOpacity
              onPress={goPrevMonth}
              style={[styles.navArrow, { backgroundColor: surfaceSubtle }]}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Ionicons name="chevron-back" size={20} color={colors.text} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                setPickerMode((m) => (m === 'days' ? 'yearMonth' : 'days'))
              }
              style={[styles.monthTitleBtn, { backgroundColor: surfaceSubtle }]}
              activeOpacity={0.75}
            >
              <Text style={[styles.monthTitleText, { color: colors.text }]}>
                {MONTH_NAMES_UK[viewMonth]} {viewYear}
              </Text>
              <Ionicons
                name={pickerMode === 'days' ? 'chevron-down' : 'chevron-up'}
                size={16}
                color={colors.primary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={goNextMonth}
              style={[styles.navArrow, { backgroundColor: surfaceSubtle }]}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Ionicons name="chevron-forward" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          {pickerMode === 'yearMonth' ? (
            <View style={styles.ymWrap}>
              {/* Year Pills */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.yearRow}
              >
                {years.map((y) => {
                  const active = y === viewYear;
                  return (
                    <TouchableOpacity
                      key={y}
                      onPress={() => setViewYear(y)}
                      style={[
                        styles.yearPill,
                        {
                          backgroundColor: active ? colors.primary : surfaceSubtle,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.yearPillText,
                          { color: active ? '#FFFFFF' : colors.text },
                        ]}
                      >
                        {y}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Months Grid */}
              <View style={styles.monthsGrid}>
                {MONTH_NAMES_UK.map((name, idx) => {
                  const active = idx === viewMonth;
                  return (
                    <TouchableOpacity
                      key={name}
                      onPress={() => {
                        setViewMonth(idx);
                        setPickerMode('days');
                      }}
                      style={[
                        styles.monthCell,
                        {
                          backgroundColor: active ? colors.primary : surfaceSubtle,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.monthCellText,
                          { color: active ? '#FFFFFF' : colors.text },
                        ]}
                        numberOfLines={1}
                      >
                        {name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ) : (
            <View style={styles.calendarBody}>
              {/* Weekday headers */}
              <View style={styles.weekRow}>
                {WEEKDAYS_UK.map((wd, idx) => (
                  <View key={wd} style={styles.weekCell}>
                    <Text
                      style={[
                        styles.weekText,
                        idx >= 5 && { color: '#EF4444' },
                      ]}
                    >
                      {wd}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Day cells */}
              <View style={styles.daysGrid}>
                {calendarCells.map((cell, idx) => {
                  const isSelected = cell.iso === selectedIso;
                  const isToday = cell.iso === todayIso;
                  const disabled = isDisabledDay(cell.iso);
                  const isWeekend = idx % 7 >= 5;

                  return (
                    <TouchableOpacity
                      key={`${cell.iso}-${idx}`}
                      disabled={disabled}
                      onPress={() => handlePickDay(cell.iso)}
                      activeOpacity={0.7}
                      style={styles.dayCellOuter}
                    >
                      <View
                        style={[
                          styles.dayCellInner,
                          isToday &&
                            !isSelected && {
                              borderWidth: 1.5,
                              borderColor: colors.primary,
                            },
                          isSelected && { backgroundColor: colors.primary },
                          disabled && { opacity: 0.3 },
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayText,
                            {
                              color: isSelected
                                ? '#FFFFFF'
                                : !cell.inCurrentMonth
                                ? isDark
                                  ? '#4B5563'
                                  : '#9CA3AF'
                                : isWeekend
                                ? '#EF4444'
                                : colors.text,
                              fontWeight: isSelected || isToday ? '700' : '500',
                            },
                          ]}
                        >
                          {cell.day}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Footer Quick Actions */}
          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <TouchableOpacity
              onPress={() => {
                onSelect(todayIso);
                onClose();
              }}
              style={[styles.footerBtn, { backgroundColor: surfaceSubtle }]}
            >
              <Ionicons name="today-outline" size={16} color={colors.primary} />
              <Text style={[styles.footerBtnText, { color: colors.primary }]}>
                Сьогодні
              </Text>
            </TouchableOpacity>

            <View style={styles.footerRight}>
              {allowClear && !!selectedIso && (
                <TouchableOpacity
                  onPress={() => {
                    onSelect('');
                    onClose();
                  }}
                  style={[styles.footerBtn, { backgroundColor: isDark ? '#3F1D1D' : '#FEE2E2' }]}
                >
                  <Text style={[styles.footerBtnText, { color: '#DC2626' }]}>
                    Очистити
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={onClose}
                style={[styles.footerBtn, { backgroundColor: surfaceSubtle }]}
              >
                <Text style={[styles.footerBtnText, { color: colors.text }]}>
                  Закрити
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

interface DatePickerFieldProps {
  label?: string;
  value: string;
  onChange: (isoDate: string) => void;
  placeholder?: string;
  disabled?: boolean;
  allowClear?: boolean;
  compact?: boolean;
  minDate?: string;
  maxDate?: string;
  style?: ViewStyle;
}

export const DatePickerField: React.FC<DatePickerFieldProps> = ({
  label,
  value,
  onChange,
  placeholder = 'Оберіть дату',
  disabled = false,
  allowClear = false,
  compact = false,
  minDate,
  maxDate,
  style,
}) => {
  const { colors, isDark } = useTheme();
  const [open, setOpen] = useState(false);

  const displayText = value ? formatIsoToDisplay(value) : '';

  return (
    <View style={[styles.fieldWrap, style]}>
      {label ? (
        <Text
          style={[
            compact ? styles.compactLabel : styles.fieldLabel,
            { color: colors.text },
          ]}
        >
          {label}
        </Text>
      ) : null}

      <TouchableOpacity
        disabled={disabled}
        activeOpacity={0.75}
        onPress={() => setOpen(true)}
        style={[
          compact ? styles.compactBox : styles.fieldBox,
          {
            backgroundColor: isDark ? '#1F2937' : '#F9FAFB',
            borderColor: colors.border,
            opacity: disabled ? 0.6 : 1,
          },
        ]}
      >
        <Ionicons
          name="calendar-outline"
          size={compact ? 16 : 18}
          color={value ? colors.primary : '#9CA3AF'}
        />
        <Text
          style={[
            compact ? styles.compactValue : styles.fieldValue,
            { color: displayText ? colors.text : '#9CA3AF' },
          ]}
          numberOfLines={1}
        >
          {displayText || placeholder}
        </Text>
        {allowClear && !!value && !disabled ? (
          <TouchableOpacity
            onPress={() => onChange('')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close-circle" size={16} color="#9CA3AF" />
          </TouchableOpacity>
        ) : (
          <Ionicons name="chevron-down" size={15} color="#9CA3AF" />
        )}
      </TouchableOpacity>

      <CalendarModal
        visible={open}
        value={value}
        title={label || 'Оберіть дату'}
        allowClear={allowClear}
        minDate={minDate}
        maxDate={maxDate}
        onSelect={onChange}
        onClose={() => setOpen(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  fieldWrap: {
    flexShrink: 1,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.72,
    marginBottom: 4,
  },
  compactLabel: {
    fontSize: 11,
    opacity: 0.7,
    marginBottom: 4,
  },
  fieldBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 42,
  },
  compactBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 7,
    minHeight: 36,
  },
  fieldValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  compactValue: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 8,
  },
  navArrow: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 36,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  monthTitleText: {
    fontSize: 15,
    fontWeight: '700',
  },
  calendarBody: {
    paddingHorizontal: 10,
    paddingBottom: 10,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekCell: {
    width: '14.2857%',
    alignItems: 'center',
    paddingVertical: 6,
  },
  weekText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCellOuter: {
    width: '14.2857%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
  },
  dayCellInner: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: 14,
  },
  ymWrap: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    gap: 10,
  },
  yearRow: {
    gap: 6,
    paddingVertical: 4,
  },
  yearPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
  },
  yearPillText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  monthsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  monthCell: {
    width: '31%',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  monthCellText: {
    fontSize: 13,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
  },
  footerBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});

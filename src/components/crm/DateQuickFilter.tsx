import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { toIsoDate } from '../../utils/price.utils';
import { DatePickerField } from './DatePickerField';

export type DatePreset = 'today' | 'week' | 'month' | 'quarter' | 'year' | 'all' | 'custom';

interface DateQuickFilterProps {
  startDate: string;
  endDate: string;
  onChange: (startDate: string, endDate: string) => void;
  showExtendedPresets?: boolean;
}

export function getPresetDates(preset: DatePreset): { start: string; end: string } {
  const now = new Date();
  const today = toIsoDate(now);

  if (preset === 'today') {
    return { start: today, end: today };
  }
  if (preset === 'week') {
    const d = new Date(now);
    const day = d.getDay() || 7;
    d.setDate(d.getDate() - (day - 1));
    return { start: toIsoDate(d), end: today };
  }
  if (preset === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { start: toIsoDate(start), end: today };
  }
  if (preset === 'quarter') {
    const qStartMonth = Math.floor(now.getMonth() / 3) * 3;
    const start = new Date(now.getFullYear(), qStartMonth, 1);
    return { start: toIsoDate(start), end: today };
  }
  if (preset === 'year') {
    const start = new Date(now.getFullYear(), 0, 1);
    return { start: toIsoDate(start), end: today };
  }
  return { start: '', end: '' };
}

export const DateQuickFilter: React.FC<DateQuickFilterProps> = ({
  startDate,
  endDate,
  onChange,
  showExtendedPresets = false,
}) => {
  const { colors, isDark } = useTheme();
  const [showCustom, setShowCustom] = useState(false);

  const presets: { key: DatePreset; label: string }[] = showExtendedPresets
    ? [
        { key: 'today', label: 'Сьогодні' },
        { key: 'week', label: 'Тиждень' },
        { key: 'month', label: 'Місяць' },
        { key: 'quarter', label: 'Квартал' },
        { key: 'year', label: 'Рік' },
        { key: 'all', label: 'Всі' },
      ]
    : [
        { key: 'today', label: 'Сьогодні' },
        { key: 'week', label: 'Тиждень' },
        { key: 'month', label: 'Місяць' },
        { key: 'all', label: 'Всі' },
      ];

  const isPresetActive = (key: DatePreset) => {
    const { start, end } = getPresetDates(key);
    return start === startDate && end === endDate;
  };

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {presets.map((p) => {
          const active = isPresetActive(p.key);
          return (
            <TouchableOpacity
              key={p.key}
              onPress={() => {
                const { start, end } = getPresetDates(p.key);
                onChange(start, end);
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: active
                    ? colors.primary
                    : isDark
                    ? '#374151'
                    : '#E5E7EB',
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? '#FFFFFF' : colors.text },
                ]}
              >
                {p.label}
              </Text>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          onPress={() => setShowCustom((v) => !v)}
          style={[
            styles.chip,
            {
              backgroundColor: showCustom
                ? colors.primary
                : isDark
                ? '#374151'
                : '#E5E7EB',
            },
          ]}
        >
          <Ionicons
            name="calendar-outline"
            size={14}
            color={showCustom ? '#FFFFFF' : colors.text}
            style={{ marginRight: 4 }}
          />
          <Text
            style={[
              styles.chipText,
              { color: showCustom ? '#FFFFFF' : colors.text },
            ]}
          >
            Період
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {showCustom && (
        <View
          style={[
            styles.customRow,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <DatePickerField
            label="Від"
            value={startDate}
            onChange={(iso) => onChange(iso, endDate)}
            placeholder="Початок"
            allowClear
            compact
            maxDate={endDate || undefined}
            style={styles.dateField}
          />
          <DatePickerField
            label="До"
            value={endDate}
            onChange={(iso) => onChange(startDate, iso)}
            placeholder="Кінець"
            allowClear
            compact
            minDate={startDate || undefined}
            style={styles.dateField}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    gap: 8,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  customRow: {
    flexDirection: 'row',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  dateField: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 11,
    opacity: 0.7,
    marginBottom: 4,
  },
  dateInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 14,
  },
});

import React, { createContext, useContext, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  EdgeInsets,
  SafeAreaInsetsContext,
  initialWindowMetrics,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';

/**
 * Preserves the real window-level safe area insets even inside CrmShell,
 * where SafeAreaInsetsContext has top=0 because WorkspaceTabStrip already
 * occupies the top safe area. Full-screen Modals read this context so their
 * headers never clip behind the iPhone Dynamic Island / status bar.
 */
export const WindowSafeAreaContext = createContext<EdgeInsets | null>(null);

export function useWindowSafeAreaInsets(): EdgeInsets {
  const fromCtx = useContext(WindowSafeAreaContext);
  const current = useSafeAreaInsets();
  if (fromCtx) return fromCtx;
  if (current.top > 0) return current;
  return initialWindowMetrics?.insets ?? current;
}

export const ModalSafeArea: React.FC<{
  children: React.ReactNode;
  headerBackgroundColor?: string;
}> = ({ children, headerBackgroundColor }) => {
  const { colors } = useTheme();
  const windowInsets = useWindowSafeAreaInsets();
  const zeroTopInsets = useMemo(() => ({ ...windowInsets, top: 0 }), [windowInsets]);
  const topPad =
    windowInsets.top > 0
      ? windowInsets.top
      : Platform.OS === 'ios'
      ? 54
      : 0;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: headerBackgroundColor ?? colors.card,
        paddingTop: topPad,
      }}
    >
      <SafeAreaInsetsContext.Provider value={zeroTopInsets}>
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          {children}
        </View>
      </SafeAreaInsetsContext.Provider>
    </View>
  );
};

export interface HeaderAction {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  color?: string;
  label?: string;
  disabled?: boolean;
}

interface ScreenHeaderProps {
  title: string;
  titleNode?: React.ReactNode;
  subtitle?: string;
  onBack?: () => void;
  actions?: HeaderAction[];
  style?: ViewStyle;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  titleNode,
  subtitle,
  onBack,
  actions = [],
  style,
}) => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top > 0 ? insets.top + 6 : 10,
          backgroundColor: colors.card,
          borderBottomColor: colors.border,
        },
        style,
      ]}
    >
      <View style={styles.leftRow}>
        {onBack && (
          <TouchableOpacity
            onPress={onBack}
            style={styles.backBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
        )}
        <View style={styles.titleWrap}>
          {titleNode ? (
            titleNode
          ) : (
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
              {title}
            </Text>
          )}
          {subtitle ? (
            <Text style={[styles.subtitle, { color: colors.text }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {actions.length > 0 && (
        <View style={styles.actionsRow}>
          {actions.map((act, idx) => (
            <TouchableOpacity
              key={idx}
              onPress={act.onPress}
              disabled={act.disabled}
              style={[styles.actionBtn, act.disabled && { opacity: 0.4 }]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name={act.icon} size={22} color={act.color || colors.primary} />
              {act.label ? (
                <Text style={[styles.actionLabel, { color: act.color || colors.primary }]}>
                  {act.label}
                </Text>
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  backBtn: {
    padding: 4,
    marginRight: 10,
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    opacity: 0.65,
    marginTop: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
});

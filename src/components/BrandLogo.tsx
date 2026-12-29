import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export type EcosystemVariant = 'core' | 'mobile' | 'client' | 'monochrome';
export type BrandBadge = 'CORE' | 'ERP' | 'MOBILE' | 'CLIENT' | false;
export type BrandLogoSize = 'sm' | 'md' | 'lg';

interface BrandLogoProps {
  variant?: EcosystemVariant;
  badge?: BrandBadge;
  size?: BrandLogoSize;
  showWordmark?: boolean;
}

const MARK_SOURCES = {
  light: require('../../assets/brand/mark-light.png'),
  dark: require('../../assets/brand/mark-dark.png'),
  client: require('../../assets/brand/mark-client.png'),
  mono: require('../../assets/brand/mark-mono.png'),
};

const SIZE_CONFIG: Record<
  BrandLogoSize,
  { icon: number; fontSize: number; badgeFont: number; badgePadH: number; badgePadV: number; gap: number }
> = {
  sm: { icon: 24, fontSize: 16, badgeFont: 8.5, badgePadH: 6, badgePadV: 2, gap: 7 },
  md: { icon: 30, fontSize: 20, badgeFont: 9.5, badgePadH: 7, badgePadV: 2.5, gap: 9 },
  lg: { icon: 42, fontSize: 25, badgeFont: 10.5, badgePadH: 8, badgePadV: 3, gap: 11 },
};

const DEFAULT_BADGE: Record<EcosystemVariant, BrandBadge> = {
  core: 'CORE',
  mobile: 'MOBILE',
  client: 'CLIENT',
  monochrome: false,
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'mobile',
  badge,
  size = 'md',
  showWordmark = true,
}) => {
  const { isDark } = useTheme();
  const cfg = SIZE_CONFIG[size];
  const resolvedBadge = badge === undefined ? DEFAULT_BADGE[variant] : badge;

  const markSource =
    variant === 'monochrome'
      ? MARK_SOURCES.mono
      : variant === 'client'
      ? MARK_SOURCES.client
      : isDark
      ? MARK_SOURCES.dark
      : MARK_SOURCES.light;

  const wordmarkColor =
    variant === 'monochrome' ? '#000000' : isDark ? '#F8FAFC' : '#0F172A';

  return (
    <View style={[styles.row, { gap: cfg.gap }]}>
      <Image
        source={markSource}
        style={{ width: cfg.icon, height: cfg.icon }}
        resizeMode="contain"
        accessibilityLabel="RemoteOrder"
      />
      {showWordmark && (
        <View style={styles.textGroup}>
          <Text
            style={[
              styles.wordmark,
              {
                fontSize: cfg.fontSize,
                color: wordmarkColor,
              },
            ]}
            numberOfLines={1}
          >
            RemoteOrder
          </Text>
          {resolvedBadge ? (
            <View
              style={[
                styles.badge,
                {
                  paddingHorizontal: cfg.badgePadH,
                  paddingVertical: cfg.badgePadV,
                  backgroundColor:
                    variant === 'monochrome'
                      ? '#FFFFFF'
                      : isDark
                      ? '#1E293B'
                      : '#F1F5F9',
                  borderColor:
                    variant === 'monochrome'
                      ? '#000000'
                      : isDark
                      ? '#475569'
                      : '#CBD5E1',
                },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  {
                    fontSize: cfg.badgeFont,
                    color:
                      variant === 'monochrome'
                        ? '#000000'
                        : isDark
                        ? '#CBD5E1'
                        : '#475569',
                  },
                ]}
              >
                {resolvedBadge}
              </Text>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  wordmark: {
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  badge: {
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
});

export default BrandLogo;

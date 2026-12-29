import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  Alert,
  StyleSheet,
  LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import {
  CrmRoute,
  HOME_TAB_ID,
  WorkspaceTab,
  getRouteMeta,
} from '../../navigation/crmNavigation';

export interface QuickLaunchItem {
  title: string;
  subtitle?: string;
  category: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  route: CrmRoute;
}

interface WorkspaceTabStripProps {
  tabs: WorkspaceTab[];
  activeTabId: string;
  topPadding: number;
  quickLaunchItems: QuickLaunchItem[];
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onCloseOtherTabs: (keepTabId: string) => void;
  onCloseAllTabs: () => void;
  onOpenRoute: (route: CrmRoute) => void;
}

export const WorkspaceTabStrip: React.FC<WorkspaceTabStripProps> = ({
  tabs,
  activeTabId,
  topPadding,
  quickLaunchItems,
  onSelectTab,
  onCloseTab,
  onCloseOtherTabs,
  onCloseAllTabs,
  onOpenRoute,
}) => {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const tabLayoutsRef = useRef<Record<string, { x: number; width: number }>>({});
  const scrollWidthRef = useRef<number>(0);

  const [launcherOpen, setLauncherOpen] = useState(false);
  const [search, setSearch] = useState('');

  const openDocTabs = useMemo(() => tabs.filter((t) => !t.pinned), [tabs]);
  const isHomeActive = activeTabId === HOME_TAB_ID;
  const compactHome = openDocTabs.length >= 2;

  // Auto-scroll active tab into view when switching or opening a tab
  useEffect(() => {
    if (activeTabId === HOME_TAB_ID) return;
    const timer = setTimeout(() => {
      const layout = tabLayoutsRef.current[activeTabId];
      if (!layout || !scrollRef.current) return;
      const viewport = scrollWidthRef.current || 260;
      const targetX = Math.max(0, layout.x - viewport / 2 + layout.width / 2);
      scrollRef.current.scrollTo({ x: targetX, animated: true });
    }, 50);
    return () => clearTimeout(timer);
  }, [activeTabId, openDocTabs.length]);

  const handleTabLayout = (tabId: string, e: LayoutChangeEvent) => {
    tabLayoutsRef.current[tabId] = {
      x: e.nativeEvent.layout.x,
      width: e.nativeEvent.layout.width,
    };
  };

  const handleTabLongPress = (tab: WorkspaceTab) => {
    if (tab.pinned) {
      if (openDocTabs.length === 0) return;
      Alert.alert('Вкладки', `Відкрито вкладок: ${openDocTabs.length}`, [
        { text: 'Закрити всі вкладки', style: 'destructive', onPress: onCloseAllTabs },
        { text: 'Скасувати', style: 'cancel' },
      ]);
      return;
    }

    const title = tab.customTitle || (tab.route ? getRouteMeta(tab.route).title : 'Вкладка');
    const buttons: { text: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void }[] = [
      { text: 'Закрити вкладку', style: 'destructive', onPress: () => onCloseTab(tab.id) },
    ];
    if (openDocTabs.length > 1) {
      buttons.push({
        text: 'Закрити інші вкладки',
        onPress: () => onCloseOtherTabs(tab.id),
      });
      buttons.push({
        text: 'Закрити всі вкладки',
        style: 'destructive',
        onPress: onCloseAllTabs,
      });
    }
    buttons.push({ text: 'Скасувати', style: 'cancel' });

    Alert.alert(title, undefined, buttons);
  };

  const groupedLaunchItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? quickLaunchItems.filter(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
            item.category.toLowerCase().includes(q)
        )
      : quickLaunchItems;

    const groups: { category: string; items: QuickLaunchItem[] }[] = [];
    const map = new Map<string, QuickLaunchItem[]>();
    for (const item of filtered) {
      if (!map.has(item.category)) {
        const arr: QuickLaunchItem[] = [];
        map.set(item.category, arr);
        groups.push({ category: item.category, items: arr });
      }
      map.get(item.category)!.push(item);
    }
    return groups;
  }, [quickLaunchItems, search]);

  const stripBg = isDark ? '#0F172A' : '#E5E7EB';
  const inactiveTabBg = isDark ? '#1E293B' : '#F3F4F6';
  const inactiveTextColor = isDark ? '#94A3B8' : '#4B5563';
  const borderCol = isDark ? '#334155' : '#D1D5DB';

  return (
    <>
      <View
        style={[
          styles.stripOuter,
          {
            paddingTop: topPadding,
            backgroundColor: stripBg,
            borderBottomColor: borderCol,
          },
        ]}
      >
        <View style={styles.stripRow}>
          {/* Pinned Home Tab */}
          <TouchableOpacity
            onPress={() => onSelectTab(HOME_TAB_ID)}
            onLongPress={() => handleTabLongPress(tabs[0])}
            activeOpacity={0.78}
            style={[
              styles.homeTab,
              {
                backgroundColor: isHomeActive ? colors.card : inactiveTabBg,
                borderColor: isHomeActive ? borderCol : 'transparent',
                borderTopColor: isHomeActive ? colors.primary : 'transparent',
                borderTopWidth: isHomeActive ? 2.5 : 1,
                borderBottomColor: isHomeActive ? colors.card : borderCol,
              },
            ]}
          >
            <Ionicons
              name={isHomeActive ? 'home' : 'home-outline'}
              size={15}
              color={isHomeActive ? colors.primary : inactiveTextColor}
            />
            {!compactHome && (
              <Text
                style={[
                  styles.tabTitle,
                  {
                    color: isHomeActive ? colors.text : inactiveTextColor,
                    fontWeight: isHomeActive ? '700' : '500',
                  },
                ]}
                numberOfLines={1}
              >
                Головна
              </Text>
            )}
          </TouchableOpacity>

          {/* Scrollable Open Workspace Tabs */}
          <ScrollView
            ref={scrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            onLayout={(e) => {
              scrollWidthRef.current = e.nativeEvent.layout.width;
            }}
          >
            {openDocTabs.map((tab) => {
              const active = tab.id === activeTabId;
              const meta = tab.route ? getRouteMeta(tab.route) : null;
              const label = tab.customTitle || meta?.title || 'Вкладка';
              const accent = meta?.color || colors.primary;

              return (
                <TouchableOpacity
                  key={tab.id}
                  onLayout={(e) => handleTabLayout(tab.id, e)}
                  onPress={() => onSelectTab(tab.id)}
                  onLongPress={() => handleTabLongPress(tab)}
                  activeOpacity={0.8}
                  style={[
                    styles.tabItem,
                    {
                      backgroundColor: active ? colors.card : inactiveTabBg,
                      borderColor: active ? borderCol : 'transparent',
                      borderTopColor: active ? accent : 'transparent',
                      borderTopWidth: active ? 2.5 : 1,
                      borderBottomColor: active ? colors.card : borderCol,
                    },
                  ]}
                >
                  {meta && (
                    <Ionicons
                      name={meta.icon}
                      size={14}
                      color={active ? accent : inactiveTextColor}
                    />
                  )}
                  <Text
                    style={[
                      styles.tabTitle,
                      {
                        color: active ? colors.text : inactiveTextColor,
                        fontWeight: active ? '700' : '500',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {label}
                  </Text>
                  {tab.isDirty && <View style={styles.dirtyDot} />}
                  <TouchableOpacity
                    onPress={() => onCloseTab(tab.id)}
                    hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
                    style={[
                      styles.closeBtn,
                      {
                        backgroundColor: active
                          ? isDark
                            ? 'rgba(255,255,255,0.08)'
                            : 'rgba(0,0,0,0.06)'
                          : 'transparent',
                      },
                    ]}
                  >
                    <Ionicons
                      name="close"
                      size={13}
                      color={active ? colors.text : inactiveTextColor}
                    />
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Right-Pinned Quick Open (+) Button */}
          <TouchableOpacity
            onPress={() => {
              setSearch('');
              setLauncherOpen(true);
            }}
            activeOpacity={0.75}
            style={[
              styles.addTabBtn,
              {
                backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                borderColor: borderCol,
              },
            ]}
            hitSlop={{ top: 6, bottom: 6, left: 4, right: 6 }}
          >
            <Ionicons name="add" size={18} color={colors.primary} />
            {openDocTabs.length > 0 && (
              <View style={[styles.countBadge, { backgroundColor: colors.primary }]}>
                <Text style={styles.countBadgeText}>{openDocTabs.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Quick Open / Open Tabs Manager Modal */}
      <Modal
        visible={launcherOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setLauncherOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.background,
                paddingBottom: Math.max(insets.bottom, 14),
              },
            ]}
          >
            {/* Modal Header */}
            <View
              style={[
                styles.modalHeader,
                { backgroundColor: colors.card, borderBottomColor: colors.border },
              ]}
            >
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Нова вкладка
              </Text>
              <TouchableOpacity
                onPress={() => setLauncherOpen(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {/* Search */}
            <View
              style={[
                styles.searchWrap,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Ionicons name="search" size={18} color="#9CA3AF" />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Пошук розділу, документа або звіту..."
                placeholderTextColor="#9CA3AF"
                style={[styles.searchInput, { color: colors.text }]}
                autoCorrect={false}
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Ionicons name="close-circle" size={18} color="#9CA3AF" />
                </TouchableOpacity>
              )}
            </View>

            <ScrollView
              contentContainerStyle={styles.modalScroll}
              keyboardShouldPersistTaps="handled"
            >
              {/* Currently Open Tabs */}
              {!search.trim() && openDocTabs.length > 0 && (
                <View style={styles.openTabsSection}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionLabel}>
                      Відкриті вкладки ({openDocTabs.length})
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        setLauncherOpen(false);
                        onCloseAllTabs();
                      }}
                    >
                      <Text style={styles.closeAllText}>Закрити всі</Text>
                    </TouchableOpacity>
                  </View>
                  <View
                    style={[
                      styles.openTabsCard,
                      { backgroundColor: colors.card, borderColor: colors.border },
                    ]}
                  >
                    {openDocTabs.map((tab, idx) => {
                      const active = tab.id === activeTabId;
                      const meta = tab.route ? getRouteMeta(tab.route) : null;
                      const label = tab.customTitle || meta?.title || 'Вкладка';
                      return (
                        <View
                          key={tab.id}
                          style={[
                            styles.openTabRow,
                            idx < openDocTabs.length - 1 && {
                              borderBottomWidth: StyleSheet.hairlineWidth,
                              borderBottomColor: colors.border,
                            },
                            active && {
                              backgroundColor: isDark
                                ? 'rgba(79,70,229,0.16)'
                                : 'rgba(79,70,229,0.07)',
                            },
                          ]}
                        >
                          <TouchableOpacity
                            style={styles.openTabRowMain}
                            onPress={() => {
                              setLauncherOpen(false);
                              onSelectTab(tab.id);
                            }}
                          >
                            {meta && (
                              <View
                                style={[
                                  styles.launchIconWrap,
                                  { backgroundColor: meta.color + '18' },
                                ]}
                              >
                                <Ionicons name={meta.icon} size={17} color={meta.color} />
                              </View>
                            )}
                            <Text
                              style={[
                                styles.openTabRowTitle,
                                { color: colors.text, fontWeight: active ? '700' : '500' },
                              ]}
                              numberOfLines={1}
                            >
                              {label}
                            </Text>
                            {tab.isDirty && <View style={styles.dirtyDot} />}
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => onCloseTab(tab.id)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            style={styles.openTabRowClose}
                          >
                            <Ionicons name="close" size={18} color="#9CA3AF" />
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Categorized Launch Items */}
              {groupedLaunchItems.map((group) => (
                <View key={group.category} style={styles.groupBlock}>
                  <Text style={styles.sectionLabel}>{group.category}</Text>
                  <View
                    style={[
                      styles.groupCard,
                      { backgroundColor: colors.card, borderColor: colors.border },
                    ]}
                  >
                    {group.items.map((item, idx) => (
                      <TouchableOpacity
                        key={`${group.category}-${item.title}`}
                        style={[
                          styles.launchRow,
                          idx < group.items.length - 1 && {
                            borderBottomWidth: StyleSheet.hairlineWidth,
                            borderBottomColor: colors.border,
                          },
                        ]}
                        activeOpacity={0.7}
                        onPress={() => {
                          setLauncherOpen(false);
                          onOpenRoute(item.route);
                        }}
                      >
                        <View
                          style={[
                            styles.launchIconWrap,
                            { backgroundColor: item.color + '18' },
                          ]}
                        >
                          <Ionicons name={item.icon} size={18} color={item.color} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.launchTitle, { color: colors.text }]}>
                            {item.title}
                          </Text>
                          {item.subtitle ? (
                            <Text style={styles.launchSub} numberOfLines={1}>
                              {item.subtitle}
                            </Text>
                          ) : null}
                        </View>
                        <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ))}

              {groupedLaunchItems.length === 0 && (
                <Text style={styles.emptySearch}>Нічого не знайдено</Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  stripOuter: {
    borderBottomWidth: 1,
    paddingHorizontal: 6,
  },
  stripRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    height: 38,
  },
  homeTab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 35,
    paddingHorizontal: 10,
    borderTopLeftRadius: 9,
    borderTopRightRadius: 9,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    marginBottom: -1,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    paddingRight: 4,
  },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 35,
    paddingLeft: 9,
    paddingRight: 5,
    borderTopLeftRadius: 9,
    borderTopRightRadius: 9,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    marginBottom: -1,
    maxWidth: 168,
  },
  tabTitle: {
    fontSize: 12.5,
    maxWidth: 106,
  },
  dirtyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F59E0B',
  },
  closeBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 1,
  },
  addTabBtn: {
    height: 32,
    minWidth: 32,
    paddingHorizontal: 7,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    marginBottom: 3,
  },
  countBadge: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    height: '86%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
    marginTop: 10,
    marginBottom: 4,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 11,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  modalScroll: {
    padding: 12,
    paddingBottom: 28,
  },
  openTabsSection: {
    marginBottom: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#6B7280',
    textTransform: 'uppercase',
    marginBottom: 6,
    marginLeft: 4,
  },
  closeAllText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#DC2626',
  },
  openTabsCard: {
    borderRadius: 13,
    borderWidth: 1,
    overflow: 'hidden',
  },
  openTabRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  openTabRowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  openTabRowTitle: {
    flex: 1,
    fontSize: 14,
  },
  openTabRowClose: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  groupBlock: {
    marginBottom: 14,
  },
  groupCard: {
    borderRadius: 13,
    borderWidth: 1,
    overflow: 'hidden',
  },
  launchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  launchIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  launchTitle: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  launchSub: {
    fontSize: 11.5,
    color: '#6B7280',
    marginTop: 1,
  },
  emptySearch: {
    textAlign: 'center',
    color: '#9CA3AF',
    marginTop: 32,
    fontSize: 14,
  },
});

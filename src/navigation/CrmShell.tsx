import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  BackHandler,
  Keyboard,
  Alert,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuthStore, hasUserAccess } from '../store/auth.store';
import { useOrdersStore } from '../store/orders.store';
import { useWarehouseStore } from '../store/warehouse.store';
import { useNetworkStore } from '../store/network.store';
import {
  CrmNavContext,
  CrmNavContextValue,
  CrmRoute,
  CrmTab,
  HOME_TAB_ID,
  TabMetaUpdate,
  WorkspaceTab,
  getRouteTabKey,
} from './crmNavigation';
import { ScreenHeader, WindowSafeAreaContext } from '../components/crm/ScreenHeader';
import { WorkspaceTabStrip, QuickLaunchItem } from '../components/crm/WorkspaceTabStrip';
import { BrandLogo } from '../components/BrandLogo';

// Existing mobile screens (preserving offline SQLite flows)
import CollectionPlannerScreen from '../screens/common/CollectionPlannerScreen';
import ProductsScreen from '../screens/common/ProductsScreen';
import OrdersScreen from '../screens/common/OrdersScreen';
import OrdersArchiveScreen from '../screens/common/OrdersArchiveScreen';
import { SettingsScreen } from '../screens/common/SettingsScreen';
import WarehouseListScreen from '../screens/admin/WarehouseListScreen';
import TerritoriesScreen from '../screens/admin/TerritoriesScreen';
import OrganizationSettingsScreen from '../screens/admin/OrganizationSettingsScreen';
import PriceTypesScreen from '../screens/admin/PriceTypesScreen';
import PriceDocumentsListScreen from '../screens/admin/price-documents/PriceDocumentsListScreen';
import PriceDocumentEditorScreen from '../screens/admin/price-documents/PriceDocumentEditorScreen';
import GoodsReceiptListScreen from '../screens/admin/GoodsReceiptListScreen';
import GoodsReceiptEditScreen from '../screens/admin/GoodsReceiptEditScreen';
import { CounterpartiesListScreen } from '../screens/admin/counterparties/CounterpartiesListScreen';
import { CounterpartyEditScreen } from '../screens/admin/counterparties/CounterpartyEditScreen';

// New CRM screens ported from RemoteOrderWeb
import ManagerDashboardPanel from '../screens/crm/dashboard/ManagerDashboardPanel';
import OrderDetailsScreen from '../screens/crm/documents/OrderDetailsScreen';
import RealizationsListScreen from '../screens/crm/documents/RealizationsListScreen';
import RealizationDetailsScreen from '../screens/crm/documents/RealizationDetailsScreen';
import RealizationFormScreen from '../screens/crm/documents/RealizationFormScreen';
import RouteSheetsScreen from '../screens/crm/documents/RouteSheetsScreen';
import BuyerReturnsScreen from '../screens/crm/documents/BuyerReturnsScreen';
import BuyerReturnDetailsScreen from '../screens/crm/documents/BuyerReturnDetailsScreen';
import BuyerReturnFormScreen from '../screens/crm/documents/BuyerReturnFormScreen';
import SupplierReturnsScreen from '../screens/crm/documents/SupplierReturnsScreen';
import SupplierReturnDetailsScreen from '../screens/crm/documents/SupplierReturnDetailsScreen';
import SupplierReturnFormScreen from '../screens/crm/documents/SupplierReturnFormScreen';
import InventoryCountsScreen from '../screens/crm/documents/InventoryCountsScreen';
import StockTransfersScreen from '../screens/crm/documents/StockTransfersScreen';
import CashTransactionsScreen from '../screens/crm/finance/CashTransactionsScreen';
import CashboxesScreen from '../screens/crm/finance/CashboxesScreen';
import StockBalancesReportScreen from '../screens/crm/reports/StockBalancesReportScreen';
import InventoryReportScreen from '../screens/crm/reports/InventoryReportScreen';
import SalesReportScreen from '../screens/crm/reports/SalesReportScreen';
import ReconciliationReportScreen from '../screens/crm/reports/ReconciliationReportScreen';
import CashFlowReportScreen from '../screens/crm/reports/CashFlowReportScreen';
import ClientPriceDocumentsScreen from '../screens/crm/prices/ClientPriceDocumentsScreen';
import ClientPriceDocumentEditorScreen from '../screens/crm/prices/ClientPriceDocumentEditorScreen';
import RealizationsArchiveScreen from '../screens/crm/archive/RealizationsArchiveScreen';
import UsersListScreen from '../screens/crm/admin/UsersListScreen';
import RepostDocumentsScreen from '../screens/crm/service/RepostDocumentsScreen';
import DatabaseBackupScreen from '../screens/crm/service/DatabaseBackupScreen';
import UserSessionsScreen from '../screens/crm/service/UserSessionsScreen';

const MAX_DOC_TABS = 12;

interface HubItem {
  title: string;
  subtitle?: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  route: CrmRoute;
  visible: boolean;
}

interface TabPaneProps {
  tab: WorkspaceTab;
  isActive: boolean;
  navValue: CrmNavContextValue;
  children: React.ReactNode;
}

const TabPane: React.FC<TabPaneProps> = React.memo(({ isActive, navValue, children }) => (
  <CrmNavContext.Provider value={navValue}>
    <View style={[styles.tabPane, !isActive && styles.tabPaneHidden]}>
      {children}
    </View>
  </CrmNavContext.Provider>
));

export default function CrmShell() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const loadOrders = useOrdersStore((s) => s.loadAllOrders);
  const pendingCount = useOrdersStore((s) => s.pendingCount);
  const isSyncingPending = useOrdersStore((s) => s.isSyncingPending);
  const loadWarehouses = useWarehouseStore((s) => s.loadWarehouses);
  const isOnline = useNetworkStore((s) => s.isOnline);

  const [activeTab, setActiveTab] = useState<CrmTab>('dashboard');
  const [visitedHomeTabs, setVisitedHomeTabs] = useState<CrmTab[]>(['dashboard']);
  const [dashMode, setDashMode] = useState<'planner' | 'summary'>('planner');

  // 1C / Browser-style workspace tabs
  const [workspaceTabs, setWorkspaceTabs] = useState<WorkspaceTab[]>([
    { id: HOME_TAB_ID, pinned: true },
  ]);
  const [activeWorkspaceTabId, setActiveWorkspaceTabId] = useState<string>(HOME_TAB_ID);

  const tabSeqRef = useRef(0);
  const tabsRef = useRef(workspaceTabs);
  tabsRef.current = workspaceTabs;
  const activeIdRef = useRef(activeWorkspaceTabId);
  activeIdRef.current = activeWorkspaceTabId;
  const historyRef = useRef<string[]>([HOME_TAB_ID]);

  useEffect(() => {
    loadOrders();
    loadWarehouses();
  }, [loadOrders, loadWarehouses]);

  const recordActiveTab = useCallback((nextId: string) => {
    Keyboard.dismiss();
    historyRef.current = [
      ...historyRef.current.filter((id) => id !== nextId),
      nextId,
    ];
    setActiveWorkspaceTabId(nextId);
  }, []);

  const switchWorkspaceTab = useCallback(
    (tabId: string) => {
      if (tabId === activeIdRef.current) return;
      recordActiveTab(tabId);
    },
    [recordActiveTab]
  );

  const openTabFrom = useCallback(
    (route: CrmRoute, fromTabId: string, options?: { forceNew?: boolean }) => {
      const currentTabs = tabsRef.current;

      if (!options?.forceNew) {
        const dedupeKey = getRouteTabKey(route);
        if (dedupeKey) {
          const existing = currentTabs.find(
            (t) => t.route && getRouteTabKey(t.route) === dedupeKey
          );
          if (existing) {
            recordActiveTab(existing.id);
            return;
          }
        }
      }

      const openDocCount = currentTabs.filter((t) => !t.pinned).length;
      if (openDocCount >= MAX_DOC_TABS) {
        Alert.alert(
          'Забагато відкритих вкладок',
          `Одночасно можна тримати до ${MAX_DOC_TABS} вкладок. Закрийте одну з відкритих вкладок, щоб відкрити нову.`
        );
        return;
      }

      const newId = `tab_${++tabSeqRef.current}`;
      const newTab: WorkspaceTab = {
        id: newId,
        route,
        parentTabId: fromTabId,
      };

      setWorkspaceTabs((prev) => [...prev, newTab]);
      recordActiveTab(newId);
    },
    [recordActiveTab]
  );

  const doCloseTab = useCallback(
    (tabId: string) => {
      if (tabId === HOME_TAB_ID) return;
      const currentTabs = tabsRef.current;
      const closing = currentTabs.find((t) => t.id === tabId);
      if (!closing) return;

      const remaining = currentTabs.filter((t) => t.id !== tabId);
      const remainingIds = new Set(remaining.map((t) => t.id));
      historyRef.current = historyRef.current.filter((id) => remainingIds.has(id));

      setWorkspaceTabs(remaining);

      if (activeIdRef.current === tabId) {
        let nextId = HOME_TAB_ID;
        if (closing.parentTabId && remainingIds.has(closing.parentTabId)) {
          nextId = closing.parentTabId;
        } else if (historyRef.current.length > 0) {
          nextId = historyRef.current[historyRef.current.length - 1];
        }
        recordActiveTab(nextId);
      }
    },
    [recordActiveTab]
  );

  const closeWorkspaceTab = useCallback(
    (tabId: string, options?: { force?: boolean }) => {
      if (tabId === HOME_TAB_ID) return;
      const target = tabsRef.current.find((t) => t.id === tabId);
      if (!target) return;

      if (!options?.force && target.isDirty) {
        Alert.alert(
          'Незбережені зміни',
          'У цій вкладці є незбережені зміни. Закрити вкладку без збереження?',
          [
            { text: 'Залишити', style: 'cancel' },
            {
              text: 'Закрити',
              style: 'destructive',
              onPress: () => doCloseTab(tabId),
            },
          ]
        );
        return;
      }
      doCloseTab(tabId);
    },
    [doCloseTab]
  );

  const closeOtherTabs = useCallback(
    (keepTabId: string) => {
      const currentTabs = tabsRef.current;
      const dirtyOthers = currentTabs.filter(
        (t) => !t.pinned && t.id !== keepTabId && t.isDirty
      );

      const perform = () => {
        setWorkspaceTabs((prev) => prev.filter((t) => t.pinned || t.id === keepTabId));
        historyRef.current = [HOME_TAB_ID, ...(keepTabId !== HOME_TAB_ID ? [keepTabId] : [])];
        recordActiveTab(keepTabId);
      };

      if (dirtyOthers.length > 0) {
        Alert.alert(
          'Незбережені зміни',
          `Є незбережені зміни в інших вкладках (${dirtyOthers.length}). Закрити їх?`,
          [
            { text: 'Скасувати', style: 'cancel' },
            { text: 'Закрити інші', style: 'destructive', onPress: perform },
          ]
        );
        return;
      }
      perform();
    },
    [recordActiveTab]
  );

  const closeAllTabs = useCallback(() => {
    const dirtyTabs = tabsRef.current.filter((t) => !t.pinned && t.isDirty);
    const perform = () => {
      setWorkspaceTabs((prev) => prev.filter((t) => t.pinned));
      historyRef.current = [HOME_TAB_ID];
      recordActiveTab(HOME_TAB_ID);
    };

    if (dirtyTabs.length > 0) {
      Alert.alert(
        'Незбережені зміни',
        `У ${dirtyTabs.length} вкладках є незбережені зміни. Закрити всі вкладки?`,
        [
          { text: 'Скасувати', style: 'cancel' },
          { text: 'Закрити всі', style: 'destructive', onPress: perform },
        ]
      );
      return;
    }
    perform();
  }, [recordActiveTab]);

  const replaceTabRoute = useCallback(
    (tabId: string, route: CrmRoute) => {
      if (tabId === HOME_TAB_ID) {
        openTabFrom(route, HOME_TAB_ID);
        return;
      }
      Keyboard.dismiss();
      setWorkspaceTabs((prev) =>
        prev.map((t) =>
          t.id === tabId
            ? { ...t, route, customTitle: undefined, isDirty: false }
            : t
        )
      );
    },
    [openTabFrom]
  );

  const setTabMetaFor = useCallback((tabId: string, meta: TabMetaUpdate) => {
    if (tabId === HOME_TAB_ID) return;
    setWorkspaceTabs((prev) => {
      let changed = false;
      const next = prev.map((t) => {
        if (t.id !== tabId) return t;
        const nextTitle = meta.title !== undefined ? meta.title : t.customTitle;
        const nextDirty = meta.isDirty !== undefined ? meta.isDirty : t.isDirty;
        if (nextTitle === t.customTitle && nextDirty === t.isDirty) return t;
        changed = true;
        return { ...t, customTitle: nextTitle, isDirty: nextDirty };
      });
      return changed ? next : prev;
    });
  }, []);

  const setTab = useCallback(
    (tab: CrmTab) => {
      setActiveTab(tab);
      setVisitedHomeTabs((prev) => (prev.includes(tab) ? prev : [...prev, tab]));
      recordActiveTab(HOME_TAB_ID);
    },
    [recordActiveTab]
  );

  const popToRoot = useCallback(() => {
    recordActiveTab(HOME_TAB_ID);
  }, [recordActiveTab]);

  // Android hardware Back button
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (activeIdRef.current !== HOME_TAB_ID) {
        closeWorkspaceTab(activeIdRef.current);
        return true;
      }
      if (activeTab !== 'dashboard') {
        setActiveTab('dashboard');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [activeTab, closeWorkspaceTab]);

  const isAdmin = user?.role === 'admin';
  const hasFinance = hasUserAccess(user, 'finance');

  // Documents Hub Items
  const documentHubItems: HubItem[] = useMemo(
    () =>
      [
        {
          title: 'Замовлення',
          subtitle: 'Офлайн + сервер + аналіз',
          icon: 'cart-outline' as const,
          color: '#4F46E5',
          route: { name: 'Orders' } as CrmRoute,
          visible: hasUserAccess(user, 'documents', 'orders') || !user?.permissions,
        },
        {
          title: 'Реалізації',
          subtitle: 'Накладні, ПДВ, ТТН',
          icon: 'receipt-outline' as const,
          color: '#059669',
          route: { name: 'Realizations' } as CrmRoute,
          visible: hasUserAccess(user, 'documents', 'realizations'),
        },
        {
          title: 'Маршрутні листи',
          subtitle: 'Доставка та оплати',
          icon: 'map-outline' as const,
          color: '#0284C7',
          route: { name: 'RouteSheets' } as CrmRoute,
          visible:
            hasUserAccess(user, 'documents', 'routeSheets') ||
            hasUserAccess(user, 'documents', 'realizations'),
        },
        {
          title: 'Надходження',
          subtitle: 'Прихід на склад',
          icon: 'download-outline' as const,
          color: '#7C3AED',
          route: { name: 'GoodsReceipts' } as CrmRoute,
          visible: hasUserAccess(user, 'documents', 'goodsReceipts'),
        },
        {
          title: 'Повернення покупця',
          subtitle: 'Повернення товару',
          icon: 'return-down-back-outline' as const,
          color: '#DC2626',
          route: { name: 'BuyerReturns' } as CrmRoute,
          visible: hasUserAccess(user, 'documents', 'buyerReturns'),
        },
        {
          title: 'Повернення постач.',
          subtitle: 'З імпортом повернень',
          icon: 'return-up-forward-outline' as const,
          color: '#EA580C',
          route: { name: 'SupplierReturns' } as CrmRoute,
          visible: hasUserAccess(user, 'documents', 'supplierReturns'),
        },
        {
          title: 'Інвентаризація',
          subtitle: 'Звірка залишків',
          icon: 'clipboard-outline' as const,
          color: '#0D9488',
          route: { name: 'InventoryCounts' } as CrmRoute,
          visible: hasUserAccess(user, 'documents'),
        },
        {
          title: 'Переміщення',
          subtitle: 'Між складами',
          icon: 'swap-horizontal-outline' as const,
          color: '#2563EB',
          route: { name: 'StockTransfers' } as CrmRoute,
          visible: hasUserAccess(user, 'documents'),
        },
      ].filter((i) => i.visible),
    [user]
  );

  // Quick Launch items for the "+" modal in the top tab strip
  const quickLaunchItems: QuickLaunchItem[] = useMemo(() => {
    const items: QuickLaunchItem[] = [];

    for (const doc of documentHubItems) {
      items.push({
        title: doc.title,
        subtitle: doc.subtitle,
        category: 'Документи',
        icon: doc.icon,
        color: doc.color,
        route: doc.route,
      });
    }

    // Directories
    items.push({
      title: 'Контрагенти',
      category: 'Довідники',
      icon: 'people-outline',
      color: '#4F46E5',
      route: { name: 'Counterparties' },
    });
    if (isAdmin) {
      items.push({
        title: 'Території',
        category: 'Довідники',
        icon: 'location-outline',
        color: '#0284C7',
        route: { name: 'Territories' },
      });
      items.push({
        title: 'Склади',
        category: 'Довідники',
        icon: 'business-outline',
        color: '#7C3AED',
        route: { name: 'Warehouses' },
      });
    }

    // Reports
    if (hasUserAccess(user, 'reports')) {
      if (hasUserAccess(user, 'reports', 'stockBalances')) {
        items.push({
          title: 'Залишки на складах',
          category: 'Звіти',
          icon: 'cube-outline',
          color: '#059669',
          route: { name: 'ReportStockBalances' },
        });
      }
      if (hasUserAccess(user, 'reports', 'inventory')) {
        items.push({
          title: 'Відомість по товарах',
          category: 'Звіти',
          icon: 'layers-outline',
          color: '#0D9488',
          route: { name: 'ReportInventory' },
        });
      }
      if (hasUserAccess(user, 'reports', 'sales')) {
        items.push({
          title: 'Продажі',
          category: 'Звіти',
          icon: 'bar-chart-outline',
          color: '#4F46E5',
          route: { name: 'ReportSales' },
        });
      }
      if (hasUserAccess(user, 'reports', 'reconciliation')) {
        items.push({
          title: 'Акт звірки',
          category: 'Звіти',
          icon: 'document-text-outline',
          color: '#D97706',
          route: { name: 'ReportReconciliation' },
        });
      }
      if (hasUserAccess(user, 'reports', 'cashflow')) {
        items.push({
          title: 'Рух коштів',
          category: 'Звіти',
          icon: 'wallet-outline',
          color: '#16A34A',
          route: { name: 'ReportCashFlow' },
        });
      }
    }

    // Price Editor
    if (hasUserAccess(user, 'priceEditor')) {
      if (hasUserAccess(user, 'priceEditor', 'priceSettings')) {
        items.push({
          title: 'Установка цін',
          category: 'Редактор цін',
          icon: 'pricetags-outline',
          color: '#4F46E5',
          route: { name: 'PriceDocuments' },
        });
        items.push({
          title: 'Установка цін клієнтів',
          category: 'Редактор цін',
          icon: 'person-circle-outline',
          color: '#059669',
          route: { name: 'ClientPriceDocuments' },
        });
      }
      if (hasUserAccess(user, 'priceEditor', 'priceTypes')) {
        items.push({
          title: 'Типи цін',
          category: 'Редактор цін',
          icon: 'list-outline',
          color: '#D97706',
          route: { name: 'PriceTypes' },
        });
      }
    }

    // Finance
    if (hasFinance) {
      if (hasUserAccess(user, 'finance', 'transactions')) {
        items.push({
          title: 'Каса (Операції)',
          category: 'Фінанси',
          icon: 'cash-outline',
          color: '#059669',
          route: { name: 'CashTransactions' },
        });
      }
      if (hasUserAccess(user, 'finance', 'cashboxes')) {
        items.push({
          title: 'Налаштування каси та статей',
          category: 'Фінанси',
          icon: 'card-outline',
          color: '#0284C7',
          route: { name: 'Cashboxes' },
        });
      }
    }

    // Archive, Organization, Service
    if (isAdmin) {
      items.push({
        title: 'Всі замовлення (Архів)',
        category: 'Архів',
        icon: 'archive-outline',
        color: '#6B7280',
        route: { name: 'OrdersArchive' },
      });
      items.push({
        title: 'Видалені реалізації',
        category: 'Архів',
        icon: 'trash-outline',
        color: '#DC2626',
        route: { name: 'RealizationsArchive' },
      });
      items.push({
        title: 'Основні налаштування',
        category: 'Організація',
        icon: 'storefront-outline',
        color: '#4F46E5',
        route: { name: 'OrganizationSettings' },
      });
      items.push({
        title: 'Користувачі та права',
        category: 'Організація',
        icon: 'shield-outline',
        color: '#7C3AED',
        route: { name: 'UsersList' },
      });
      items.push({
        title: 'Перепроведення документів',
        category: 'Сервіс',
        icon: 'refresh-circle-outline',
        color: '#EA580C',
        route: { name: 'RepostDocuments' },
      });
      items.push({
        title: 'Резервне копіювання',
        category: 'Сервіс',
        icon: 'cloud-done-outline',
        color: '#0284C7',
        route: { name: 'DatabaseBackup' },
      });
      items.push({
        title: 'Моніторинг сесій входу',
        category: 'Сервіс',
        icon: 'finger-print-outline',
        color: '#059669',
        route: { name: 'UserSessions' },
      });
    }

    items.push({
      title: 'Налаштування (Тема / Мова)',
      category: 'Додаток',
      icon: 'settings-outline',
      color: '#4B5563',
      route: { name: 'Settings' },
    });

    return items;
  }, [documentHubItems, isAdmin, hasFinance, user]);

  const renderStackedRoute = (route: CrmRoute, tabId: string) => {
    const closeSelf = () => closeWorkspaceTab(tabId, { force: true });
    const pushFromSelf = (nextRoute: CrmRoute) => openTabFrom(nextRoute, tabId);

    switch (route.name) {
      case 'Orders':
        return (
          <OrdersScreen
            onBack={closeSelf}
            role={user?.role}
            onOpenDetails={(orderId) => pushFromSelf({ name: 'OrderDetails', orderId })}
          />
        );
      case 'OrderDetails':
        return <OrderDetailsScreen orderId={route.orderId} />;
      case 'Realizations':
        return <RealizationsListScreen />;
      case 'RealizationDetails':
        return <RealizationDetailsScreen id={route.id} />;
      case 'RealizationForm':
        return <RealizationFormScreen id={route.id} copyFromId={route.copyFromId} />;
      case 'RouteSheets':
        return <RouteSheetsScreen />;
      case 'GoodsReceipts':
        return (
          <GoodsReceiptListScreen
            onBack={closeSelf}
            onCreateDocument={() => pushFromSelf({ name: 'GoodsReceiptEdit' })}
            onSelectDocument={(doc) => pushFromSelf({ name: 'GoodsReceiptEdit', id: doc.id })}
          />
        );
      case 'GoodsReceiptEdit':
        return <GoodsReceiptEditScreen onBack={closeSelf} receiptId={route.id} />;
      case 'BuyerReturns':
        return <BuyerReturnsScreen />;
      case 'BuyerReturnDetails':
        return <BuyerReturnDetailsScreen id={route.id} />;
      case 'BuyerReturnForm':
        return (
          <BuyerReturnFormScreen
            id={route.id}
            copyFromId={route.copyFromId}
            fromRealizationId={route.fromRealizationId}
          />
        );
      case 'SupplierReturns':
        return <SupplierReturnsScreen />;
      case 'SupplierReturnDetails':
        return <SupplierReturnDetailsScreen id={route.id} />;
      case 'SupplierReturnForm':
        return <SupplierReturnFormScreen id={route.id} copyFromId={route.copyFromId} />;
      case 'InventoryCounts':
        return <InventoryCountsScreen />;
      case 'StockTransfers':
        return <StockTransfersScreen />;
      case 'CashTransactions':
        return (
          <CashTransactionsScreen
            showBack
            prefillCounterpartyId={route.prefillCounterpartyId}
            prefillAmount={route.prefillAmount}
            prefillType={route.prefillType}
          />
        );
      case 'Cashboxes':
        return <CashboxesScreen />;
      case 'ReportStockBalances':
        return <StockBalancesReportScreen />;
      case 'ReportInventory':
        return <InventoryReportScreen />;
      case 'ReportSales':
        return <SalesReportScreen />;
      case 'ReportReconciliation':
        return <ReconciliationReportScreen />;
      case 'ReportCashFlow':
        return <CashFlowReportScreen />;
      case 'PriceTypes':
        return <PriceTypesScreen onBack={closeSelf} />;
      case 'PriceDocuments':
        return (
          <PriceDocumentsListScreen
            onBack={closeSelf}
            onCreateDocument={() => pushFromSelf({ name: 'PriceDocumentEditor' })}
            onSelectDocument={(doc) => pushFromSelf({ name: 'PriceDocumentEditor', id: doc.id })}
          />
        );
      case 'PriceDocumentEditor':
        return <PriceDocumentEditorScreen documentId={route.id} onBack={closeSelf} />;
      case 'ClientPriceDocuments':
        return <ClientPriceDocumentsScreen />;
      case 'ClientPriceDocumentEditor':
        return <ClientPriceDocumentEditorScreen id={route.id} />;
      case 'Counterparties':
        return (
          <CounterpartiesListScreen
            onBack={closeSelf}
            onCreate={() => pushFromSelf({ name: 'CounterpartyEdit' })}
            onEdit={(cp) => pushFromSelf({ name: 'CounterpartyEdit', counterparty: cp })}
          />
        );
      case 'CounterpartyEdit':
        return <CounterpartyEditScreen onBack={closeSelf} counterparty={route.counterparty} />;
      case 'OrdersArchive':
        return <OrdersArchiveScreen onBack={closeSelf} />;
      case 'RealizationsArchive':
        return <RealizationsArchiveScreen />;
      case 'OrganizationSettings':
        return <OrganizationSettingsScreen onBack={closeSelf} />;
      case 'Warehouses':
        return <WarehouseListScreen onBack={closeSelf} />;
      case 'Territories':
        return (
          <View style={{ flex: 1, backgroundColor: colors.background }}>
            <ScreenHeader title="Території" onBack={closeSelf} />
            <TerritoriesScreen />
          </View>
        );
      case 'UsersList':
        return <UsersListScreen />;
      case 'RepostDocuments':
        return <RepostDocumentsScreen />;
      case 'DatabaseBackup':
        return <DatabaseBackupScreen />;
      case 'UserSessions':
        return <UserSessionsScreen />;
      case 'Settings':
        return <SettingsScreen onBack={closeSelf} />;
      default:
        return null;
    }
  };

  const renderMenuRow = (
    title: string,
    icon: keyof typeof Ionicons.glyphMap,
    onPress: () => void,
    color = colors.primary
  ) => (
    <TouchableOpacity
      key={title}
      style={[styles.menuRow, { borderBottomColor: colors.border }]}
      onPress={onPress}
    >
      <View style={[styles.menuIconWrap, { backgroundColor: color + '18' }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={[styles.menuRowText, { color: colors.text }]}>{title}</Text>
      <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
    </TouchableOpacity>
  );

  const openFromHome = useCallback(
    (route: CrmRoute) => openTabFrom(route, HOME_TAB_ID),
    [openTabFrom]
  );

  const renderHomeSubTab = (tabKey: CrmTab) => {
    if (tabKey === 'dashboard') {
      return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <ScreenHeader
            title="RemoteOrder"
            titleNode={<BrandLogo variant="mobile" badge="MOBILE" size="sm" />}
            subtitle={user?.email}
            actions={[
              {
                icon: dashMode === 'planner' ? 'stats-chart-outline' : 'calendar-outline',
                label: dashMode === 'planner' ? 'Зведення' : 'Планувальник',
                onPress: () => setDashMode((m) => (m === 'planner' ? 'summary' : 'planner')),
              },
            ]}
          />
          {dashMode === 'planner' ? <CollectionPlannerScreen /> : <ManagerDashboardPanel />}
        </View>
      );
    }

    if (tabKey === 'documents') {
      return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <ScreenHeader title="Документи" subtitle="Операційний облік" />
          <ScrollView contentContainerStyle={styles.hubGrid}>
            {documentHubItems.map((item) => (
              <TouchableOpacity
                key={item.title}
                style={[styles.hubCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                activeOpacity={0.78}
                onPress={() => openFromHome(item.route)}
              >
                <View style={[styles.hubIcon, { backgroundColor: item.color + '18' }]}>
                  <Ionicons name={item.icon} size={26} color={item.color} />
                </View>
                <Text style={[styles.hubTitle, { color: colors.text }]} numberOfLines={2}>
                  {item.title}
                </Text>
                {item.subtitle ? (
                  <Text style={styles.hubSub} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                ) : null}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      );
    }

    if (tabKey === 'products') {
      const canPriceSettings = hasUserAccess(user, 'priceEditor', 'priceSettings');
      const canPriceTypes = hasUserAccess(user, 'priceEditor', 'priceTypes');
      return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          {(canPriceSettings || canPriceTypes) && (
            <View
              style={[
                styles.priceQuickBar,
                {
                  paddingTop: 8,
                  backgroundColor: colors.card,
                  borderBottomColor: colors.border,
                },
              ]}
            >
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {canPriceSettings && (
                  <TouchableOpacity
                    style={[styles.quickPill, { backgroundColor: isDark ? '#374151' : '#EEF2FF' }]}
                    onPress={() => openFromHome({ name: 'PriceDocuments' })}
                  >
                    <Ionicons name="pricetags-outline" size={15} color={colors.primary} />
                    <Text style={[styles.quickPillText, { color: colors.primary }]}>Установка цін</Text>
                  </TouchableOpacity>
                )}
                {canPriceSettings && (
                  <TouchableOpacity
                    style={[styles.quickPill, { backgroundColor: isDark ? '#374151' : '#ECFDF5' }]}
                    onPress={() => openFromHome({ name: 'ClientPriceDocuments' })}
                  >
                    <Ionicons name="person-outline" size={15} color="#059669" />
                    <Text style={[styles.quickPillText, { color: '#059669' }]}>Ціни клієнтів</Text>
                  </TouchableOpacity>
                )}
                {canPriceTypes && (
                  <TouchableOpacity
                    style={[styles.quickPill, { backgroundColor: isDark ? '#374151' : '#FEF3C7' }]}
                    onPress={() => openFromHome({ name: 'PriceTypes' })}
                  >
                    <Ionicons name="list-outline" size={15} color="#D97706" />
                    <Text style={[styles.quickPillText, { color: '#D97706' }]}>Типи цін</Text>
                  </TouchableOpacity>
                )}
              </ScrollView>
            </View>
          )}
          <ProductsScreen onBack={() => setTab('dashboard')} role={user?.role || 'manager'} />
        </View>
      );
    }

    if (tabKey === 'finance') {
      if (hasFinance) {
        return <CashTransactionsScreen />;
      }
      return (
        <CounterpartiesListScreen
          onBack={() => setTab('dashboard')}
          onCreate={() => openFromHome({ name: 'CounterpartyEdit' })}
          onEdit={(cp) => openFromHome({ name: 'CounterpartyEdit', counterparty: cp })}
        />
      );
    }

    // Menu Tab
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <ScreenHeader title="Меню CRM" subtitle={`${user?.email} (${user?.role})`} />
        <ScrollView contentContainerStyle={styles.menuScroll}>
          {/* Directories */}
          <Text style={styles.sectionHeader}>Довідники</Text>
          <View style={[styles.sectionBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {renderMenuRow('Контрагенти', 'people-outline', () => openFromHome({ name: 'Counterparties' }), '#4F46E5')}
            {isAdmin && renderMenuRow('Території', 'location-outline', () => openFromHome({ name: 'Territories' }), '#0284C7')}
            {isAdmin && renderMenuRow('Склади', 'business-outline', () => openFromHome({ name: 'Warehouses' }), '#7C3AED')}
          </View>

          {/* Reports */}
          {hasUserAccess(user, 'reports') && (
            <>
              <Text style={styles.sectionHeader}>Звіти</Text>
              <View style={[styles.sectionBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {hasUserAccess(user, 'reports', 'stockBalances') &&
                  renderMenuRow('Залишки на складах', 'cube-outline', () => openFromHome({ name: 'ReportStockBalances' }), '#059669')}
                {hasUserAccess(user, 'reports', 'inventory') &&
                  renderMenuRow('Відомість по товарах', 'layers-outline', () => openFromHome({ name: 'ReportInventory' }), '#0D9488')}
                {hasUserAccess(user, 'reports', 'sales') &&
                  renderMenuRow('Продажі', 'bar-chart-outline', () => openFromHome({ name: 'ReportSales' }), '#4F46E5')}
                {hasUserAccess(user, 'reports', 'reconciliation') &&
                  renderMenuRow('Акт звірки', 'document-text-outline', () => openFromHome({ name: 'ReportReconciliation' }), '#D97706')}
                {hasUserAccess(user, 'reports', 'cashflow') &&
                  renderMenuRow('Рух коштів', 'wallet-outline', () => openFromHome({ name: 'ReportCashFlow' }), '#16A34A')}
              </View>
            </>
          )}

          {/* Price Editor */}
          {hasUserAccess(user, 'priceEditor') && (
            <>
              <Text style={styles.sectionHeader}>Редактор цін</Text>
              <View style={[styles.sectionBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {hasUserAccess(user, 'priceEditor', 'priceSettings') &&
                  renderMenuRow('Установка цін', 'pricetags-outline', () => openFromHome({ name: 'PriceDocuments' }), '#4F46E5')}
                {hasUserAccess(user, 'priceEditor', 'priceSettings') &&
                  renderMenuRow('Установка цін клієнтів', 'person-circle-outline', () => openFromHome({ name: 'ClientPriceDocuments' }), '#059669')}
                {hasUserAccess(user, 'priceEditor', 'priceTypes') &&
                  renderMenuRow('Типи цін', 'list-outline', () => openFromHome({ name: 'PriceTypes' }), '#D97706')}
              </View>
            </>
          )}

          {/* Finance */}
          {hasFinance && (
            <>
              <Text style={styles.sectionHeader}>Фінанси</Text>
              <View style={[styles.sectionBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {hasUserAccess(user, 'finance', 'transactions') &&
                  renderMenuRow('Каса (Операції)', 'cash-outline', () => openFromHome({ name: 'CashTransactions' }), '#059669')}
                {hasUserAccess(user, 'finance', 'cashboxes') &&
                  renderMenuRow('Налаштування каси та статей', 'card-outline', () => openFromHome({ name: 'Cashboxes' }), '#0284C7')}
              </View>
            </>
          )}

          {/* Archive */}
          {isAdmin && (
            <>
              <Text style={styles.sectionHeader}>Архів</Text>
              <View style={[styles.sectionBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {renderMenuRow('Всі замовлення (Архів)', 'archive-outline', () => openFromHome({ name: 'OrdersArchive' }), '#6B7280')}
                {renderMenuRow('Видалені реалізації', 'trash-outline', () => openFromHome({ name: 'RealizationsArchive' }), '#DC2626')}
              </View>
            </>
          )}

          {/* Organization */}
          {isAdmin && (
            <>
              <Text style={styles.sectionHeader}>Організація</Text>
              <View style={[styles.sectionBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {renderMenuRow('Основні налаштування', 'storefront-outline', () => openFromHome({ name: 'OrganizationSettings' }), '#4F46E5')}
                {renderMenuRow('Користувачі та права', 'shield-outline', () => openFromHome({ name: 'UsersList' }), '#7C3AED')}
              </View>
            </>
          )}

          {/* Service */}
          {isAdmin && (
            <>
              <Text style={styles.sectionHeader}>Сервіс</Text>
              <View style={[styles.sectionBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {renderMenuRow('Перепроведення документів', 'refresh-circle-outline', () => openFromHome({ name: 'RepostDocuments' }), '#EA580C')}
                {renderMenuRow('Резервне копіювання', 'cloud-done-outline', () => openFromHome({ name: 'DatabaseBackup' }), '#0284C7')}
                {renderMenuRow('Моніторинг сесій входу', 'finger-print-outline', () => openFromHome({ name: 'UserSessions' }), '#059669')}
              </View>
            </>
          )}

          {/* App Settings & Logout */}
          <Text style={styles.sectionHeader}>Додаток</Text>
          <View style={[styles.sectionBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {renderMenuRow('Налаштування (Тема / Мова)', 'settings-outline', () => openFromHome({ name: 'Settings' }), '#4B5563')}
          </View>

          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Ionicons name="log-out-outline" size={20} color="#DC2626" />
            <Text style={styles.logoutText}>Вийти з акаунту</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  };

  const bottomTabs: {
    key: CrmTab;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    activeIcon: keyof typeof Ionicons.glyphMap;
  }[] = [
    { key: 'dashboard', label: 'Дашборд', icon: 'calendar-outline', activeIcon: 'calendar' },
    { key: 'documents', label: 'Документи', icon: 'documents-outline', activeIcon: 'documents' },
    { key: 'products', label: 'Товари', icon: 'cube-outline', activeIcon: 'cube' },
    hasFinance
      ? { key: 'finance', label: 'Фінанси', icon: 'wallet-outline', activeIcon: 'wallet' }
      : { key: 'finance', label: 'Клієнти', icon: 'people-outline', activeIcon: 'people' },
    { key: 'menu', label: 'Меню', icon: 'grid-outline', activeIcon: 'grid' },
  ];

  const isBannerVisible = !isOnline || pendingCount > 0 || isSyncingPending;
  const stripTopPadding = isBannerVisible ? 4 : Math.max(insets.top, 10);
  const contentInsets = useMemo(() => ({ ...insets, top: 0 }), [insets]);

  const buildNavValueForTab = (tab: WorkspaceTab): CrmNavContextValue => ({
    activeTab,
    stack: tab.route ? [tab.route] : [],
    tabs: workspaceTabs,
    activeWorkspaceTabId,
    currentTabId: tab.id,
    isTabActive: activeWorkspaceTabId === tab.id,
    setTab,
    push: (route) => openTabFrom(route, tab.id),
    replace: (route) => replaceTabRoute(tab.id, route),
    pop: () => {
      if (tab.id === HOME_TAB_ID) {
        setActiveTab('dashboard');
      } else {
        closeWorkspaceTab(tab.id, { force: true });
      }
    },
    popToRoot,
    openTab: (route, options) => openTabFrom(route, tab.id, options),
    switchWorkspaceTab,
    closeWorkspaceTab,
    closeOtherTabs,
    closeAllTabs,
    setTabMeta: (meta) => setTabMetaFor(tab.id, meta),
  });

  const isHomeActive = activeWorkspaceTabId === HOME_TAB_ID;

  return (
    <WindowSafeAreaContext.Provider value={insets}>
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Top 1C / Browser-style Workspace Tab Strip */}
      <WorkspaceTabStrip
        tabs={workspaceTabs}
        activeTabId={activeWorkspaceTabId}
        topPadding={stripTopPadding}
        quickLaunchItems={quickLaunchItems}
        onSelectTab={switchWorkspaceTab}
        onCloseTab={(id) => closeWorkspaceTab(id)}
        onCloseOtherTabs={closeOtherTabs}
        onCloseAllTabs={closeAllTabs}
        onOpenRoute={(route) => openTabFrom(route, activeWorkspaceTabId)}
      />

      {/* Keep-Alive Tab Content Body (top inset already consumed by tab strip) */}
      <SafeAreaInsetsContext.Provider value={contentInsets}>
        <View style={styles.body}>
          {workspaceTabs.map((wTab) => {
            const isActive = wTab.id === activeWorkspaceTabId;
            const navValue = buildNavValueForTab(wTab);

            if (wTab.id === HOME_TAB_ID) {
              return (
                <TabPane key={wTab.id} tab={wTab} isActive={isActive} navValue={navValue}>
                  <View style={styles.body}>
                    {visitedHomeTabs.map((hKey) => (
                      <View
                        key={hKey}
                        style={[
                          styles.tabPane,
                          activeTab !== hKey && styles.tabPaneHidden,
                        ]}
                      >
                        {renderHomeSubTab(hKey)}
                      </View>
                    ))}
                  </View>

                  {/* Bottom Tab Bar on Home workspace */}
                  {isHomeActive && (
                    <View
                      style={[
                        styles.tabBar,
                        {
                          backgroundColor: colors.card,
                          borderTopColor: colors.border,
                          paddingBottom: Math.max(insets.bottom, 8),
                        },
                      ]}
                    >
                      {bottomTabs.map((t) => {
                        const active = activeTab === t.key;
                        return (
                          <TouchableOpacity
                            key={t.key}
                            style={styles.tabItem}
                            onPress={() => setTab(t.key)}
                            activeOpacity={0.7}
                          >
                            <Ionicons
                              name={active ? t.activeIcon : t.icon}
                              size={22}
                              color={active ? colors.primary : '#9CA3AF'}
                            />
                            <Text
                              style={[
                                styles.tabLabel,
                                {
                                  color: active ? colors.primary : '#9CA3AF',
                                  fontWeight: active ? '700' : '500',
                                },
                              ]}
                              numberOfLines={1}
                            >
                              {t.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </TabPane>
              );
            }

            return (
              <TabPane key={wTab.id} tab={wTab} isActive={isActive} navValue={navValue}>
                {wTab.route ? renderStackedRoute(wTab.route, wTab.id) : null}
              </TabPane>
            );
          })}
        </View>
      </SafeAreaInsetsContext.Provider>
    </View>
    </WindowSafeAreaContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { flex: 1 },
  tabPane: { flex: 1 },
  tabPaneHidden: { display: 'none' },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: { fontSize: 11 },
  hubGrid: {
    padding: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingBottom: 28,
  },
  hubCard: {
    width: '48%',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  hubIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubTitle: { fontSize: 15, fontWeight: '700' },
  hubSub: { fontSize: 12, color: '#6B7280' },
  priceQuickBar: {
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
  },
  quickPillText: { fontSize: 12, fontWeight: '700' },
  menuScroll: { padding: 12, paddingBottom: 32 },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    textTransform: 'uppercase',
    marginTop: 14,
    marginBottom: 6,
    marginLeft: 4,
  },
  sectionBox: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  menuIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuRowText: { flex: 1, fontSize: 15, fontWeight: '600' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 22,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
  },
  logoutText: { color: '#DC2626', fontSize: 15, fontWeight: '700' },
});

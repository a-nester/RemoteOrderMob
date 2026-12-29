import React, { createContext, useContext, useEffect, useRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Counterparty } from '../types/counterparty';

export type CrmTab = 'dashboard' | 'documents' | 'products' | 'finance' | 'menu';

export const HOME_TAB_ID = 'home';

export type CrmRoute =
  | { name: 'Orders' }
  | { name: 'OrderDetails'; orderId: string }
  | { name: 'Realizations' }
  | { name: 'RealizationDetails'; id: string }
  | { name: 'RealizationForm'; id?: string; copyFromId?: string }
  | { name: 'RouteSheets' }
  | { name: 'GoodsReceipts' }
  | { name: 'GoodsReceiptEdit'; id?: string }
  | { name: 'BuyerReturns' }
  | { name: 'BuyerReturnDetails'; id: string }
  | { name: 'BuyerReturnForm'; id?: string; copyFromId?: string; fromRealizationId?: string }
  | { name: 'SupplierReturns' }
  | { name: 'SupplierReturnDetails'; id: string }
  | { name: 'SupplierReturnForm'; id?: string; copyFromId?: string }
  | { name: 'InventoryCounts' }
  | { name: 'StockTransfers' }
  | {
      name: 'CashTransactions';
      prefillCounterpartyId?: string;
      prefillAmount?: number;
      prefillType?: 'INCOME' | 'OUTCOME';
    }
  | { name: 'Cashboxes' }
  | { name: 'ReportStockBalances' }
  | { name: 'ReportInventory' }
  | { name: 'ReportSales' }
  | { name: 'ReportReconciliation' }
  | { name: 'ReportCashFlow' }
  | { name: 'PriceTypes' }
  | { name: 'PriceDocuments' }
  | { name: 'PriceDocumentEditor'; id?: string }
  | { name: 'ClientPriceDocuments' }
  | { name: 'ClientPriceDocumentEditor'; id?: string }
  | { name: 'Counterparties' }
  | { name: 'CounterpartyEdit'; counterparty?: Counterparty }
  | { name: 'OrdersArchive' }
  | { name: 'RealizationsArchive' }
  | { name: 'OrganizationSettings' }
  | { name: 'Warehouses' }
  | { name: 'Territories' }
  | { name: 'UsersList' }
  | { name: 'RepostDocuments' }
  | { name: 'DatabaseBackup' }
  | { name: 'UserSessions' }
  | { name: 'Settings' };

export interface WorkspaceTab {
  id: string;
  route?: CrmRoute;
  customTitle?: string;
  isDirty?: boolean;
  parentTabId?: string;
  pinned?: boolean;
}

export interface TabMetaUpdate {
  title?: string;
  isDirty?: boolean;
}

export interface RouteMeta {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}

export function getRouteMeta(route: CrmRoute): RouteMeta {
  switch (route.name) {
    case 'Orders':
      return { title: 'Замовлення', icon: 'cart-outline', color: '#4F46E5' };
    case 'OrderDetails':
      return { title: `Зам. #${route.orderId.slice(0, 6)}`, icon: 'cart-outline', color: '#4F46E5' };
    case 'Realizations':
      return { title: 'Реалізації', icon: 'receipt-outline', color: '#059669' };
    case 'RealizationDetails':
      return { title: 'Реалізація', icon: 'receipt-outline', color: '#059669' };
    case 'RealizationForm':
      return {
        title: route.id ? 'Ред. реалізації' : route.copyFromId ? 'Копія реалізації' : 'Нова реалізація',
        icon: 'create-outline',
        color: '#059669',
      };
    case 'RouteSheets':
      return { title: 'Маршрутні листи', icon: 'map-outline', color: '#0284C7' };
    case 'GoodsReceipts':
      return { title: 'Надходження', icon: 'download-outline', color: '#7C3AED' };
    case 'GoodsReceiptEdit':
      return {
        title: route.id ? 'Надходження' : 'Нове надходження',
        icon: 'download-outline',
        color: '#7C3AED',
      };
    case 'BuyerReturns':
      return { title: 'Поверн. покупця', icon: 'return-down-back-outline', color: '#DC2626' };
    case 'BuyerReturnDetails':
      return { title: 'Поверн. покупця', icon: 'return-down-back-outline', color: '#DC2626' };
    case 'BuyerReturnForm':
      return {
        title: route.id ? 'Ред. повернення' : 'Нове повернення',
        icon: 'return-down-back-outline',
        color: '#DC2626',
      };
    case 'SupplierReturns':
      return { title: 'Поверн. постач.', icon: 'return-up-forward-outline', color: '#EA580C' };
    case 'SupplierReturnDetails':
      return { title: 'Поверн. постач.', icon: 'return-up-forward-outline', color: '#EA580C' };
    case 'SupplierReturnForm':
      return {
        title: route.id ? 'Ред. пов. постач.' : 'Нове пов. постач.',
        icon: 'return-up-forward-outline',
        color: '#EA580C',
      };
    case 'InventoryCounts':
      return { title: 'Інвентаризація', icon: 'clipboard-outline', color: '#0D9488' };
    case 'StockTransfers':
      return { title: 'Переміщення', icon: 'swap-horizontal-outline', color: '#2563EB' };
    case 'CashTransactions':
      return {
        title: route.prefillCounterpartyId ? 'Нова оплата' : 'Каса',
        icon: 'cash-outline',
        color: '#059669',
      };
    case 'Cashboxes':
      return { title: 'Налашт. каси', icon: 'card-outline', color: '#0284C7' };
    case 'ReportStockBalances':
      return { title: 'Залишки', icon: 'cube-outline', color: '#059669' };
    case 'ReportInventory':
      return { title: 'Відомість товарів', icon: 'layers-outline', color: '#0D9488' };
    case 'ReportSales':
      return { title: 'Продажі', icon: 'bar-chart-outline', color: '#4F46E5' };
    case 'ReportReconciliation':
      return { title: 'Акт звірки', icon: 'document-text-outline', color: '#D97706' };
    case 'ReportCashFlow':
      return { title: 'Рух коштів', icon: 'wallet-outline', color: '#16A34A' };
    case 'PriceTypes':
      return { title: 'Типи цін', icon: 'list-outline', color: '#D97706' };
    case 'PriceDocuments':
      return { title: 'Установка цін', icon: 'pricetags-outline', color: '#4F46E5' };
    case 'PriceDocumentEditor':
      return {
        title: route.id ? 'Док. цін' : 'Новий док. цін',
        icon: 'pricetags-outline',
        color: '#4F46E5',
      };
    case 'ClientPriceDocuments':
      return { title: 'Ціни клієнтів', icon: 'person-circle-outline', color: '#059669' };
    case 'ClientPriceDocumentEditor':
      return {
        title: route.id ? 'Ціни клієнта' : 'Нові ціни клієнта',
        icon: 'person-circle-outline',
        color: '#059669',
      };
    case 'Counterparties':
      return { title: 'Контрагенти', icon: 'people-outline', color: '#4F46E5' };
    case 'CounterpartyEdit':
      return {
        title: route.counterparty?.name || 'Новий контрагент',
        icon: 'person-outline',
        color: '#4F46E5',
      };
    case 'OrdersArchive':
      return { title: 'Архів замовлень', icon: 'archive-outline', color: '#6B7280' };
    case 'RealizationsArchive':
      return { title: 'Вид. реалізації', icon: 'trash-outline', color: '#DC2626' };
    case 'OrganizationSettings':
      return { title: 'Організація', icon: 'storefront-outline', color: '#4F46E5' };
    case 'Warehouses':
      return { title: 'Склади', icon: 'business-outline', color: '#7C3AED' };
    case 'Territories':
      return { title: 'Території', icon: 'location-outline', color: '#0284C7' };
    case 'UsersList':
      return { title: 'Користувачі', icon: 'shield-outline', color: '#7C3AED' };
    case 'RepostDocuments':
      return { title: 'Перепроведення', icon: 'refresh-circle-outline', color: '#EA580C' };
    case 'DatabaseBackup':
      return { title: 'Бекап БД', icon: 'cloud-done-outline', color: '#0284C7' };
    case 'UserSessions':
      return { title: 'Сесії входу', icon: 'finger-print-outline', color: '#059669' };
    case 'Settings':
      return { title: 'Налаштування', icon: 'settings-outline', color: '#4B5563' };
  }
}

/**
 * Returns a deduplication key for routes that should focus an already-open tab
 * instead of spawning duplicates. Returns null for "create new" / prefilled forms
 * so multiple unsaved drafts can stay open side-by-side.
 */
export function getRouteTabKey(route: CrmRoute): string | null {
  switch (route.name) {
    case 'OrderDetails':
      return `OrderDetails:${route.orderId}`;
    case 'RealizationDetails':
      return `RealizationDetails:${route.id}`;
    case 'RealizationForm':
      return route.id ? `RealizationForm:${route.id}` : null;
    case 'GoodsReceiptEdit':
      return route.id ? `GoodsReceiptEdit:${route.id}` : null;
    case 'BuyerReturnDetails':
      return `BuyerReturnDetails:${route.id}`;
    case 'BuyerReturnForm':
      return route.id ? `BuyerReturnForm:${route.id}` : null;
    case 'SupplierReturnDetails':
      return `SupplierReturnDetails:${route.id}`;
    case 'SupplierReturnForm':
      return route.id ? `SupplierReturnForm:${route.id}` : null;
    case 'PriceDocumentEditor':
      return route.id ? `PriceDocumentEditor:${route.id}` : null;
    case 'ClientPriceDocumentEditor':
      return route.id ? `ClientPriceDocumentEditor:${route.id}` : null;
    case 'CounterpartyEdit':
      return route.counterparty?.id ? `CounterpartyEdit:${route.counterparty.id}` : null;
    case 'CashTransactions':
      return route.prefillCounterpartyId ? null : 'CashTransactions';
    default:
      return route.name;
  }
}

export interface CrmNavContextValue {
  activeTab: CrmTab;
  stack: CrmRoute[];
  tabs: WorkspaceTab[];
  activeWorkspaceTabId: string;
  currentTabId: string;
  isTabActive: boolean;
  setTab: (tab: CrmTab) => void;
  push: (route: CrmRoute) => void;
  replace: (route: CrmRoute) => void;
  pop: () => void;
  popToRoot: () => void;
  openTab: (route: CrmRoute, options?: { forceNew?: boolean }) => void;
  switchWorkspaceTab: (tabId: string) => void;
  closeWorkspaceTab: (tabId: string, options?: { force?: boolean }) => void;
  closeOtherTabs: (keepTabId: string) => void;
  closeAllTabs: () => void;
  setTabMeta: (meta: TabMetaUpdate) => void;
}

export const CrmNavContext = createContext<CrmNavContextValue>({
  activeTab: 'dashboard',
  stack: [],
  tabs: [{ id: HOME_TAB_ID, pinned: true }],
  activeWorkspaceTabId: HOME_TAB_ID,
  currentTabId: HOME_TAB_ID,
  isTabActive: true,
  setTab: () => {},
  push: () => {},
  replace: () => {},
  pop: () => {},
  popToRoot: () => {},
  openTab: () => {},
  switchWorkspaceTab: () => {},
  closeWorkspaceTab: () => {},
  closeOtherTabs: () => {},
  closeAllTabs: () => {},
  setTabMeta: () => {},
});

export const useCrmNav = () => useContext(CrmNavContext);

/**
 * Runs a callback whenever the screen's containing workspace tab transitions
 * from inactive to active (useful for silently refreshing keep-alive lists).
 */
export function useTabFocus(callback: () => void) {
  const { isTabActive } = useCrmNav();
  const prevActive = useRef(isTabActive);
  const cbRef = useRef(callback);
  cbRef.current = callback;

  useEffect(() => {
    if (!prevActive.current && isTabActive) {
      cbRef.current();
    }
    prevActive.current = isTabActive;
  }, [isTabActive]);
}

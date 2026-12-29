import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { useAuthStore } from "../../store/auth.store";
import { useOrdersStore } from "../../store/orders.store";
import { useTheme, BRAND_PALETTE } from "../../context/ThemeContext";
import { useEffect, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import CreateOrderScreen from "./CreateOrderScreen";
import ProductsScreen from "../common/ProductsScreen";
import { BrandLogo } from "../../components/BrandLogo";

type Screen = "menu" | "products";

export default function ClientHomeScreen() {
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [currentScreen, setCurrentScreen] = useState<Screen>("menu");

  const orders = useOrdersStore((s) => s.orders);
  const loadAllOrders = useOrdersStore((s) => s.loadAllOrders);

  useEffect(() => {
    loadAllOrders();
  }, []);

  if (currentScreen === "products") {
    return <ProductsScreen onBack={() => setCurrentScreen("menu")} role="client" />;
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: Math.max(insets.top + 12, 20) },
      ]}
    >
      {/* RemoteOrder Client B2B Portal Header (Teal-Emerald identity) */}
      <View
        style={[
          styles.headerCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderTopColor: BRAND_PALETTE.client.primary,
          },
        ]}
      >
        <BrandLogo variant="client" badge="CLIENT" size="md" />
        <Text style={[styles.greeting, { color: colors.textMuted }]}>
          Вітаю{user?.email ? `, ${user.email}` : ""}
        </Text>
      </View>

      <TouchableOpacity
        style={[
          styles.menuItem,
          {
            backgroundColor: BRAND_PALETTE.client.primary,
          },
        ]}
        activeOpacity={0.82}
        onPress={() => setCurrentScreen("products")}
      >
        <Ionicons name="cube-outline" size={20} color="#FFFFFF" />
        <Text style={styles.menuItemText}>Каталог товарів</Text>
      </TouchableOpacity>

      <CreateOrderScreen />

      <Text style={[styles.subtitle, { color: colors.text }]}>Мої замовлення</Text>

      {orders.length === 0 ? (
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          Замовлень ще немає
        </Text>
      ) : (
        orders.map((o) => (
          <View
            key={o.id}
            style={[
              styles.order,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.orderId, { color: colors.text }]}>
              Замовлення #{o.id.slice(0, 8)}
            </Text>
            <View style={styles.row}>
              <Text style={{ color: colors.textMuted }}>Статус:</Text>
              <Text style={[styles.status, { color: getStatusColor(o.status) }]}>
                {o.status}
              </Text>
            </View>
            <Text style={[styles.date, { color: colors.textMuted }]}>
              {new Date(o.createdAt).toLocaleDateString()}
            </Text>
          </View>
        ))
      )}

      <TouchableOpacity
        style={[
          styles.logout,
          {
            backgroundColor: isDark ? "rgba(220,38,38,0.18)" : "#FEE2E2",
            borderColor: isDark ? "#7F1D1D" : "#FECACA",
          },
        ]}
        onPress={logout}
      >
        <Text style={[styles.logoutText, { color: BRAND_PALETTE.semantic.error }]}>
          Вийти
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function getStatusColor(status: string) {
  switch (status) {
    case "new":
      return BRAND_PALETTE.semantic.info;
    case "in_progress":
      return BRAND_PALETTE.semantic.warning;
    case "done":
      return BRAND_PALETTE.semantic.success;
    default:
      return "#64748B";
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  headerCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderTopWidth: 3,
    marginBottom: 16,
    gap: 6,
  },
  greeting: {
    fontSize: 14,
  },
  menuItem: {
    flexDirection: "row",
    gap: 8,
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  menuItemText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  subtitle: {
    fontSize: 18,
    fontWeight: "700",
    marginTop: 24,
    marginBottom: 12,
  },
  order: {
    padding: 16,
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 12,
  },
  orderId: {
    fontWeight: "700",
    fontSize: 15,
    marginBottom: 4,
  },
  row: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 4,
  },
  status: {
    fontWeight: "700",
    textTransform: "capitalize",
  },
  date: {
    fontSize: 12,
  },
  emptyText: {
    fontStyle: "italic",
  },
  logout: {
    marginTop: 32,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  logoutText: {
    textAlign: "center",
    fontSize: 15,
    fontWeight: "700",
  },
});

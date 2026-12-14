import React, { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { Camera } from 'expo-camera';
import { COLORS } from './src/config';
import { PassengerApi } from './src/services/api';
import { initQuickJekNotifications } from './src/utils/notify';
import AuthScreen from './src/screens/AuthScreen';
import HomeScreen from './src/screens/HomeScreen';
import OrdersScreen from './src/screens/OrdersScreen';
import WalletScreen from './src/screens/WalletScreen';
import ChatScreen from './src/screens/ChatScreen';
import AccountScreen from './src/screens/AccountScreen';
import ErrorBoundary from './src/components/ErrorBoundary';

function MainApp() {
  const insets = useSafeAreaInsets();
  // Production: start unauthenticated (no demo account)
  const [session, setSession] = useState(null);
  const [activeTab, setActiveTab] = useState('home');
  const [balance, setBalance] = useState(0);
  const [pickupBarcodeEnabled, setPickupBarcodeEnabled] = useState(false);
  const [history, setHistory] = useState([]);
  const [rawOrders, setRawOrders] = useState([]);
  const [mapPoints, setMapPoints] = useState([]);
  const [selectedChatOrder, setSelectedChatOrder] = useState(null);
  const [tariffs, setTariffs] = useState([]);
  const [promos, setPromos] = useState([]);
  const [appFeeConfig, setAppFeeConfig] = useState({ enabled: false, amount: 0 });
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  // Request permissions & restore saved "Ingat Saya" session on app launch
  useEffect(() => {
    (async () => {
      try {
        await Location.requestForegroundPermissionsAsync();
        await Camera.requestCameraPermissionsAsync();
        await initQuickJekNotifications();
        const saved = await AsyncStorage.getItem('quickjek_passenger_session');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed?.token && parsed?.user) {
            setSession(parsed);
            setBalance(parsed.user.wallet_balance ?? 0);
            setPickupBarcodeEnabled(Boolean(parsed.user.pickup_barcode_enabled ?? false));
            refreshData(parsed.token);
          }
        }
      } catch (_) {}
    })();
  }, []);

  // Android Hardware Back Button handler
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (session && activeTab !== 'home') {
        setActiveTab('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [session, activeTab]);

  const refreshData = async (tokenOverride = null) => {
    const tkn = tokenOverride || session?.token;
    try {
      const cfg = await PassengerApi.tariffsAndPromos();
      if (cfg.services) setTariffs(cfg.services);
      if (cfg.promos) setPromos(cfg.promos);
      setAppFeeConfig({
        enabled: Boolean(cfg.app_fee_enabled),
        amount: Number(cfg.app_fee_amount || 0),
      });
    } catch (_) {}

    try {
      const mp = await PassengerApi.getMapPoints();
      if (mp.points) setMapPoints(mp.points);
    } catch (_) {}

    if (tkn) {
      try {
        const meRes = await PassengerApi.me(tkn);
        if (meRes.user && typeof meRes.user.wallet_balance === 'number') {
          setBalance(meRes.user.wallet_balance);
        }
      } catch (_) {}

      try {
        const res = await PassengerApi.listOrders(tkn);
        if (res.orders) {
          setRawOrders(res.orders);
          setHistory(
            res.orders.map((o) => ({
              id: o.id,
              code: o.order_code,
              service: o.service_type === 'motor' ? 'Ojek Motor' : o.service_type === 'mobil' ? 'Ojek Mobil' : `Paket & Makanan`,
              route: `${o.pickup_address} → ${o.dropoff_address}`,
              price: `Rp ${(o.fare || 0).toLocaleString('id-ID')}`,
              status: o.status,
              time: (o.created_at || '').slice(0, 16).replace('T', ' '),
            }))
          );
        }
      } catch (_) {}
    }
  };

  const handleAuthenticated = async (authData) => {
    setSession({ token: authData.token, user: authData.user });
    setBalance(authData.user.wallet_balance ?? 0);
    setPickupBarcodeEnabled(Boolean(authData.user.pickup_barcode_enabled ?? false));
    setActiveTab('home');
    if (authData.rememberMe) {
      try {
        await AsyncStorage.setItem(
          'quickjek_passenger_session',
          JSON.stringify({ token: authData.token, user: authData.user })
        );
      } catch (_) {}
    } else {
      try { await AsyncStorage.removeItem('quickjek_passenger_session'); } catch (_) {}
    }
    refreshData(authData.token);
  };

  const handleToggleBarcode = async (val) => {
    setPickupBarcodeEnabled(val);
    if (session?.token) {
      try {
        await PassengerApi.togglePickupBarcode(val, session.token);
        showToast(
          val ? 'Barcode keamanan penjemputan diaktifkan.' : 'Barcode keamanan penjemputan dinonaktifkan.',
          'info'
        );
      } catch (_) {}
    }
  };

  const handleLogout = async () => {
    if (session?.token) {
      try { await PassengerApi.logout(session.token); } catch (_) {}
    }
    try { await AsyncStorage.removeItem('quickjek_passenger_session'); } catch (_) {}
    setSession(null);
    setHistory([]);
    showToast('Anda telah keluar dari akun Penumpang.', 'info');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar style="light" backgroundColor={COLORS.blue} />

      {!session ? (
        <AuthScreen onAuthenticated={handleAuthenticated} showToast={showToast} />
      ) : (
        <View style={{ flex: 1 }}>
          {activeTab === 'home' && (
            <HomeScreen
              user={session.user}
              token={session.token}
              balance={balance}
              promos={promos}
              tariffs={tariffs}
              appFeeConfig={appFeeConfig}
              mapPoints={mapPoints}
              pickupBarcodeEnabled={pickupBarcodeEnabled}
              onTogglePickupBarcode={handleToggleBarcode}
              onUpdateBalance={setBalance}
              onOrderUpdated={() => refreshData()}
              onNavigateTab={setActiveTab}
              onOpenOrderChat={(order) => {
                setSelectedChatOrder(order);
                setActiveTab('chat');
              }}
              showToast={showToast}
            />
          )}
          {activeTab === 'orders' && (
            <OrdersScreen
              orders={rawOrders}
              user={session.user}
              token={session.token}
              onUpdateBalance={setBalance}
              onRefresh={() => refreshData()}
              showToast={showToast}
            />
          )}
          {activeTab === 'wallet' && (
            <WalletScreen
              balance={balance}
              token={session.token}
              onUpdateBalance={setBalance}
              showToast={showToast}
            />
          )}
          {activeTab === 'chat' && (
            <ChatScreen
              user={session.user}
              token={session.token}
              orders={rawOrders}
              initialOrder={selectedChatOrder}
              onClearInitialOrder={() => setSelectedChatOrder(null)}
              showToast={showToast}
            />
          )}
          {activeTab === 'account' && (
            <AccountScreen
              user={session.user}
              token={session.token}
              pickupBarcodeEnabled={pickupBarcodeEnabled}
              onTogglePickupBarcode={handleToggleBarcode}
              onLogout={handleLogout}
              showToast={showToast}
            />
          )}

          {/* Bottom Navigation safely above Android system buttons */}
          <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 10) }]}>
            {[
              { key: 'home', label: 'Beranda', icon: 'home' },
              { key: 'orders', label: 'Pesanan', icon: 'receipt' },
              { key: 'wallet', label: 'Saldo', icon: 'wallet' },
              { key: 'chat', label: 'Chat', icon: 'chatbubbles' },
              { key: 'account', label: 'Akun', icon: 'person' },
            ].map((tab) => {
              const active = activeTab === tab.key;
              return (
                <TouchableOpacity key={tab.key} style={styles.navItem} onPress={() => setActiveTab(tab.key)}>
                  <Ionicons
                    name={active ? tab.icon : `${tab.icon}-outline`}
                    size={22}
                    color={active ? COLORS.blue : COLORS.mutedLight}
                  />
                  <Text style={[styles.navLabel, active && styles.navLabelActive]}>{tab.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {toast && (
        <View
          style={[
            styles.toast,
            {
              bottom: 78 + insets.bottom,
              borderLeftColor: toast.type === 'warning' ? COLORS.red : toast.type === 'info' ? COLORS.brightBlue : COLORS.yellow,
            },
          ]}
        >
          <Text style={styles.toastText}>{toast.message}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <MainApp />
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.blue },
  bottomNav: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: COLORS.border,
    flexDirection: 'row', paddingTop: 8,
  },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  navLabel: { fontSize: 10, fontWeight: '700', color: COLORS.mutedLight },
  navLabelActive: { color: COLORS.blue, fontWeight: '800' },
  toast: {
    position: 'absolute', left: 16, right: 16, backgroundColor: COLORS.darkBlue,
    paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, borderLeftWidth: 4, elevation: 8,
  },
  toastText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
});

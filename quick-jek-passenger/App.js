import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from './src/config';
import AuthScreen from './src/screens/AuthScreen';
import HomeScreen from './src/screens/HomeScreen';
import OrdersScreen from './src/screens/OrdersScreen';
import ChatScreen from './src/screens/ChatScreen';
import AccountScreen from './src/screens/AccountScreen';
import ErrorBoundary from './src/components/ErrorBoundary';

export default function App() {
  const [session, setSession] = useState({
    token: 'demo-customer-token',
    user: {
      name: 'Raka Pratama',
      email: 'raka.pratama@quickjek.id',
      phone: '+62 812-3456-7890',
      wallet_balance: 185000,
      points: 1240,
      biometric_enabled: true,
    },
  });
  const [activeTab, setActiveTab] = useState('home');
  const [balance, setBalance] = useState(185000);
  const [history, setHistory] = useState([
    {
      id: 'ORD-902',
      code: 'ORD-902',
      service: 'Ojek Motor',
      route: 'Jl. Sudirman → Stasiun Gambir',
      price: 'Rp 14.000',
      status: 'Selesai',
      time: 'Kemarin, 17:20',
    },
    {
      id: 'ORD-885',
      code: 'ORD-885',
      service: 'Paket & Makanan (Antar Makanan)',
      route: 'Sate Khas Senayan → Menara Astra',
      price: 'Rp 18.000',
      status: 'Selesai',
      time: '9 Des, 12:15',
    },
  ]);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleAuthenticated = (authData) => {
    setSession(authData);
    setBalance(authData.user.wallet_balance ?? 185000);
    setActiveTab('home');
  };

  const handleLogout = () => {
    setSession(null);
    showToast('Anda telah keluar dari akun Penumpang.', 'info');
  };

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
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
                onUpdateBalance={setBalance}
                onOrderCompleted={(ord) => setHistory((prev) => [ord, ...prev])}
                onNavigateTab={setActiveTab}
                showToast={showToast}
              />
            )}
            {activeTab === 'orders' && <OrdersScreen history={history} />}
            {activeTab === 'chat' && <ChatScreen showToast={showToast} />}
            {activeTab === 'account' && (
              <AccountScreen
                user={session.user}
                token={session.token}
                onLogout={handleLogout}
                showToast={showToast}
              />
            )}

            {/* Bottom Navigation */}
            <View style={styles.bottomNav}>
              {[
                { key: 'home', label: 'Beranda', icon: 'home' },
                { key: 'orders', label: 'Pesanan', icon: 'receipt' },
                { key: 'chat', label: 'Chat', icon: 'chatbubbles' },
                { key: 'account', label: 'Akun', icon: 'person' },
              ].map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={styles.navItem}
                    onPress={() => setActiveTab(tab.key)}
                  >
                    <Ionicons
                      name={active ? tab.icon : `${tab.icon}-outline`}
                      size={22}
                      color={active ? COLORS.blue : COLORS.mutedLight}
                    />
                    <Text style={[styles.navLabel, active && styles.navLabelActive]}>
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Toast Overlay */}
        {toast && (
          <View
            style={[
              styles.toast,
              {
                borderLeftColor:
                  toast.type === 'warning'
                    ? COLORS.red
                    : toast.type === 'info'
                    ? COLORS.brightBlue
                    : COLORS.yellow,
              },
            ]}
          >
            <Text style={styles.toastText}>{toast.message}</Text>
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.blue },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    paddingVertical: 8,
  },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  navLabel: { fontSize: 10, fontWeight: '700', color: COLORS.mutedLight },
  navLabelActive: { color: COLORS.blue, fontWeight: '800' },
  toast: {
    position: 'absolute',
    bottom: 76,
    left: 16,
    right: 16,
    backgroundColor: COLORS.darkBlue,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderLeftWidth: 4,
    elevation: 8,
  },
  toastText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
});

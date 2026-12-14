import React, { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from './src/config';
import { DriverApi } from './src/services/api';
import DriverAuthScreen from './src/screens/DriverAuthScreen';
import DriverHomeScreen from './src/screens/DriverHomeScreen';
import DriverEarningsScreen from './src/screens/DriverEarningsScreen';
import DriverHistoryScreen from './src/screens/DriverHistoryScreen';
import DriverProfileScreen from './src/screens/DriverProfileScreen';
import ErrorBoundary from './src/components/ErrorBoundary';

export default function App() {
  const [session, setSession] = useState({
    token: 'demo-driver-token',
    user: {
      name: 'Budi Santoso',
      email: 'budi.santoso@quickjek.id',
      vehicle_type: 'Ojek Motor & Paket',
      plate_number: 'B 4829 TYZ',
      rating: 4.95,
    },
  });
  const [activeTab, setActiveTab] = useState('home');
  const [isOnline, setIsOnline] = useState(true);
  const [todayIncome, setTodayIncome] = useState(142500);
  const [trips, setTrips] = useState(9);
  const [wallet, setWallet] = useState(485000);
  const [bank, setBank] = useState({
    bank: 'BCA',
    number: '8840192834',
    holder: 'Budi Santoso',
  });
  const [history, setHistory] = useState([
    { id: 'ORD-891', service: 'Ojek Motor', route: 'Sudirman → Stasiun Gambir', fare: 14000, time: '09:10 WIB' },
    { id: 'ORD-889', service: 'Paket & Makanan', route: 'Geprek Bensu → Menara BCA', fare: 18500, time: '08:35 WIB' },
  ]);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const toggleOnline = async () => {
    const next = !isOnline;
    setIsOnline(next);
    if (session) await DriverApi.toggleOnline(next, session.token);
    showToast(
      next ? 'Anda sekarang ONLINE. Siap menerima order!' : 'Status diubah ke OFFLINE.',
      next ? 'success' : 'info'
    );
  };

  const handleTripCompleted = (ord) => {
    setTodayIncome((prev) => prev + ord.fare);
    setWallet((prev) => prev + ord.fare);
    setTrips((prev) => prev + 1);
    setHistory((prev) => [
      {
        id: ord.id,
        service: ord.service,
        route: `${ord.pickup.split('(')[0].trim()} → ${ord.dropoff}`,
        fare: ord.fare,
        time: 'Baru saja',
      },
      ...prev,
    ]);
  };

  const handlePayout = async () => {
    if (wallet <= 0) {
      showToast('Saldo dompet mitra Rp 0.', 'info');
      return;
    }
    const amt = wallet;
    if (session) await DriverApi.payout(session.token);
    setWallet(0);
    showToast(
      `Penarikan Rp ${amt.toLocaleString('id-ID')} ke ${bank.bank} (${bank.number}) diproses!`,
      'success'
    );
  };

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <StatusBar style="light" backgroundColor={COLORS.darkBlue} />

        {!session ? (
          <DriverAuthScreen
            onAuthenticated={(authData) => {
              setSession(authData);
              setActiveTab('home');
            }}
            showToast={showToast}
          />
        ) : (
          <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
            {/* Top Driver Header with Online/Offline Toggle */}
            <LinearGradient colors={[COLORS.darkBlue, COLORS.blue]} style={styles.header}>
              <View style={styles.headerTop}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Image source={require('./assets/logo.jpg')} style={styles.logoImg} />
                  <View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={styles.driverName}>{session.user.name}</Text>
                      <View style={styles.ratingBadge}>
                        <Text style={styles.ratingText}>★ {session.user.rating || '4.95'}</Text>
                      </View>
                    </View>
                    <Text style={styles.vehicleText}>
                      Mitra • {session.user.plate_number || 'B 4829 TYZ'}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.statusToggle, !isOnline && styles.statusToggleOff]}
                  onPress={toggleOnline}
                >
                  <View style={[styles.statusDot, !isOnline && { backgroundColor: '#94A3B8' }]} />
                  <Text style={[styles.statusLabel, !isOnline && { color: '#CBD5E1' }]}>
                    {isOnline ? 'ONLINE' : 'OFFLINE'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Today's Earnings Banner */}
              <View style={styles.incomeBanner}>
                <View>
                  <Text style={styles.incomeLabel}>PENDAPATAN BERSIH HARI INI</Text>
                  <Text style={styles.incomeVal}>Rp {todayIncome.toLocaleString('id-ID')}</Text>
                </View>
                <View style={styles.tripBadge}>
                  <Text style={styles.tripBadgeText}>{trips} Trip Selesai</Text>
                </View>
              </View>
            </LinearGradient>

            {/* Tab Views */}
            {activeTab === 'home' && (
              <DriverHomeScreen
                isOnline={isOnline}
                trips={trips}
                onToggleOnline={toggleOnline}
                onTripCompleted={handleTripCompleted}
                showToast={showToast}
              />
            )}
            {activeTab === 'earnings' && (
              <DriverEarningsScreen
                wallet={wallet}
                bank={bank}
                history={history}
                onPayout={handlePayout}
              />
            )}
            {activeTab === 'history' && <DriverHistoryScreen history={history} />}
            {activeTab === 'profile' && (
              <DriverProfileScreen
                user={session.user}
                token={session.token}
                wallet={wallet}
                bank={bank}
                onUpdateBank={setBank}
                onLogout={() => {
                  setSession(null);
                  showToast('Anda telah keluar dari akun Driver.', 'info');
                }}
                onCloseAccount={() => {
                  setSession(null);
                  showToast('Akun Mitra Driver telah ditutup. Sisa saldo dicairkan ke rekening Anda.', 'warning');
                }}
                showToast={showToast}
              />
            )}

            {/* Bottom Navigation */}
            <View style={styles.bottomNav}>
              {[
                { key: 'home', label: 'Orderan', icon: 'compass' },
                { key: 'earnings', label: 'Pendapatan', icon: 'wallet' },
                { key: 'history', label: 'Riwayat', icon: 'time' },
                { key: 'profile', label: 'Akun', icon: 'person-circle' },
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
  safe: { flex: 1, backgroundColor: COLORS.darkBlue },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 18,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  logoImg: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#FFF' },
  driverName: { fontSize: 14, fontWeight: '800', color: '#FFF' },
  ratingBadge: { backgroundColor: 'rgba(255,199,0,0.2)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  ratingText: { fontSize: 10, fontWeight: '800', color: COLORS.yellow },
  vehicleText: { fontSize: 11, color: '#BFDBFE', marginTop: 2 },
  statusToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.yellow,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  statusToggleOff: { backgroundColor: '#334155' },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.blue },
  statusLabel: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  incomeBanner: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  incomeLabel: { fontSize: 9, fontWeight: '700', color: '#DBEAFE' },
  incomeVal: { fontSize: 18, fontWeight: '800', color: '#FFF', marginTop: 2 },
  tripBadge: { backgroundColor: COLORS.yellow, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  tripBadgeText: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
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

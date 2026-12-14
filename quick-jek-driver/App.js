import React, { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Image, Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { Camera } from 'expo-camera';
import { COLORS } from './src/config';
import { DriverApi } from './src/services/api';
import { initQuickJekNotifications, triggerQuickJekAlert } from './src/utils/notify';
import DriverAuthScreen from './src/screens/DriverAuthScreen';
import DriverHomeScreen from './src/screens/DriverHomeScreen';
import DriverEarningsScreen from './src/screens/DriverEarningsScreen';
import DriverHistoryScreen from './src/screens/DriverHistoryScreen';
import DriverProfileScreen from './src/screens/DriverProfileScreen';
import ErrorBoundary from './src/components/ErrorBoundary';

function MainDriverApp() {
  const insets = useSafeAreaInsets();
  // Production: start unauthenticated (no demo account)
  const [session, setSession] = useState(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState(null);
  const [pendingAutoLogout, setPendingAutoLogout] = useState(false);

  const [activeTab, setActiveTab] = useState('home');
  const [isOnline, setIsOnline] = useState(false);
  const [todayIncome, setTodayIncome] = useState(0);
  const [trips, setTrips] = useState(0);
  const [wallet, setWallet] = useState(0);
  const [bank, setBank] = useState({ bank: 'BCA', number: '-', holder: '-' });
  const [history, setHistory] = useState([]);
  const [rawOrders, setRawOrders] = useState([]);
  const [walletTx, setWalletTx] = useState([]);
  const [rateCustomerOrder, setRateCustomerOrder] = useState(null);
  const [rateStars, setRateStars] = useState(5);
  const [rateReview, setRateReview] = useState('');
  const [offeredOrder, setOfferedOrder] = useState(null);
  const [activeOrder, setActiveOrder] = useState(null);
  const [toast, setToast] = useState(null);
  const lastNotifiedOfferId = useRef(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  // Request Location & Camera runtime permissions on app launch
  useEffect(() => {
    (async () => {
      try {
        await Location.requestForegroundPermissionsAsync();
        await Camera.requestCameraPermissionsAsync();
        await initQuickJekNotifications();
      } catch (_) {}
    })();
  }, []);

  const performLogout = async (reason = 'Anda telah keluar dari akun Driver.') => {
    if (session?.token) {
      try { await DriverApi.logout(session.token); } catch (_) {}
    }
    setSession(null);
    setSessionExpiresAt(null);
    setPendingAutoLogout(false);
    setIsOnline(false);
    setOfferedOrder(null);
    setActiveOrder(null);
    showToast(reason, 'warning');
  };

  // 3-Hour Driver Session Auto-Logout Watcher (Deferred if Driver has an Active Order!)
  useEffect(() => {
    if (!session || !sessionExpiresAt) return;
    const id = setInterval(() => {
      if (Date.now() >= sessionExpiresAt) {
        if (!activeOrder) {
          performLogout('Sesi login 3 jam telah berakhir. Silakan login kembali.');
        } else {
          setPendingAutoLogout(true);
        }
      }
    }, 15000);
    return () => clearInterval(id);
  }, [session, sessionExpiresAt, activeOrder]);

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

  // Send real GPS location to backend (5s during active trip, 15s when idle online)
  useEffect(() => {
    if (!session?.token || (!isOnline && !activeOrder)) return;
    const sendLoc = async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          await DriverApi.updateLocation(loc.coords.latitude, loc.coords.longitude, session.token);
        }
      } catch (_) {}
    };
    sendLoc();
    const id = setInterval(sendLoc, activeOrder ? 5000 : 15000);
    return () => clearInterval(id);
  }, [session?.token, isOnline, Boolean(activeOrder)]);

  // Poll sequential incoming orders & active order status (8s idle / 5s active trip, paused in background)
  useEffect(() => {
    if (!session?.token) return;
    const poll = async () => {
      if (AppState.currentState !== 'active' && !activeOrder) return;
      try {
        const res = await DriverApi.incomingOrders(session.token);
        setActiveOrder(res.active_order || null);
        setOfferedOrder(res.offered_order || null);

        if (res.offered_order && res.offered_order.id !== lastNotifiedOfferId.current) {
          lastNotifiedOfferId.current = res.offered_order.id;
          triggerQuickJekAlert(
            'Orderan Baru Masuk!',
            `${res.offered_order.customer_name} • Rp ${(res.offered_order.fare || 0).toLocaleString('id-ID')} (${res.offered_order.distance_km} km)`
          );
        }
      } catch (err) {
        if (err.sessionExpired && !activeOrder) {
          performLogout('Sesi login 3 jam telah berakhir. Silakan login kembali.');
        }
      }
    };
    poll();
    const id = setInterval(poll, activeOrder ? 5000 : 8000);
    return () => clearInterval(id);
  }, [session?.token, isOnline, Boolean(activeOrder)]);

  const loadHistory = async (tkn) => {
    try {
      const res = await DriverApi.listOrders(tkn);
      if (res.orders) {
        setRawOrders(res.orders);
        setHistory(
          res.orders
            .filter((o) => o.status === 'completed')
            .map((o) => ({
              id: o.order_code,
              service: o.service_type === 'motor' ? 'Ojek Motor' : o.service_type === 'mobil' ? 'Ojek Mobil' : 'Paket & Makanan',
              route: `${o.pickup_address} → ${o.dropoff_address}`,
              fare: o.fare || 0,
              time: (o.created_at || '').slice(0, 16).replace('T', ' '),
            }))
        );
      }
    } catch (_) {}
    try {
      const wRes = await DriverApi.walletTransactions(tkn);
      if (typeof wRes.wallet_balance === 'number') setWallet(wRes.wallet_balance);
      if (wRes.transactions) setWalletTx(wRes.transactions);
    } catch (_) {}
  };

  const handleAuthenticated = (authData) => {
    setSession({ token: authData.token, user: authData.user });
    setSessionExpiresAt(authData.sessionExpiresAt);
    setPendingAutoLogout(false);
    setIsOnline(Boolean(authData.user.is_online));
    setTodayIncome(authData.user.today_income || 0);
    setTrips(authData.user.today_trips || 0);
    setWallet(authData.user.wallet_balance || 0);
    setBank({
      bank: authData.user.bank_name || 'BCA',
      number: authData.user.bank_account_number || '-',
      holder: authData.user.bank_account_holder || authData.user.name,
    });
    setActiveTab('home');
    loadHistory(authData.token);
  };

  const toggleOnline = async () => {
    if (!session) return;
    const next = !isOnline;
    try {
      await DriverApi.toggleOnline(next, session.token);
      setIsOnline(next);
      showToast(next ? 'Anda sekarang ONLINE. Siap menerima order terdekat!' : 'Status diubah ke OFFLINE.', next ? 'success' : 'info');
    } catch (err) {
      showToast(err.message || 'Gagal mengubah status online.', 'warning');
    }
  };

  const handleAcceptOrder = async (orderId) => {
    try {
      const res = await DriverApi.acceptOrder(orderId, session.token);
      setActiveOrder(res.order);
      setOfferedOrder(null);
      showToast('Order diterima! Segera menuju titik jemput.', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal menerima order.', 'warning');
    }
  };

  const handleRejectOrder = async (orderId) => {
    try {
      await DriverApi.rejectOrder(orderId, session.token);
      setOfferedOrder(null);
      showToast('Order dilewati dan dialihkan ke driver lain.', 'info');
    } catch (_) {}
  };

  const handleVerifyBarcode = async (orderId, code) => {
    try {
      const res = await DriverApi.verifyBarcode(orderId, code, session.token);
      setActiveOrder(res.order);
      showToast('Barcode penumpang terverifikasi! Perjalanan dimulai.', 'success');
      return true;
    } catch (err) {
      showToast(err.message || 'Kode barcode tidak cocok!', 'warning');
      return false;
    }
  };

  const handleAdvanceStatus = async (orderId, nextStatus) => {
    try {
      const res = await DriverApi.updateOrderStatus(orderId, nextStatus, session.token);
      if (nextStatus === 'completed') {
        const completedFare = activeOrder?.fare || 0;
        const comm = res.commission_deducted || 0;
        if (typeof res.driver_today_income === 'number') {
          setTodayIncome(res.driver_today_income);
        } else {
          setTodayIncome((prev) => prev + Math.max(0, completedFare - comm));
        }
        if (typeof res.driver_wallet_balance === 'number') {
          setWallet(res.driver_wallet_balance);
        }
        setTrips((prev) => prev + 1);
        const completedOrderObj = activeOrder;
        setActiveOrder(null);
        loadHistory(session.token);
        if (completedOrderObj) {
          setRateCustomerOrder(completedOrderObj);
          setRateStars(5);
          setRateReview('');
        }
        const msg =
          activeOrder?.payment_method === 'Tunai'
            ? `Order Tunai selesai! Komisi Rp ${comm.toLocaleString('id-ID')} dipotong dari saldo.`
            : `Pengantaran selesai! Pendapatan bersih masuk dompet.`;
        showToast(msg, 'success');

        // Execute deferred 3-hour logout immediately after active order completes!
        if (pendingAutoLogout || res.must_logout || (sessionExpiresAt && Date.now() >= sessionExpiresAt)) {
          setTimeout(() => {
            performLogout('Pesanan selesai. Sesi login 3 jam telah berakhir, silakan login kembali.');
          }, 1200);
        }
      } else {
        setActiveOrder(res.order);
        showToast('Status perjalanan diperbarui.', 'info');
      }
    } catch (err) {
      showToast(err.message || 'Gagal memperbarui status.', 'warning');
    }
  };

  const handleCancelNoShow = async (orderId) => {
    try {
      const res = await DriverApi.cancelNoShow(orderId, session.token);
      setActiveOrder(null);
      loadHistory(session.token);
      showToast(res.message || 'Pesanan dibatalkan karena customer tidak ada.', 'info');
    } catch (err) {
      showToast(err.message || 'Gagal membatalkan pesanan.', 'warning');
    }
  };

  const handlePayout = async () => {
    if (wallet <= 0) {
      showToast('Saldo dompet mitra Rp 0.', 'info');
      return;
    }
    try {
      const res = await DriverApi.payout(session.token);
      setWallet(0);
      showToast(`Penarikan Rp ${(res.withdrawn_amount || 0).toLocaleString('id-ID')} diproses!`, 'success');
    } catch (err) {
      showToast(err.message || 'Gagal menarik saldo.', 'warning');
    }
  };

  const handleManualRefresh = async () => {
    if (!session?.token) return;
    try {
      const res = await DriverApi.incomingOrders(session.token);
      setActiveOrder(res.active_order || null);
      setOfferedOrder(res.offered_order || null);
      await loadHistory(session.token);
      showToast('Data berhasil diperbarui.', 'info');
    } catch (_) {}
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar style="light" backgroundColor={COLORS.darkBlue} />

      {!session ? (
        <DriverAuthScreen onAuthenticated={handleAuthenticated} showToast={showToast} />
      ) : (
        <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
          <LinearGradient colors={[COLORS.darkBlue, COLORS.blue]} style={styles.header}>
            <View style={styles.headerTop}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Image source={require('./assets/logo.jpg')} style={styles.logoImg} />
                <View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.driverName}>{session.user.name}</Text>
                    <View style={styles.ratingBadge}>
                      <Text style={styles.ratingText}>★ {session.user.rating || '5.0'}</Text>
                    </View>
                  </View>
                  <Text style={styles.vehicleText}>
                    {session.user.vehicle_type || 'Mitra'} • {session.user.plate_number || '-'}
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

          {activeTab === 'home' && (
            <DriverHomeScreen
              user={session.user}
              token={session.token}
              isOnline={isOnline}
              driverStatus={session.user.driver_status}
              offeredOrder={offeredOrder}
              activeOrder={activeOrder}
              pendingAutoLogout={pendingAutoLogout}
              trips={trips}
              onToggleOnline={toggleOnline}
              onAcceptOrder={handleAcceptOrder}
              onRejectOrder={handleRejectOrder}
              onVerifyBarcode={handleVerifyBarcode}
              onAdvanceStatus={handleAdvanceStatus}
              onCancelNoShow={handleCancelNoShow}
              onRefresh={handleManualRefresh}
              showToast={showToast}
            />
          )}
          {activeTab === 'earnings' && (
            <DriverEarningsScreen
              wallet={wallet}
              bank={bank}
              token={session.token}
              onUpdateWallet={setWallet}
              onPayout={handlePayout}
              showToast={showToast}
            />
          )}
          {activeTab === 'history' && (
            <DriverHistoryScreen
              orders={rawOrders}
              user={session.user}
              token={session.token}
              onRefresh={() => loadHistory(session.token)}
              showToast={showToast}
            />
          )}
          {activeTab === 'profile' && (
            <DriverProfileScreen
              user={session.user}
              token={session.token}
              wallet={wallet}
              bank={bank}
              onUpdateBank={setBank}
              onLogout={() => performLogout('Anda telah keluar dari akun Driver.')}
              onCloseAccount={() => performLogout('Akun Mitra Driver telah ditutup permanen.')}
              showToast={showToast}
            />
          )}

          <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 10) }]}>
            {[
              { key: 'home', label: 'Orderan', icon: 'compass' },
              { key: 'earnings', label: 'Pendapatan', icon: 'wallet' },
              { key: 'history', label: 'Riwayat', icon: 'time' },
              { key: 'profile', label: 'Akun', icon: 'person-circle' },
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

      {/* POST-TRIP RATE PASSENGER MODAL (1-5 STARS) */}
      <Modal visible={Boolean(rateCustomerOrder)} transparent animationType="fade" statusBarTranslucent>
        <View style={{ flex: 1, backgroundColor: 'rgba(8,27,58,0.65)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: '#FFF', borderRadius: 24, padding: 20, gap: 10 }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: COLORS.dark, textAlign: 'center' }}>
              Beri Bintang untuk Penumpang
            </Text>
            <Text style={{ fontSize: 12, color: COLORS.muted, textAlign: 'center' }}>
              Nilai penumpang {rateCustomerOrder?.customer_name || ''} (skala 1 – 5 bintang)
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginVertical: 4 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <TouchableOpacity key={n} onPress={() => setRateStars(n)} style={{ padding: 4 }}>
                  <Ionicons name={n <= rateStars ? 'star' : 'star-outline'} size={34} color={n <= rateStars ? COLORS.yellow : '#CBD5E1'} />
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={{ borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, height: 42, fontSize: 12, color: '#000' }}
              value={rateReview}
              onChangeText={setRateReview}
              placeholder="Catatan singkat (opsional)"
              placeholderTextColor="#64748B"
            />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <TouchableOpacity style={{ flex: 1, backgroundColor: '#F1F5F9', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }} onPress={() => setRateCustomerOrder(null)}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.muted }}>Lewati</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 2, backgroundColor: COLORS.blue, borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
                onPress={async () => {
                  try {
                    await DriverApi.rateOrder(rateCustomerOrder.id, rateStars, rateReview.trim() || null, session.token);
                    showToast('Terima kasih atas penilaian Anda untuk Penumpang!', 'success');
                  } catch (_) {}
                  setRateCustomerOrder(null);
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFF' }}>Kirim ({rateStars} ★)</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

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
        <MainDriverApp />
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.darkBlue },
  header: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 18, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  logoImg: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#FFF' },
  driverName: { fontSize: 14, fontWeight: '800', color: '#FFF' },
  ratingBadge: { backgroundColor: 'rgba(255,199,0,0.2)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  ratingText: { fontSize: 10, fontWeight: '800', color: COLORS.yellow },
  vehicleText: { fontSize: 11, color: '#BFDBFE', marginTop: 2 },
  statusToggle: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.yellow, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
  statusToggleOff: { backgroundColor: '#334155' },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.blue },
  statusLabel: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  incomeBanner: {
    backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 16, padding: 12,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  incomeLabel: { fontSize: 9, fontWeight: '700', color: '#DBEAFE' },
  incomeVal: { fontSize: 18, fontWeight: '800', color: '#FFF', marginTop: 2 },
  tripBadge: { backgroundColor: COLORS.yellow, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  tripBadgeText: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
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

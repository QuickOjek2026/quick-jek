import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../config';
import GoogleMapNavigation from '../components/GoogleMapNavigation';

const SAMPLE_ORDERS = [
  {
    id: 'ORD-951',
    service: 'Ojek Motor',
    badgeBg: COLORS.lightBlue,
    badgeColor: COLORS.blue,
    distance: '3.8 km • QuickPay',
    fare: 16500,
    pickup: 'Mall Grand Indonesia (Lobby Timur)',
    dropoff: 'Stasiun MRT Blok M BCA',
    customer: 'Nadia Kusuma',
    note: '',
  },
  {
    id: 'ORD-952',
    service: 'Paket & Makanan (Kirim Paket)',
    badgeBg: '#FEF3C7',
    badgeColor: '#92400E',
    distance: '5.1 km • QuickPay',
    fare: 21000,
    pickup: 'Toko Kue Clairmont Kelapa Gading',
    dropoff: 'Apartemen Green Pramuka Tower F',
    customer: 'Farhan Syahputra',
    note: 'Kue ulang tahun, mohon bawa hati-hati ya pak.',
  },
  {
    id: 'ORD-953',
    service: 'Ojek Mobil',
    badgeBg: '#DBEAFE',
    badgeColor: COLORS.darkBlue,
    distance: '6.4 km • Tunai',
    fare: 34000,
    pickup: 'Bandara Halim Perdanakusuma',
    dropoff: 'Hotel Mulia Senayan',
    customer: 'Clara Wijaya',
    note: '',
  },
];

export default function DriverHomeScreen({
  isOnline,
  trips,
  onToggleOnline,
  onTripCompleted,
  showToast,
}) {
  const [orderIdx, setOrderIdx] = useState(0);
  const [tripStep, setTripStep] = useState(0); // 0 = incoming, 1 = heading pickup, 2 = heading dropoff

  const currentOrder = SAMPLE_ORDERS[orderIdx];
  const incentivePct = Math.min(100, Math.round((trips / 12) * 100));

  const cycleOrder = () => {
    setOrderIdx((prev) => (prev + 1) % SAMPLE_ORDERS.length);
  };

  const rejectOrder = () => {
    showToast('Order dilewati. Mencari order berikutnya...', 'info');
    cycleOrder();
  };

  const acceptOrder = () => {
    setTripStep(1);
    showToast('Order diterima! Segera menuju titik jemput.', 'success');
  };

  const advanceTripStep = () => {
    if (tripStep === 1) {
      setTripStep(2);
      showToast('Penumpang/Paket sudah dijemput. Hati-hati di jalan!', 'info');
    } else {
      setTripStep(0);
      onTripCompleted(currentOrder);
      cycleOrder();
      showToast(
        `Trip selesai! +Rp ${currentOrder.fare.toLocaleString('id-ID')} masuk ke dompet.`,
        'success'
      );
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {!isOnline ? (
        /* STATE A: OFFLINE VIEW */
        <View style={styles.offlineBox}>
          <View style={styles.offlineIcon}>
            <Ionicons name="power" size={38} color={COLORS.muted} />
          </View>
          <Text style={styles.offlineTitle}>Status Anda Sedang OFFLINE</Text>
          <Text style={styles.offlineDesc}>
            Aktifkan tombol ONLINE di kanan atas untuk mulai menerima orderan Ojek Motor, Mobil, maupun Kirim Paket & Makanan.
          </Text>
          <TouchableOpacity style={styles.goOnlineBtn} onPress={onToggleOnline}>
            <Text style={styles.goOnlineBtnText}>Mulai Terima Orderan</Text>
          </TouchableOpacity>
        </View>
      ) : tripStep === 0 ? (
        /* STATE B: ONLINE - INCOMING ORDER CARD */
        <View style={{ gap: 10 }}>
          <View style={styles.incomingHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={styles.pulseDot} />
              <Text style={styles.incomingLabel}>Orderan Baru Masuk!</Text>
            </View>
            <TouchableOpacity onPress={cycleOrder} style={styles.cycleBtn}>
              <Ionicons name="refresh" size={13} color={COLORS.blue} />
              <Text style={styles.cycleText}>Simulasi Order Lain</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.orderCard}>
            <View style={styles.orderTopRow}>
              <View style={[styles.serviceBadge, { backgroundColor: currentOrder.badgeBg }]}>
                <Text style={[styles.serviceBadgeText, { color: currentOrder.badgeColor }]}>
                  {currentOrder.service}
                </Text>
              </View>
              <Text style={styles.distText}>{currentOrder.distance}</Text>
            </View>

            <View style={styles.fareHighlight}>
              <View>
                <Text style={styles.fareCaption}>ONGKOS BERSIH MITRA</Text>
                <Text style={styles.fareValue}>
                  Rp {currentOrder.fare.toLocaleString('id-ID')}
                </Text>
              </View>
              <View style={styles.bonusBadge}>
                <Text style={styles.bonusBadgeText}>+15 Poin Bonus</Text>
              </View>
            </View>

            <View style={{ gap: 10, marginBottom: 14 }}>
              <View style={styles.routeItem}>
                <View style={[styles.dot, { backgroundColor: COLORS.blue }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.routeCap}>JEMPUT DI</Text>
                  <Text style={styles.routeVal}>{currentOrder.pickup}</Text>
                </View>
              </View>
              <View style={styles.routeItem}>
                <View style={[styles.dot, { backgroundColor: COLORS.yellow, borderWidth: 1, borderColor: COLORS.darkBlue }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.routeCap}>ANTAR KE</Text>
                  <Text style={styles.routeVal}>{currentOrder.dropoff}</Text>
                </View>
              </View>
              {!!currentOrder.note && (
                <View style={styles.noteBox}>
                  <Text style={styles.noteText}>
                    <Text style={{ fontWeight: '800' }}>Catatan: </Text>
                    {currentOrder.note}
                  </Text>
                </View>
              )}
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity style={styles.rejectBtn} onPress={rejectOrder}>
                <Text style={styles.rejectBtnText}>Tolak</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.acceptBtn} onPress={acceptOrder}>
                <Ionicons name="checkmark-circle" size={18} color={COLORS.dark} />
                <Text style={styles.acceptBtnText}>Terima Order</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ) : (
        /* STATE C: ACTIVE TRIP NAVIGATION WITH GOOGLE MAPS */
        <View style={{ gap: 12 }}>
          <View style={styles.activeBanner}>
            <View>
              <Text style={styles.activeOverline}>STATUS PERJALANAN AKTIF</Text>
              <Text style={styles.activeStepTitle}>
                {tripStep === 1 ? '1. Menuju Titik Jemput' : '2. Mengantar ke Tujuan'}
              </Text>
            </View>
            <View style={styles.navIconBox}>
              <Ionicons name="navigate" size={20} color={COLORS.dark} />
            </View>
          </View>

          <GoogleMapNavigation height={180} />

          <View style={styles.custCard}>
            <View style={styles.custTop}>
              <View>
                <Text style={styles.routeCap}>PELANGGAN</Text>
                <Text style={styles.custName}>{currentOrder.customer}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <TouchableOpacity
                  style={styles.iconCircle}
                  onPress={() => showToast('Chat terkirim ke pelanggan', 'info')}
                >
                  <Ionicons name="chatbubble-outline" size={16} color={COLORS.blue} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.iconCircle}
                  onPress={() => showToast('Menghubungi pelanggan...', 'info')}
                >
                  <Ionicons name="call-outline" size={16} color={COLORS.blue} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={{ paddingTop: 10, gap: 4 }}>
              <Text style={styles.custMeta}>
                Tujuan: <Text style={{ fontWeight: '800', color: COLORS.dark }}>{currentOrder.dropoff}</Text>
              </Text>
              <Text style={styles.custMeta}>
                Tagihan:{' '}
                <Text style={{ fontWeight: '800', color: COLORS.blue }}>
                  Rp {currentOrder.fare.toLocaleString('id-ID')}
                </Text>
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.advanceBtn,
              tripStep === 2 && { backgroundColor: COLORS.yellow },
            ]}
            onPress={advanceTripStep}
          >
            <Text
              style={[
                styles.advanceBtnText,
                tripStep === 2 && { color: COLORS.dark },
              ]}
            >
              {tripStep === 1 ? 'Sudah Sampai di Titik Jemput' : 'Selesaikan Pengantaran'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Daily Incentive Progress Bar */}
      <View style={styles.incentiveCard}>
        <View style={styles.incTop}>
          <Text style={styles.incTitle}>Bonus Insentif Harian</Text>
          <Text style={styles.incCount}>{trips} / 12 Trip</Text>
        </View>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${incentivePct}%` }]} />
        </View>
        <Text style={styles.incNote}>
          {trips >= 12
            ? 'Selamat! Target bonus Rp 35.000 tercapai!'
            : `Selesaikan ${12 - trips} trip lagi untuk klaim bonus Rp 35.000!`}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 100, gap: 14 },
  offlineBox: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 16 },
  offlineIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  offlineTitle: { fontSize: 16, fontWeight: '800', color: COLORS.dark },
  offlineDesc: { fontSize: 12, color: COLORS.muted, textAlign: 'center', marginTop: 6, lineHeight: 18 },
  goOnlineBtn: {
    marginTop: 18,
    backgroundColor: COLORS.blue,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 14,
  },
  goOnlineBtnText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
  incomingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pulseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.blue },
  incomingLabel: { fontSize: 12, fontWeight: '800', color: COLORS.blue },
  cycleBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cycleText: { fontSize: 11, fontWeight: '800', color: COLORS.blue },
  orderCard: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 2,
    borderColor: COLORS.blue,
  },
  orderTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  serviceBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  serviceBadgeText: { fontSize: 11, fontWeight: '800' },
  distText: { fontSize: 11, fontWeight: '800', color: COLORS.muted },
  fareHighlight: {
    backgroundColor: COLORS.lightBlue,
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  fareCaption: { fontSize: 9, fontWeight: '800', color: COLORS.muted },
  fareValue: { fontSize: 20, fontWeight: '800', color: COLORS.dark },
  bonusBadge: { backgroundColor: COLORS.yellow, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  bonusBadgeText: { fontSize: 10, fontWeight: '800', color: COLORS.dark },
  routeItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  routeCap: { fontSize: 9, fontWeight: '800', color: COLORS.mutedLight },
  routeVal: { fontSize: 12, fontWeight: '700', color: COLORS.dark, marginTop: 1 },
  noteBox: {
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 12,
    padding: 10,
  },
  noteText: { fontSize: 11, color: '#78350F' },
  rejectBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  rejectBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.muted },
  acceptBtn: {
    flex: 2,
    backgroundColor: COLORS.yellow,
    borderRadius: 12,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  acceptBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.dark },
  activeBanner: {
    backgroundColor: COLORS.blue,
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  activeOverline: { fontSize: 9, fontWeight: '800', color: '#BFDBFE' },
  activeStepTitle: { fontSize: 14, fontWeight: '800', color: '#FFF', marginTop: 2 },
  navIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  custCard: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  custTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  custName: { fontSize: 13, fontWeight: '800', color: COLORS.dark },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  custMeta: { fontSize: 12, color: COLORS.muted },
  advanceBtn: {
    backgroundColor: COLORS.darkBlue,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
  },
  advanceBtnText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  incentiveCard: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  incTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  incTitle: { fontSize: 12, fontWeight: '800', color: COLORS.dark },
  incCount: { fontSize: 11, fontWeight: '800', color: COLORS.blue },
  barTrack: { height: 10, backgroundColor: '#F1F5F9', borderRadius: 6, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: COLORS.blue, borderRadius: 6 },
  incNote: { fontSize: 10, color: COLORS.mutedLight, marginTop: 6 },
});

import React, { useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../config';
import { PassengerApi } from '../services/api';
import GoogleMapTracking from '../components/GoogleMapTracking';

export default function HomeScreen({
  user,
  token,
  balance,
  onUpdateBalance,
  onOrderCompleted,
  onNavigateTab,
  showToast,
}) {
  const [sheetVisible, setSheetVisible] = useState(false);
  const [step, setStep] = useState('form'); // 'form' | 'tracking'
  const [selectedService, setSelectedService] = useState('motor');
  const [subType, setSubType] = useState('Kirim Paket');
  const [itemNote, setItemNote] = useState('');
  const [pickup, setPickup] = useState('Jl. Jenderal Sudirman Kav. 21');
  const [dropoff, setDropoff] = useState('Apartemen Taman Rasuna Tower 5');
  const [activeOrder, setActiveOrder] = useState(null);
  const [driverMatched, setDriverMatched] = useState(false);

  const km = Math.max(2.1, ((dropoff.length % 7) + 2.4)).toFixed(1);
  const rate = selectedService === 'mobil' ? 5500 : selectedService === 'paket_makanan' ? 3200 : 2500;
  const finalFare = Math.round((parseFloat(km) * rate) / 500) * 500 + 4000;
  const origFare = finalFare + 4000;

  const openBooking = (service, customDropoff = null) => {
    setSelectedService(service);
    if (customDropoff) setDropoff(customDropoff);
    setStep('form');
    setDriverMatched(false);
    setSheetVisible(true);
  };

  const handleTopUp = async () => {
    await PassengerApi.topUpWallet(50000, token);
    onUpdateBalance(balance + 50000);
    showToast('Top Up QuickPay +Rp 50.000 berhasil!', 'success');
  };

  const handleSubmitOrder = async () => {
    if (balance < finalFare) {
      showToast('Saldo QuickPay tidak cukup, silakan Top Up dulu!', 'warning');
      return;
    }

    const serviceLabel =
      selectedService === 'motor'
        ? 'Ojek Motor'
        : selectedService === 'mobil'
        ? 'Ojek Mobil'
        : `Paket & Makanan (${subType})`;

    const apiRes = await PassengerApi.createOrder(
      {
        service_type: selectedService,
        sub_type: selectedService === 'paket_makanan' ? subType : null,
        pickup_address: pickup,
        dropoff_address: dropoff,
        distance_km: parseFloat(km),
        fare: finalFare,
        item_note: itemNote,
        payment_method: 'QuickPay',
      },
      token
    );

    onUpdateBalance(balance - finalFare);

    const newOrd = {
      id: apiRes?.order?.id || Date.now(),
      code: apiRes?.order?.order_code || `ORD-${Math.floor(920 + Math.random() * 70)}`,
      service: serviceLabel,
      route: `${pickup.split(',')[0]} → ${dropoff.split(',')[0]}`,
      price: `Rp ${finalFare.toLocaleString('id-ID')}`,
      status: 'Diantar',
      time: 'Baru saja',
    };
    setActiveOrder(newOrd);
    setStep('tracking');
    setDriverMatched(false);

    setTimeout(() => {
      setDriverMatched(true);
      showToast('Mitra Driver Budi Santoso menerima pesanan Anda!', 'success');
    }, 1400);
  };

  const handleCompleteOrder = async () => {
    if (activeOrder) {
      await PassengerApi.updateOrderStatus(activeOrder.id, 'completed', token);
      onOrderCompleted({ ...activeOrder, status: 'Selesai' });
      setActiveOrder(null);
    }
    setSheetVisible(false);
    showToast('Perjalanan selesai! Terima kasih telah menggunakan Quick Jek.', 'success');
  };

  const handleCancelOrder = async () => {
    if (activeOrder) {
      await PassengerApi.cancelOrder(activeOrder.id, token);
      setActiveOrder(null);
    }
    setSheetVisible(false);
    showToast('Pesanan dibatalkan.', 'warning');
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 96 }} showsVerticalScrollIndicator={false}>
        {/* Top Blue Gradient Header */}
        <LinearGradient colors={[COLORS.blue, COLORS.brightBlue]} style={styles.header}>
          <View style={styles.headerTopRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Image source={require('../../assets/logo.jpg')} style={styles.headerLogo} />
              <View>
                <Text style={styles.greeting}>Selamat Pagi 👋</Text>
                <Text style={styles.userName}>{user.name}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.bellBtn}
              onPress={() => showToast('Tidak ada notifikasi baru', 'info')}
            >
              <Ionicons name="notifications-outline" size={20} color={COLORS.yellow} />
            </TouchableOpacity>
          </View>

          {/* Search Bar Trigger */}
          <TouchableOpacity style={styles.searchBar} onPress={() => openBooking('motor')}>
            <Ionicons name="search" size={18} color={COLORS.blue} />
            <Text style={styles.searchPlaceholder}>Mau ke mana atau kirim apa hari ini?</Text>
          </TouchableOpacity>
        </LinearGradient>

        {/* Floating QuickPay Wallet Card */}
        <View style={styles.walletWrap}>
          <View style={styles.walletCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={styles.walletIconBox}>
                <Ionicons name="wallet" size={20} color={COLORS.yellow} />
              </View>
              <View>
                <Text style={styles.walletLabel}>QUICKPAY</Text>
                <Text style={styles.walletBalance}>
                  Rp {balance.toLocaleString('id-ID')}
                </Text>
                <Text style={styles.walletPoin}>{user.points || 1240} QuickPoin</Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity style={styles.walletAction} onPress={handleTopUp}>
                <View style={[styles.walletActionIcon, { backgroundColor: COLORS.yellow }]}>
                  <Ionicons name="add" size={15} color={COLORS.dark} />
                </View>
                <Text style={styles.walletActionText}>Top Up</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.walletAction}
                onPress={() => onNavigateTab('orders')}
              >
                <View style={[styles.walletActionIcon, { backgroundColor: COLORS.blue }]}>
                  <Ionicons name="time-outline" size={14} color="#FFF" />
                </View>
                <Text style={styles.walletActionText}>Riwayat</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.walletAction}
                onPress={() => showToast('Voucher Hemat 30% siap dipakai!', 'success')}
              >
                <View style={[styles.walletActionIcon, { backgroundColor: COLORS.darkBlue }]}>
                  <Ionicons name="pricetag-outline" size={13} color={COLORS.yellow} />
                </View>
                <Text style={styles.walletActionText}>Promo</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* 3 CORE SERVICES GRID */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Layanan Utama</Text>
            <View style={styles.badge24}>
              <Text style={styles.badge24Text}>Siap 24 Jam</Text>
            </View>
          </View>

          <View style={styles.serviceGrid}>
            <TouchableOpacity style={styles.serviceCard} onPress={() => openBooking('motor')}>
              <View style={styles.serviceIconBlue}>
                <MaterialCommunityIcons name="motorbike" size={28} color={COLORS.blue} />
              </View>
              <Text style={styles.serviceName}>Ojek Motor</Text>
              <Text style={styles.serviceSub}>Cepat & Gesit</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.serviceCard} onPress={() => openBooking('mobil')}>
              <View style={styles.serviceIconBlue}>
                <Ionicons name="car-sport" size={26} color={COLORS.blue} />
              </View>
              <Text style={styles.serviceName}>Ojek Mobil</Text>
              <Text style={styles.serviceSub}>Nyaman Ber-AC</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.serviceCard}
              onPress={() => openBooking('paket_makanan')}
            >
              <View style={styles.badge2in1}>
                <Text style={styles.badge2in1Text}>2-in-1</Text>
              </View>
              <View style={styles.serviceIconAmber}>
                <Ionicons name="cube" size={26} color={COLORS.amberText} />
              </View>
              <Text style={styles.serviceName}>Paket & Makanan</Text>
              <Text style={styles.serviceSub}>Antar Instan</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Destinations */}
        <View style={styles.section}>
          <Text style={styles.sectionOverline}>TUJUAN CEPAT & FAVORIT</Text>
          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => openBooking('motor', 'Stasiun Sudirman Baru')}
          >
            <View style={styles.quickIconBlue}>
              <Ionicons name="train-outline" size={18} color={COLORS.blue} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.quickTitle}>Stasiun Sudirman Baru</Text>
              <Text style={styles.quickSub}>Jl. Tanjung Karang No. 1 • 3.4 km</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.mutedLight} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => openBooking('paket_makanan', 'Kopi Kenangan & Ayam Geprek Bensu')}
          >
            <View style={styles.quickIconAmber}>
              <Ionicons name="restaurant-outline" size={18} color={COLORS.amberText} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.quickTitle}>Pesan Makan Siang / Paket Kilat</Text>
              <Text style={styles.quickSub}>Gratis ongkir s/d Rp 10.000 hari ini</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.mutedLight} />
          </TouchableOpacity>
        </View>

        {/* Promo Banner */}
        <View style={styles.section}>
          <LinearGradient
            colors={[COLORS.darkBlue, COLORS.blue, COLORS.brightBlue]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.promoBanner}
          >
            <View style={styles.promoTag}>
              <Text style={styles.promoTagText}>PROMO SPESIAL</Text>
            </View>
            <Text style={styles.promoTitle}>
              Diskon 40% Ojek Motor, Mobil & Antar Paket!
            </Text>
            <Text style={styles.promoSub}>
              Pakai kode <Text style={{ color: COLORS.yellow, fontWeight: '800' }}>QUICKJEKBIRU</Text>
            </Text>
          </LinearGradient>
        </View>
      </ScrollView>

      {/* INTERACTIVE BOOKING & LIVE GOOGLE MAPS TRACKING MODAL */}
      <Modal visible={sheetVisible} transparent animationType="slide">
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheetCard}>
            <View style={styles.sheetTopRow}>
              <View
                style={[
                  styles.sheetBadge,
                  selectedService === 'paket_makanan' && { backgroundColor: COLORS.yellow },
                ]}
              >
                <Text
                  style={[
                    styles.sheetBadgeText,
                    selectedService === 'paket_makanan' && { color: COLORS.dark },
                  ]}
                >
                  {selectedService === 'motor'
                    ? 'Ojek Motor'
                    : selectedService === 'mobil'
                    ? 'Ojek Mobil'
                    : `Paket & Makanan • ${subType}`}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setSheetVisible(false)}
              >
                <Ionicons name="close" size={18} color={COLORS.muted} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {step === 'form' ? (
                <View style={{ gap: 12 }}>
                  {/* Service Switcher Pills */}
                  <View style={styles.pillRow}>
                    {[
                      { key: 'motor', label: 'Ojek Motor' },
                      { key: 'mobil', label: 'Ojek Mobil' },
                      { key: 'paket_makanan', label: 'Paket & Makan' },
                    ].map((item) => (
                      <TouchableOpacity
                        key={item.key}
                        style={[
                          styles.pillBtn,
                          selectedService === item.key && styles.pillBtnActive,
                        ]}
                        onPress={() => setSelectedService(item.key)}
                      >
                        <Text
                          style={[
                            styles.pillText,
                            selectedService === item.key && styles.pillTextActive,
                          ]}
                        >
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Sub-type for Paket & Makanan */}
                  {selectedService === 'paket_makanan' && (
                    <View style={styles.subTypeBox}>
                      <Text style={styles.subTypeLabel}>Pilih Jenis Pengantaran:</Text>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        {['Kirim Paket', 'Antar Makanan'].map((st) => (
                          <TouchableOpacity
                            key={st}
                            style={[
                              styles.subTypeBtn,
                              subType === st && styles.subTypeBtnActive,
                            ]}
                            onPress={() => setSubType(st)}
                          >
                            <Text
                              style={[
                                styles.subTypeBtnText,
                                subType === st && { color: COLORS.dark, fontWeight: '800' },
                              ]}
                            >
                              {st}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                      <TextInput
                        style={styles.noteInput}
                        value={itemNote}
                        onChangeText={setItemNote}
                        placeholder="Catatan barang/menu (cth: Dokumen / Nasi Goreng 2x)"
                      />
                    </View>
                  )}

                  {/* Pickup & Dropoff */}
                  <View style={styles.routeBox}>
                    <View style={styles.routeRow}>
                      <View style={[styles.dot, { backgroundColor: COLORS.blue }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.routeLabel}>TITIK JEMPUT / RESTO</Text>
                        <TextInput
                          style={styles.routeInput}
                          value={pickup}
                          onChangeText={setPickup}
                        />
                      </View>
                    </View>
                    <View style={styles.dashedLine} />
                    <View style={styles.routeRow}>
                      <View style={[styles.dot, { backgroundColor: COLORS.yellow }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.routeLabel}>TUJUAN ANTAR</Text>
                        <TextInput
                          style={styles.routeInput}
                          value={dropoff}
                          onChangeText={setDropoff}
                        />
                      </View>
                    </View>
                  </View>

                  {/* Fare Estimation */}
                  <View style={styles.fareCard}>
                    <View>
                      <Text style={styles.fareDist}>
                        Estimasi Jarak: <Text style={{ fontWeight: '800', color: COLORS.dark }}>{km} km</Text> (12 mnt)
                      </Text>
                      <Text style={styles.farePay}>Pembayaran: QuickPay</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.fareOrig}>
                        Rp {origFare.toLocaleString('id-ID')}
                      </Text>
                      <Text style={styles.fareFinal}>
                        Rp {finalFare.toLocaleString('id-ID')}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity style={styles.ctaOrder} onPress={handleSubmitOrder}>
                    <Text style={styles.ctaOrderText}>Pesan Sekarang</Text>
                    <Ionicons name="arrow-forward" size={18} color={COLORS.dark} />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={{ gap: 12 }}>
                  {/* Real Google Maps Tracking */}
                  <GoogleMapTracking height={200} />

                  <View style={styles.statusBox}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={styles.statusTitle}>
                        {driverMatched
                          ? 'Driver Ditemukan! Menuju Titik Jemput'
                          : 'Mencari Mitra Driver Terdekat...'}
                      </Text>
                      <View style={styles.etaBadge}>
                        <Text style={styles.etaText}>~2 mnt</Text>
                      </View>
                    </View>
                    <Text style={styles.statusDesc}>
                      {driverMatched
                        ? 'Mitra sedang bergerak menuju lokasi Anda melalui rute Google Maps.'
                        : 'Menghubungkan pesanan Anda ke jaringan driver Quick Jek.'}
                    </Text>
                  </View>

                  {driverMatched && (
                    <View style={styles.driverCard}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <View style={styles.driverAvatar}>
                          <Text style={styles.driverAvatarText}>BS</Text>
                        </View>
                        <View>
                          <Text style={styles.driverName}>Budi Santoso ★ 4.95</Text>
                          <Text style={styles.driverVehicle}>
                            {selectedService === 'mobil'
                              ? 'Toyota Avanza • B 1928 KJH'
                              : 'Honda Vario 160 • B 4829 TYZ'}
                          </Text>
                        </View>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <TouchableOpacity
                          style={styles.iconCircle}
                          onPress={() => showToast('Membuka obrolan dengan driver...', 'info')}
                        >
                          <Ionicons name="chatbubble-outline" size={16} color={COLORS.blue} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.iconCircle}
                          onPress={() => showToast('Menghubungi driver via panggilan gratis...', 'info')}
                        >
                          <Ionicons name="call-outline" size={16} color={COLORS.blue} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}

                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity style={styles.finishBtn} onPress={handleCompleteOrder}>
                      <Text style={styles.finishBtnText}>Simulasi Pesanan Selesai</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.cancelBtn} onPress={handleCancelOrder}>
                      <Text style={styles.cancelBtnText}>Batalkan</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 52,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerLogo: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#FFF' },
  greeting: { fontSize: 11, color: '#DBEAFE', fontWeight: '600' },
  userName: { fontSize: 17, color: '#FFF', fontWeight: '800' },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchPlaceholder: { color: COLORS.muted, fontSize: 13, fontWeight: '500' },
  walletWrap: { paddingHorizontal: 16, marginTop: -34 },
  walletCard: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 4,
    shadowColor: '#081B3A',
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  walletIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletLabel: { fontSize: 10, fontWeight: '800', color: COLORS.blue },
  walletBalance: { fontSize: 15, fontWeight: '800', color: COLORS.dark },
  walletPoin: { fontSize: 10, fontWeight: '700', color: '#D97706' },
  walletAction: { alignItems: 'center', gap: 4 },
  walletActionIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletActionText: { fontSize: 10, fontWeight: '700', color: COLORS.dark },
  section: { paddingHorizontal: 16, marginTop: 18 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: COLORS.dark },
  badge24: {
    backgroundColor: COLORS.lightBlue,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badge24Text: { fontSize: 10, fontWeight: '800', color: COLORS.blue },
  serviceGrid: { flexDirection: 'row', gap: 10 },
  serviceCard: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    position: 'relative',
  },
  serviceIconBlue: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  serviceIconAmber: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.amberBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  badge2in1: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: COLORS.yellow,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badge2in1Text: { fontSize: 8, fontWeight: '800', color: COLORS.dark },
  serviceName: { fontSize: 11, fontWeight: '800', color: COLORS.dark, textAlign: 'center' },
  serviceSub: { fontSize: 10, color: COLORS.mutedLight, marginTop: 2 },
  sectionOverline: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.muted,
    marginBottom: 8,
  },
  quickCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  quickIconBlue: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickIconAmber: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.amberBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTitle: { fontSize: 12, fontWeight: '700', color: COLORS.dark },
  quickSub: { fontSize: 11, color: COLORS.mutedLight, marginTop: 2 },
  promoBanner: { borderRadius: 18, padding: 16 },
  promoTag: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.yellow,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginBottom: 6,
  },
  promoTagText: { fontSize: 10, fontWeight: '800', color: COLORS.dark },
  promoTitle: { color: '#FFF', fontSize: 14, fontWeight: '800', lineHeight: 20 },
  promoSub: { color: '#DBEAFE', fontSize: 11, marginTop: 4 },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8,27,58,0.58)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    maxHeight: '88%',
  },
  sheetTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sheetBadge: {
    backgroundColor: COLORS.lightBlue,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  sheetBadgeText: { fontSize: 11, fontWeight: '800', color: COLORS.blue },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    padding: 4,
    borderRadius: 12,
    gap: 4,
  },
  pillBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  pillBtnActive: { backgroundColor: COLORS.blue },
  pillText: { fontSize: 11, fontWeight: '700', color: COLORS.muted },
  pillTextActive: { color: '#FFF', fontWeight: '800' },
  subTypeBox: {
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.yellow,
    borderRadius: 16,
    padding: 10,
    gap: 8,
  },
  subTypeLabel: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  subTypeBtn: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  subTypeBtnActive: { backgroundColor: COLORS.yellow, borderColor: COLORS.yellow },
  subTypeBtnText: { fontSize: 11, fontWeight: '700', color: COLORS.muted },
  noteInput: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
  },
  routeBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  routeLabel: { fontSize: 9, fontWeight: '800', color: COLORS.mutedLight },
  routeInput: { fontSize: 13, fontWeight: '700', color: COLORS.dark, paddingVertical: 2 },
  dashedLine: { height: 1, backgroundColor: COLORS.border, marginVertical: 8 },
  fareCard: {
    backgroundColor: COLORS.lightBlue,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fareDist: { fontSize: 11, color: '#475569' },
  farePay: { fontSize: 12, fontWeight: '800', color: COLORS.blue, marginTop: 2 },
  fareOrig: { fontSize: 10, textDecorationLine: 'line-through', color: COLORS.mutedLight },
  fareFinal: { fontSize: 17, fontWeight: '800', color: COLORS.dark },
  ctaOrder: {
    backgroundColor: COLORS.yellow,
    borderRadius: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaOrderText: { fontSize: 14, fontWeight: '800', color: COLORS.dark },
  statusBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statusTitle: { fontSize: 12, fontWeight: '800', color: COLORS.blue, flex: 1 },
  etaBadge: { backgroundColor: COLORS.yellow, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  etaText: { fontSize: 10, fontWeight: '800', color: COLORS.dark },
  statusDesc: { fontSize: 11, color: COLORS.muted, marginTop: 4 },
  driverCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  driverAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.darkBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverAvatarText: { color: COLORS.yellow, fontWeight: '800', fontSize: 14 },
  driverName: { fontSize: 12, fontWeight: '800', color: COLORS.dark },
  driverVehicle: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishBtn: {
    flex: 1,
    backgroundColor: COLORS.blue,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  finishBtnText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  cancelBtn: {
    paddingHorizontal: 16,
    backgroundColor: COLORS.redBg,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelBtnText: { color: COLORS.red, fontSize: 12, fontWeight: '700' },
});

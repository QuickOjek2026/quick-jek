import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { COLORS } from '../config';
import { PassengerApi } from '../services/api';
import { triggerQuickJekAlert } from '../utils/notify';
import InteractiveMap from '../components/InteractiveMap';

export default function HomeScreen({
  user,
  token,
  balance,
  promos = [],
  tariffs = [],
  appFeeConfig = { enabled: false, amount: 0 },
  mapPoints = [],
  pickupBarcodeEnabled,
  onTogglePickupBarcode,
  onUpdateBalance,
  onOrderUpdated,
  onNavigateTab,
  onOpenOrderChat,
  showToast,
}) {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [step, setStep] = useState('form'); // 'form' | 'tracking'
  const [selectedService, setSelectedService] = useState('motor');
  const [subType, setSubType] = useState('Kirim Paket');
  const [itemNote, setItemNote] = useState('');
  const [locationNote, setLocationNote] = useState('');
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('QuickPay');
  const [submitting, setSubmitting] = useState(false);

  // Top Up Form Modal (Upload Transfer Proof -> Admin Confirmation)
  const [topupVisible, setTopupVisible] = useState(false);
  const [topupAmount, setTopupAmount] = useState('50000');
  const [topupNote, setTopupNote] = useState('');
  const [topupProofUri, setTopupProofUri] = useState(null);
  const [topupProofDataUrl, setTopupProofDataUrl] = useState(null);
  const [topupSubmitting, setTopupSubmitting] = useState(false);
  const [topupHistory, setTopupHistory] = useState([]);
  const [topupQrImage, setTopupQrImage] = useState(null);
  const [topupQrLabel, setTopupQrLabel] = useState('QRIS Resmi Quick Jek');

  // Wallet History Modal (Riwayat Saldo Masuk & Keluar)
  const [walletHistVisible, setWalletHistVisible] = useState(false);
  const [walletTx, setWalletTx] = useState([]);

  // Post-completion Driver Rating Modal (1-5 Stars)
  const [rateOrderTarget, setRateOrderTarget] = useState(null);
  const [rateStars, setRateStars] = useState(5);
  const [rateReview, setRateReview] = useState('');
  const [rateBusy, setRateBusy] = useState(false);

  // Default pickup = real GPS position; default dropoff = EMPTY until user taps/sets destination
  const [pickupCoord, setPickupCoord] = useState({ latitude: -7.1568, longitude: 112.6555 });
  const [dropoffCoord, setDropoffCoord] = useState(null);
  const [pickupAddr, setPickupAddr] = useState('Mendeteksi lokasi GPS Anda...');
  const [dropoffAddr, setDropoffAddr] = useState('');
  const [distanceKm, setDistanceKm] = useState(0);
  const [durationMin, setDurationMin] = useState(0);

  // Live order tracking
  const [activeOrder, setActiveOrder] = useState(null);
  const [assignedDriver, setAssignedDriver] = useState(null);

  // Fetch real GPS on mount so pickup defaults to passenger's exact current location
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          const lat = loc.coords.latitude;
          const lng = loc.coords.longitude;
          setPickupCoord({ latitude: lat, longitude: lng });
          let addr = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
          try {
            const geo = await fetch(`https://photon.komoot.io/reverse?lon=${lng}&lat=${lat}`);
            const data = await geo.json();
            if (data?.features?.length > 0) {
              const p = data.features[0].properties || {};
              addr = [p.name, p.street, p.city || p.county].filter(Boolean).join(', ') || addr;
            }
          } catch (_) {}
          setPickupAddr(addr);
        } else {
          setPickupAddr('Izinkan GPS untuk lokasi penjemputan otomatis');
        }
      } catch (_) {}
    })();
  }, []);

  // Poll active order status every 4 seconds against live server
  useEffect(() => {
    if (!activeOrder || !token) return;
    if (activeOrder.status === 'completed' || activeOrder.status === 'cancelled') return;

    const timer = setInterval(async () => {
      if (AppState.currentState !== 'active') return;
      try {
        const res = await PassengerApi.getOrder(activeOrder.id, token);
        if (res.order) {
          const prevStatus = activeOrder.status;
          const nextStatus = res.order.status;
          setActiveOrder(res.order);
          if (res.driver) setAssignedDriver(res.driver);

          // Notify passenger with "Quick Jek" sound + 5s vibration when driver accepts!
          if (prevStatus === 'searching' && nextStatus === 'accepted') {
            const drvName = res.driver?.name || res.order.driver_name || 'Mitra Driver';
            triggerQuickJekAlert(
              'Pesanan Diterima Driver!',
              `${drvName} sedang menuju titik penjemputan Anda.`
            );
            showToast(`Driver ${drvName} menerima pesanan Anda!`, 'success');
          } else if (prevStatus === 'accepted' && nextStatus === 'arrived_pickup') {
            triggerQuickJekAlert(
              'Driver Sudah Tiba!',
              'Mitra Driver sudah sampai di titik penjemputan Anda.'
            );
          }

          if (nextStatus === 'completed') {
            onOrderUpdated();
            setRateOrderTarget(res.order);
            setRateStars(5);
            setRateReview('');
            showToast('Perjalanan selesai! Silakan beri penilaian untuk driver.', 'success');
          }
        }
      } catch (_) {}
    }, 6000);

    return () => clearInterval(timer);
  }, [activeOrder?.id, activeOrder?.status, token]);

  const serviceTariff = tariffs.find((t) => t.service_key === selectedService);
  const rate = serviceTariff?.rate_per_km ?? (selectedService === 'mobil' ? 5000 : selectedService === 'paket_makanan' ? 3000 : 2500);
  const minFare = serviceTariff?.min_fare ?? (selectedService === 'mobil' ? 20000 : selectedService === 'paket_makanan' ? 12000 : 10000);
  const rawFare = Math.max(minFare, Math.round((distanceKm * rate) / 500) * 500);

  const matchedPromo = promos.find(
    (p) => p.is_active && p.code.toUpperCase() === promoCodeInput.trim().toUpperCase()
  );
  const discount = matchedPromo
    ? Math.min(matchedPromo.max_discount, Math.round(rawFare * (matchedPromo.discount_percent / 100)))
    : 0;
  const appFee = appFeeConfig?.enabled ? Number(appFeeConfig.amount || 0) : 0;
  const finalFare = Math.max(5000, rawFare - discount) + appFee;

  const filteredMapPoints = (mapPoints || [])
    .filter((pt) => {
      const q = dropoffAddr.trim().toLowerCase();
      if (!q) return true;
      return (
        (pt.name || '').toLowerCase().includes(q) ||
        (pt.category || '').toLowerCase().includes(q)
      );
    })
    .slice(0, 5);

  const openWalletHistory = async () => {
    setWalletHistVisible(true);
    try {
      const res = await PassengerApi.walletTransactions(token);
      if (typeof res.wallet_balance === 'number') onUpdateBalance(res.wallet_balance);
      if (res.transactions) setWalletTx(res.transactions);
    } catch (_) {}
  };

  const handleSubmitDriverRating = async () => {
    if (!rateOrderTarget || rateBusy) return;
    setRateBusy(true);
    try {
      await PassengerApi.rateOrder(rateOrderTarget.id, rateStars, rateReview.trim() || null, token);
      setRateOrderTarget(null);
      onOrderUpdated();
      showToast('Terima kasih atas penilaian Anda untuk Driver!', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal mengirim penilaian.', 'warning');
    } finally {
      setRateBusy(false);
    }
  };

  const openBooking = (service) => {
    setSelectedService(service);
    setStep(activeOrder && !['completed', 'cancelled'].includes(activeOrder.status) ? 'tracking' : 'form');
    setSheetVisible(true);
  };

  const openTopUpModal = async () => {
    setTopupVisible(true);
    try {
      const res = await PassengerApi.listTopupRequests(token);
      if (typeof res.wallet_balance === 'number') onUpdateBalance(res.wallet_balance);
      if (res.requests) setTopupHistory(res.requests);
      if (res.qr_image) setTopupQrImage(res.qr_image);
      if (res.qr_label) setTopupQrLabel(res.qr_label);
    } catch (_) {}
  };

  const pickTransferProof = async (useCamera = false) => {
    try {
      const perm = useCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showToast('Izin akses foto/kamera diperlukan untuk upload bukti transfer.', 'warning');
        return;
      }
      const result = useCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.4, base64: true })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.4, base64: true });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        setTopupProofUri(asset.uri);
        const mime = asset.mimeType || 'image/jpeg';
        setTopupProofDataUrl(`data:${mime};base64,${asset.base64}`);
      }
    } catch (err) {
      showToast('Gagal memilih foto bukti transfer.', 'warning');
    }
  };

  const handleSubmitTopUp = async () => {
    const nominal = parseInt(String(topupAmount).replace(/\D/g, ''), 10);
    if (!nominal || nominal < 5000) {
      showToast('Nominal Top Up minimal Rp 5.000.', 'warning');
      return;
    }
    if (!topupProofDataUrl) {
      showToast('Silakan upload foto bukti transfer terlebih dahulu.', 'warning');
      return;
    }
    setTopupSubmitting(true);
    try {
      await PassengerApi.createTopupRequest(
        {
          amount: nominal,
          proof_image: topupProofDataUrl,
          note: topupNote.trim() || null,
        },
        token
      );
      setTopupNote('');
      setTopupProofUri(null);
      setTopupProofDataUrl(null);
      const res = await PassengerApi.listTopupRequests(token);
      if (res.requests) setTopupHistory(res.requests);
      showToast('Bukti Top Up terkirim! Menunggu konfirmasi dari Admin.', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal mengirim permintaan Top Up.', 'warning');
    } finally {
      setTopupSubmitting(false);
    }
  };

  const handleSubmitOrder = async () => {
    if (!dropoffCoord || !dropoffAddr.trim()) {
      showToast('Ketuk peta untuk menentukan lokasi tujuan terlebih dahulu.', 'warning');
      return;
    }
    if (paymentMethod === 'QuickPay' && balance < finalFare) {
      showToast('Saldo QuickPay tidak cukup. Silakan Top Up atau pilih Tunai.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const res = await PassengerApi.createOrder(
        {
          service_type: selectedService,
          sub_type: selectedService === 'paket_makanan' ? subType : null,
          pickup_address: pickupAddr,
          dropoff_address: dropoffAddr,
          pickup_lat: pickupCoord.latitude,
          pickup_lng: pickupCoord.longitude,
          dropoff_lat: dropoffCoord.latitude,
          dropoff_lng: dropoffCoord.longitude,
          distance_km: distanceKm,
          payment_method: paymentMethod,
          promo_code: matchedPromo ? matchedPromo.code : null,
          item_note: itemNote,
          location_note: locationNote.trim() || null,
          pickup_barcode_required: pickupBarcodeEnabled,
        },
        token
      );
      if (typeof res.wallet_balance === 'number') onUpdateBalance(res.wallet_balance);
      setActiveOrder(res.order);
      setAssignedDriver(null);
      setStep('tracking');
      onOrderUpdated();
      showToast('Pesanan dibuat! Mencari driver online terdekat...', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal membuat pesanan.', 'warning');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!activeOrder) return;
    try {
      const res = await PassengerApi.cancelOrder(activeOrder.id, token);
      if (typeof res.wallet_balance === 'number') onUpdateBalance(res.wallet_balance);
      setActiveOrder(null);
      setAssignedDriver(null);
      setStep('form');
      setSheetVisible(false);
      onOrderUpdated();
      showToast('Pesanan berhasil dibatalkan.', 'info');
    } catch (err) {
      showToast(err.message || 'Pesanan tidak dapat dibatalkan.', 'warning');
    }
  };

  const activePromoBanner = promos.find((p) => p.is_active);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 + insets.bottom }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            colors={[COLORS.blue]}
            onRefresh={async () => {
              setRefreshing(true);
              try {
                if (onOrderUpdated) await onOrderUpdated();
                showToast('Data berhasil diperbarui.', 'info');
              } finally {
                setRefreshing(false);
              }
            }}
          />
        }
      >
        {/* Top Blue Gradient Header */}
        <LinearGradient colors={[COLORS.blue, COLORS.brightBlue]} style={styles.header}>
          <View style={styles.headerTopRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Image source={require('../../assets/logo.jpg')} style={styles.headerLogo} />
              <View>
                <Text style={styles.greeting}>Selamat Datang 👋</Text>
                <Text style={styles.userName}>{user.name}</Text>
              </View>
            </View>
            {activeOrder && !['completed', 'cancelled'].includes(activeOrder.status) && (
              <TouchableOpacity style={styles.activePill} onPress={() => { setStep('tracking'); setSheetVisible(true); }}>
                <Text style={styles.activePillText}>Order Aktif</Text>
              </TouchableOpacity>
            )}
          </View>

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
                <Text style={styles.walletBalance}>Rp {balance.toLocaleString('id-ID')}</Text>
                <Text style={styles.walletPoin}>{user.points || 0} QuickPoin</Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity style={styles.walletAction} onPress={openTopUpModal}>
                <View style={[styles.walletActionIcon, { backgroundColor: COLORS.yellow }]}>
                  <Ionicons name="add" size={15} color={COLORS.dark} />
                </View>
                <Text style={styles.walletActionText}>Top Up</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.walletAction} onPress={openWalletHistory}>
                <View style={[styles.walletActionIcon, { backgroundColor: COLORS.blue }]}>
                  <Ionicons name="time-outline" size={14} color="#FFF" />
                </View>
                <Text style={styles.walletActionText}>Riwayat</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* 3 CORE SERVICES GRID */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Layanan Utama</Text>
            <View style={styles.badge24}><Text style={styles.badge24Text}>Siap 24 Jam</Text></View>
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

            <TouchableOpacity style={styles.serviceCard} onPress={() => openBooking('paket_makanan')}>
              <View style={styles.badge2in1}><Text style={styles.badge2in1Text}>2-in-1</Text></View>
              <View style={styles.serviceIconAmber}>
                <Ionicons name="cube" size={26} color={COLORS.amberText} />
              </View>
              <Text style={styles.serviceName}>Paket & Makanan</Text>
              <Text style={styles.serviceSub}>Antar Instan</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Live Promo Banner (Only shown when Super Admin activates a promo!) */}
        {activePromoBanner && (
          <View style={styles.section}>
            <TouchableOpacity
              onPress={() => {
                setPromoCodeInput(activePromoBanner.code);
                openBooking('motor');
              }}
            >
              <LinearGradient
                colors={[COLORS.darkBlue, COLORS.blue, COLORS.brightBlue]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.promoBanner}
              >
                <View style={styles.promoTag}>
                  <Text style={styles.promoTagText}>PROMO AKTIF • DISKON {activePromoBanner.discount_percent}%</Text>
                </View>
                <Text style={styles.promoTitle}>{activePromoBanner.title}</Text>
                <Text style={styles.promoSub}>
                  Ketuk untuk pakai kode{' '}
                  <Text style={{ color: COLORS.yellow, fontWeight: '800' }}>{activePromoBanner.code}</Text>
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* INTERACTIVE BOOKING & LIVE TRACKING MODAL (Safe above Android Nav Bar & Back Button!) */}
      <Modal visible={sheetVisible} transparent animationType="slide" statusBarTranslucent onRequestClose={() => setSheetVisible(false)}>
        <View style={styles.sheetBackdrop}>
          <View style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom, 28) + 18 }]}>
            <View style={styles.sheetTopRow}>
              <View style={[styles.sheetBadge, selectedService === 'paket_makanan' && { backgroundColor: COLORS.yellow }]}>
                <Text style={[styles.sheetBadgeText, selectedService === 'paket_makanan' && { color: COLORS.dark }]}>
                  {selectedService === 'motor' ? 'Ojek Motor' : selectedService === 'mobil' ? 'Ojek Mobil' : `Paket & Makanan • ${subType}`}
                </Text>
              </View>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setSheetVisible(false)}>
                <Ionicons name="close" size={18} color={COLORS.muted} />
              </TouchableOpacity>
            </View>

            {/* PINNED INTERACTIVE MAP ABOVE SCROLLVIEW — SO USER CAN PAN/DRAG MAP FREELY */}
            <View style={{ marginBottom: 10 }}>
              {step === 'form' ? (
                <InteractiveMap
                  pickup={pickupCoord}
                  dropoff={dropoffCoord}
                  mapPoints={mapPoints}
                  draggable
                  height={225}
                  onLocationChange={(target, data) => {
                    if (target === 'pickup') {
                      setPickupCoord({ latitude: data.latitude, longitude: data.longitude });
                      setPickupAddr(data.address);
                    } else {
                      setDropoffCoord({ latitude: data.latitude, longitude: data.longitude });
                      setDropoffAddr(data.address);
                    }
                  }}
                  onRouteCalculated={(km, mins) => {
                    setDistanceKm(km);
                    setDurationMin(mins);
                  }}
                />
              ) : (
                <InteractiveMap
                  pickup={{ latitude: activeOrder?.pickup_lat || pickupCoord.latitude, longitude: activeOrder?.pickup_lng || pickupCoord.longitude }}
                  dropoff={activeOrder?.dropoff_lat ? { latitude: activeOrder.dropoff_lat, longitude: activeOrder.dropoff_lng } : dropoffCoord}
                  driver={assignedDriver?.current_lat ? { latitude: assignedDriver.current_lat, longitude: assignedDriver.current_lng } : null}
                  draggable={false}
                  height={215}
                />
              )}
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 12 }}>
              {step === 'form' ? (
                <View style={{ gap: 10 }}>

                  {/* Service Switcher Pills */}
                  <View style={styles.pillRow}>
                    {[
                      { key: 'motor', label: 'Ojek Motor' },
                      { key: 'mobil', label: 'Ojek Mobil' },
                      { key: 'paket_makanan', label: 'Paket & Makan' },
                    ].map((item) => (
                      <TouchableOpacity
                        key={item.key}
                        style={[styles.pillBtn, selectedService === item.key && styles.pillBtnActive]}
                        onPress={() => setSelectedService(item.key)}
                      >
                        <Text style={[styles.pillText, selectedService === item.key && styles.pillTextActive]}>
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {selectedService === 'paket_makanan' && (
                    <View style={styles.subTypeBox}>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        {['Kirim Paket', 'Antar Makanan'].map((st) => (
                          <TouchableOpacity
                            key={st}
                            style={[styles.subTypeBtn, subType === st && styles.subTypeBtnActive]}
                            onPress={() => setSubType(st)}
                          >
                            <Text style={[styles.subTypeBtnText, subType === st && { color: COLORS.dark, fontWeight: '800' }]}>{st}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                      <TextInput
                        style={styles.noteInput}
                        value={itemNote}
                        onChangeText={setItemNote}
                        placeholder="Catatan paket/menu (cth: Dokumen / Nasi Goreng 2x)"
                      />
                    </View>
                  )}

                  {/* Pickup & Dropoff Inputs (Synced with draggable pins) */}
                  <View style={styles.routeBox}>
                    <View style={styles.routeRow}>
                      <View style={[styles.dot, { backgroundColor: COLORS.blue }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.routeLabel}>TITIK JEMPUT / RESTO (GESER PIN BIRU)</Text>
                        <TextInput style={styles.routeInput} value={pickupAddr} onChangeText={setPickupAddr} />
                      </View>
                    </View>
                    <View style={styles.dashedLine} />
                    <View style={styles.routeRow}>
                      <View style={[styles.dot, { backgroundColor: '#16A34A' }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.routeLabel}>TUJUAN ANTAR (KETUK / GESER PIN HIJAU)</Text>
                        <TextInput
                          style={styles.routeInput}
                          value={dropoffAddr}
                          onChangeText={setDropoffAddr}
                          placeholder="Ketik tujuan atau ketuk peta..."
                          placeholderTextColor={COLORS.mutedLight}
                        />
                      </View>
                    </View>
                    {filteredMapPoints.length > 0 && (
                      <View style={styles.poiRecWrap}>
                        <Text style={styles.poiRecTitle}>Rekomendasi Titik Poin Quick Jek:</Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                          {filteredMapPoints.map((pt) => (
                            <TouchableOpacity
                              key={pt.id}
                              style={styles.poiChip}
                              onPress={() => {
                                setDropoffCoord({
                                  latitude: Number(pt.latitude ?? pt.lat),
                                  longitude: Number(pt.longitude ?? pt.lng),
                                });
                                setDropoffAddr(pt.name);
                              }}
                            >
                              <Ionicons name="location" size={12} color={COLORS.blue} />
                              <Text style={styles.poiChipText}>{pt.name}</Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </View>
                    )}
                  </View>

                  {/* Tambahan / Patokan Lokasi */}
                  <View style={styles.tambahanBox}>
                    <Text style={styles.tambahanLabel}>Tambahan</Text>
                    <TextInput
                      style={styles.tambahanInput}
                      value={locationNote}
                      onChangeText={setLocationNote}
                      placeholder="Patokan lokasi / catatan tambahan (cth: Depan pagar biru)"
                      placeholderTextColor={COLORS.mutedLight}
                    />
                  </View>

                  {/* Pickup Security Barcode Toggle */}
                  <View style={styles.barcodeToggleRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.barcodeToggleTitle}>Barcode Keamanan Penjemputan</Text>
                      <Text style={styles.barcodeToggleSub}>Driver wajib scan/input barcode saat menjemput</Text>
                    </View>
                    <Switch
                      value={pickupBarcodeEnabled}
                      onValueChange={onTogglePickupBarcode}
                      trackColor={{ false: '#CBD5E1', true: COLORS.blue }}
                      thumbColor={COLORS.yellow}
                    />
                  </View>

                  {/* Promo Code Input (if any promos active) */}
                  <View style={styles.promoInputRow}>
                    <TextInput
                      style={styles.promoInput}
                      value={promoCodeInput}
                      onChangeText={setPromoCodeInput}
                      autoCapitalize="characters"
                      placeholder="Kode promo (opsional)"
                    />
                    <TouchableOpacity
                      style={styles.payChip}
                      onPress={() => setPaymentMethod(paymentMethod === 'QuickPay' ? 'Tunai' : 'QuickPay')}
                    >
                      <Text style={styles.payChipText}>{paymentMethod}</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Fare Estimation */}
                  <View style={styles.fareCard}>
                    <View>
                      <Text style={styles.fareDist}>
                        Jarak: <Text style={{ fontWeight: '800', color: COLORS.dark }}>{distanceKm} km</Text> (~{durationMin} mnt)
                      </Text>
                      <Text style={styles.farePay}>
                        {matchedPromo ? `Promo ${matchedPromo.code} (-Rp ${discount.toLocaleString('id-ID')})` : `Pembayaran: ${paymentMethod}`}
                      </Text>
                      {appFee > 0 && (
                        <Text style={styles.fareDist}>
                          Termasuk Biaya Aplikasi: Rp {appFee.toLocaleString('id-ID')}
                        </Text>
                      )}
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      {discount > 0 && <Text style={styles.fareOrig}>Rp {rawFare.toLocaleString('id-ID')}</Text>}
                      <Text style={styles.fareFinal}>Rp {finalFare.toLocaleString('id-ID')}</Text>
                    </View>
                  </View>

                  <TouchableOpacity style={styles.ctaOrder} onPress={handleSubmitOrder} disabled={submitting}>
                    {submitting ? (
                      <ActivityIndicator color={COLORS.dark} />
                    ) : (
                      <>
                        <Text style={styles.ctaOrderText}>Pesan Sekarang</Text>
                        <Ionicons name="arrow-forward" size={18} color={COLORS.dark} />
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={{ gap: 10 }}>
                  <View style={styles.statusBox}>
                    <Text style={styles.statusTitle}>
                      {activeOrder?.status === 'searching'
                        ? 'Mencari Mitra Driver Online Terdekat...'
                        : activeOrder?.status === 'accepted'
                        ? 'Driver Ditemukan! Menuju Titik Jemput'
                        : activeOrder?.status === 'arrived_pickup'
                        ? 'Driver Sudah Tiba di Titik Jemput'
                        : activeOrder?.status === 'in_progress'
                        ? 'Dalam Perjalanan Menuju Tujuan'
                        : 'Pesanan Selesai'}
                    </Text>
                    <Text style={styles.statusDesc}>
                      {activeOrder?.status === 'searching'
                        ? 'Sistem menawarkan secara bergantian ke driver terdekat (rotasi otomatis tiap 5 menit).'
                        : `Kode Order: #${activeOrder?.order_code} • Rp ${(activeOrder?.fare || 0).toLocaleString('id-ID')}`}
                    </Text>
                  </View>

                  {/* Security Pickup Barcode Display when enabled */}
                  {activeOrder?.pickup_barcode_required && activeOrder?.pickup_barcode && !activeOrder?.pickup_barcode_verified && (
                    <View style={styles.barcodeCard}>
                      <Text style={styles.barcodeHeader}>BARCODE KEAMANAN PENJEMPUTAN</Text>
                      <View style={styles.barcodeBars}>
                        {[3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 2, 4, 1, 2, 3, 1].map((w, i) => (
                          <View key={i} style={{ width: w * 2, height: 38, backgroundColor: COLORS.darkBlue, marginHorizontal: 1 }} />
                        ))}
                      </View>
                      <Text style={styles.barcodeCode}>{activeOrder.pickup_barcode}</Text>
                      <Text style={styles.barcodeHint}>Tunjukkan barcode ini kepada driver saat penjemputan</Text>
                    </View>
                  )}

                  {assignedDriver && (
                    <View style={styles.driverCard}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                          <View style={styles.driverAvatar}>
                            <Text style={styles.driverAvatarText}>{(assignedDriver.name || 'DR').slice(0, 2).toUpperCase()}</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.driverName}>{assignedDriver.name} ★ {assignedDriver.rating || '4.95'}</Text>
                            <Text style={styles.driverVehicle}>{assignedDriver.vehicle_type} • {assignedDriver.plate_number}</Text>
                          </View>
                        </View>
                        <TouchableOpacity
                          style={styles.chatDriverBtn}
                          onPress={() => {
                            setSheetVisible(false);
                            if (onOpenOrderChat) onOpenOrderChat(activeOrder);
                          }}
                        >
                          <Ionicons name="chatbubble-ellipses" size={16} color={COLORS.dark} />
                          <Text style={styles.chatDriverBtnText}>Chat</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}

                  {/* Cancel Order Button — ONLY available before driver accepts (status === 'searching') */}
                  {activeOrder?.status === 'searching' ? (
                    <TouchableOpacity style={styles.cancelBtnFull} onPress={handleCancelOrder}>
                      <Ionicons name="close-circle-outline" size={18} color={COLORS.red} />
                      <Text style={styles.cancelBtnText}>Batalkan Pesanan</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.lockedNote}>
                      <Text style={styles.lockedNoteText}>
                        Pesanan sudah diterima driver dan tidak dapat dibatalkan.
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
      {/* TOP UP MODAL WITH TRANSFER PROOF PHOTO -> ADMIN CONFIRMATION */}
      <Modal visible={topupVisible} transparent animationType="slide" statusBarTranslucent>
        <View style={styles.sheetBackdrop}>
          <View style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom, 24) + 16 }]}>
            <View style={styles.sheetTopRow}>
              <View style={styles.sheetBadge}>
                <Text style={styles.sheetBadgeText}>Top Up Saldo QuickPay</Text>
              </View>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setTopupVisible(false)}>
                <Ionicons name="close" size={18} color={COLORS.muted} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 16 }}>
              <View style={styles.topupInfoCard}>
                <Text style={styles.topupInfoTitle}>Instruksi Transfer Top Up</Text>
                <Text style={styles.topupInfoSub}>
                  Scan QR Code pembayaran di bawah ini, lalu upload foto bukti transfer. Saldo akan masuk setelah dikonfirmasi oleh Admin.
                </Text>
              </View>

              {/* Static QR Code Pembayaran dari Admin */}
              {topupQrImage ? (
                <View style={styles.qrBox}>
                  <Text style={styles.qrLabel}>{topupQrLabel}</Text>
                  <Image source={{ uri: topupQrImage }} style={styles.qrImage} resizeMode="contain" />
                  <Text style={styles.qrHint}>Scan QRIS di atas menggunakan M-Banking / E-Wallet Anda</Text>
                </View>
              ) : (
                <View style={styles.qrEmptyBox}>
                  <Ionicons name="qr-code-outline" size={28} color={COLORS.mutedLight} />
                  <Text style={styles.qrHint}>QR Code pembayaran belum diatur oleh Admin.</Text>
                </View>
              )}

              <View style={{ gap: 6 }}>
                <Text style={styles.tambahanLabel}>Nominal Top Up (Rp)</Text>
                <TextInput
                  style={styles.tambahanInput}
                  keyboardType="numeric"
                  value={topupAmount}
                  onChangeText={setTopupAmount}
                  placeholder="Minimal 5000"
                />
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  {['20000', '50000', '100000', '200000'].map((amt) => (
                    <TouchableOpacity
                      key={amt}
                      style={[styles.amtChip, topupAmount === amt && styles.amtChipActive]}
                      onPress={() => setTopupAmount(amt)}
                    >
                      <Text style={[styles.amtChipText, topupAmount === amt && { color: '#FFF' }]}>
                        Rp {Number(amt).toLocaleString('id-ID')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={{ gap: 6 }}>
                <Text style={styles.tambahanLabel}>Catatan / Nama Pengirim (Opsional)</Text>
                <TextInput
                  style={styles.tambahanInput}
                  value={topupNote}
                  onChangeText={setTopupNote}
                  placeholder="Cth: Transfer BCA a.n. Ahmad"
                />
              </View>

              <View style={{ gap: 6 }}>
                <Text style={styles.tambahanLabel}>Foto Bukti Transfer</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity style={styles.uploadBtn} onPress={() => pickTransferProof(false)}>
                    <Ionicons name="images-outline" size={16} color={COLORS.blue} />
                    <Text style={styles.uploadBtnText}>Pilih Galeri</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.uploadBtn} onPress={() => pickTransferProof(true)}>
                    <Ionicons name="camera-outline" size={16} color={COLORS.blue} />
                    <Text style={styles.uploadBtnText}>Ambil Foto</Text>
                  </TouchableOpacity>
                </View>
                {topupProofUri && (
                  <Image source={{ uri: topupProofUri }} style={styles.proofPreview} resizeMode="cover" />
                )}
              </View>

              <TouchableOpacity style={styles.ctaOrder} onPress={handleSubmitTopUp} disabled={topupSubmitting}>
                {topupSubmitting ? (
                  <ActivityIndicator color={COLORS.dark} />
                ) : (
                  <Text style={styles.ctaOrderText}>Kirim Bukti Top Up ke Admin</Text>
                )}
              </TouchableOpacity>

              {topupHistory.length > 0 && (
                <View style={{ gap: 6, marginTop: 4 }}>
                  <Text style={styles.tambahanLabel}>Riwayat Pengajuan Top Up</Text>
                  {topupHistory.map((req) => (
                    <View key={req.id} style={styles.topupHistRow}>
                      <View>
                        <Text style={styles.topupHistAmt}>Rp {(req.amount || 0).toLocaleString('id-ID')}</Text>
                        <Text style={styles.topupHistDate}>{(req.created_at || '').slice(0, 16).replace('T', ' ')}</Text>
                      </View>
                      <View
                        style={[
                          styles.topupStatusBadge,
                          req.status === 'approved'
                            ? { backgroundColor: '#DCFCE7' }
                            : req.status === 'rejected'
                            ? { backgroundColor: '#FEE2E2' }
                            : { backgroundColor: '#FEF3C7' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.topupStatusText,
                            req.status === 'approved'
                              ? { color: '#15803D' }
                              : req.status === 'rejected'
                              ? { color: '#DC2626' }
                              : { color: '#B45309' },
                          ]}
                        >
                          {req.status === 'approved' ? 'Disetujui' : req.status === 'rejected' ? 'Ditolak' : 'Menunggu Admin'}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
      {/* WALLET TRANSACTION HISTORY MODAL (RIWAYAT SALDO MASUK & KELUAR) */}
      <Modal visible={walletHistVisible} transparent animationType="slide" statusBarTranslucent>
        <View style={styles.sheetBackdrop}>
          <View style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom, 24) + 12 }]}>
            <View style={styles.sheetTopRow}>
              <View style={styles.sheetBadge}>
                <Text style={styles.sheetBadgeText}>Riwayat Saldo QuickPay</Text>
              </View>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setWalletHistVisible(false)}>
                <Ionicons name="close" size={18} color={COLORS.muted} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 16 }}>
              {walletTx.length === 0 ? (
                <Text style={{ fontSize: 12, color: COLORS.muted, textAlign: 'center', paddingVertical: 24 }}>
                  Belum ada riwayat saldo masuk atau keluar.
                </Text>
              ) : (
                walletTx.map((tx) => (
                  <View key={tx.id} style={styles.topupHistRow}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={styles.topupHistAmt}>{tx.description}</Text>
                      <Text style={styles.topupHistDate}>{(tx.created_at || '').slice(0, 16).replace('T', ' ')}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: tx.type === 'credit' ? '#16A34A' : COLORS.red }}>
                        {tx.type === 'credit' ? '+' : '-'}Rp {(tx.amount || 0).toLocaleString('id-ID')}
                      </Text>
                      <Text style={styles.topupHistDate}>Saldo: Rp {(tx.balance_after || 0).toLocaleString('id-ID')}</Text>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* POST-TRIP DRIVER RATING MODAL (1 - 5 STARS) */}
      <Modal visible={Boolean(rateOrderTarget)} transparent animationType="fade" statusBarTranslucent>
        <View style={[styles.sheetBackdrop, { justifyContent: 'center', padding: 20 }]}>
          <View style={{ backgroundColor: '#FFF', borderRadius: 24, padding: 20, gap: 10 }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: COLORS.dark, textAlign: 'center' }}>
              Beri Penilaian untuk Driver
            </Text>
            <Text style={{ fontSize: 12, color: COLORS.muted, textAlign: 'center' }}>
              Bagaimana perjalanan Anda bersama {rateOrderTarget?.driver_name || 'Mitra Driver'}?
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginVertical: 4 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <TouchableOpacity key={n} onPress={() => setRateStars(n)} style={{ padding: 4 }}>
                  <Ionicons name={n <= rateStars ? 'star' : 'star-outline'} size={34} color={n <= rateStars ? COLORS.yellow : '#CBD5E1'} />
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.tambahanInput}
              value={rateReview}
              onChangeText={setRateReview}
              placeholder="Tulis ulasan singkat (opsional)"
            />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <TouchableOpacity style={{ flex: 1, backgroundColor: '#F1F5F9', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }} onPress={() => setRateOrderTarget(null)}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.muted }}>Nanti</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ flex: 2, backgroundColor: COLORS.blue, borderRadius: 12, paddingVertical: 12, alignItems: 'center' }} onPress={handleSubmitDriverRating} disabled={rateBusy}>
                {rateBusy ? <ActivityIndicator color="#FFF" /> : <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFF' }}>Kirim Bintang ({rateStars} ★)</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 52, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  headerTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  headerLogo: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#FFF' },
  greeting: { fontSize: 11, color: '#DBEAFE', fontWeight: '600' },
  userName: { fontSize: 17, color: '#FFF', fontWeight: '800' },
  activePill: { backgroundColor: COLORS.yellow, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  activePillText: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  searchBar: { backgroundColor: '#FFF', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchPlaceholder: { color: COLORS.muted, fontSize: 13, fontWeight: '500' },
  walletWrap: { paddingHorizontal: 16, marginTop: -34 },
  walletCard: {
    backgroundColor: '#FFF', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#DBEAFE',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', elevation: 4,
  },
  walletIconBox: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.blue, alignItems: 'center', justifyContent: 'center' },
  walletLabel: { fontSize: 10, fontWeight: '800', color: COLORS.blue },
  walletBalance: { fontSize: 15, fontWeight: '800', color: COLORS.dark },
  walletPoin: { fontSize: 10, fontWeight: '700', color: '#D97706' },
  walletAction: { alignItems: 'center', gap: 4 },
  walletActionIcon: { width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  walletActionText: { fontSize: 10, fontWeight: '700', color: COLORS.dark },
  section: { paddingHorizontal: 16, marginTop: 18 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: COLORS.dark },
  badge24: { backgroundColor: COLORS.lightBlue, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badge24Text: { fontSize: 10, fontWeight: '800', color: COLORS.blue },
  serviceGrid: { flexDirection: 'row', gap: 10 },
  serviceCard: { flex: 1, backgroundColor: '#FFF', borderRadius: 18, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: '#F1F5F9', position: 'relative' },
  serviceIconBlue: { width: 52, height: 52, borderRadius: 16, backgroundColor: COLORS.lightBlue, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  serviceIconAmber: { width: 52, height: 52, borderRadius: 16, backgroundColor: COLORS.amberBg, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  badge2in1: { position: 'absolute', top: 6, right: 6, backgroundColor: COLORS.yellow, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 },
  badge2in1Text: { fontSize: 8, fontWeight: '800', color: COLORS.dark },
  serviceName: { fontSize: 11, fontWeight: '800', color: COLORS.dark, textAlign: 'center' },
  serviceSub: { fontSize: 10, color: COLORS.mutedLight, marginTop: 2 },
  promoBanner: { borderRadius: 18, padding: 16 },
  promoTag: { alignSelf: 'flex-start', backgroundColor: COLORS.yellow, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, marginBottom: 6 },
  promoTagText: { fontSize: 10, fontWeight: '800', color: COLORS.dark },
  promoTitle: { color: '#FFF', fontSize: 14, fontWeight: '800', lineHeight: 20 },
  promoSub: { color: '#DBEAFE', fontSize: 11, marginTop: 4 },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(8,27,58,0.58)', justifyContent: 'flex-end' },
  sheetCard: { backgroundColor: '#FFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 18, maxHeight: '92%' },
  sheetTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sheetBadge: { backgroundColor: COLORS.lightBlue, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14 },
  sheetBadgeText: { fontSize: 11, fontWeight: '800', color: COLORS.blue },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  pillRow: { flexDirection: 'row', backgroundColor: '#F1F5F9', padding: 4, borderRadius: 12, gap: 4 },
  pillBtn: { flex: 1, paddingVertical: 7, borderRadius: 10, alignItems: 'center' },
  pillBtnActive: { backgroundColor: COLORS.blue },
  pillText: { fontSize: 11, fontWeight: '700', color: COLORS.muted },
  pillTextActive: { color: '#FFF', fontWeight: '800' },
  subTypeBox: { backgroundColor: COLORS.amberBg, borderWidth: 1, borderColor: COLORS.yellow, borderRadius: 14, padding: 8, gap: 6 },
  subTypeBtn: { flex: 1, backgroundColor: '#FFF', borderRadius: 10, paddingVertical: 7, alignItems: 'center', borderWidth: 1, borderColor: '#FDE68A' },
  subTypeBtnActive: { backgroundColor: COLORS.yellow, borderColor: COLORS.yellow },
  subTypeBtnText: { fontSize: 11, fontWeight: '700', color: COLORS.muted },
  noteInput: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#FCD34D', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, fontSize: 12 },
  routeBox: { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 10, borderWidth: 1, borderColor: COLORS.border },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 11, height: 11, borderRadius: 6 },
  routeLabel: { fontSize: 9, fontWeight: '800', color: COLORS.mutedLight },
  routeInput: { fontSize: 12, fontWeight: '700', color: COLORS.dark, paddingVertical: 2 },
  dashedLine: { height: 1, backgroundColor: COLORS.border, marginVertical: 6 },
  barcodeToggleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.lightBlue, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14,
  },
  barcodeToggleTitle: { fontSize: 11, fontWeight: '800', color: COLORS.darkBlue },
  barcodeToggleSub: { fontSize: 10, color: COLORS.muted },
  promoInputRow: { flexDirection: 'row', gap: 8 },
  promoInput: { flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, height: 38, fontSize: 12, fontWeight: '700' },
  payChip: { backgroundColor: COLORS.darkBlue, borderRadius: 12, paddingHorizontal: 14, justifyContent: 'center' },
  payChipText: { color: COLORS.yellow, fontSize: 11, fontWeight: '800' },
  fareCard: { backgroundColor: COLORS.lightBlue, borderWidth: 1, borderColor: '#BFDBFE', borderRadius: 14, padding: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fareDist: { fontSize: 11, color: '#475569' },
  farePay: { fontSize: 11, fontWeight: '800', color: COLORS.blue, marginTop: 2 },
  fareOrig: { fontSize: 10, textDecorationLine: 'line-through', color: COLORS.mutedLight },
  fareFinal: { fontSize: 17, fontWeight: '800', color: COLORS.dark },
  ctaOrder: { backgroundColor: COLORS.yellow, borderRadius: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  ctaOrderText: { fontSize: 14, fontWeight: '800', color: COLORS.dark },
  statusBox: { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: COLORS.border },
  statusTitle: { fontSize: 13, fontWeight: '800', color: COLORS.blue },
  statusDesc: { fontSize: 11, color: COLORS.muted, marginTop: 4 },
  barcodeCard: { backgroundColor: '#FFF', borderWidth: 2, borderColor: COLORS.blue, borderRadius: 16, padding: 12, alignItems: 'center' },
  barcodeHeader: { fontSize: 10, fontWeight: '800', color: COLORS.blue, marginBottom: 8 },
  barcodeBars: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  barcodeCode: { fontSize: 16, fontWeight: '800', letterSpacing: 2, color: COLORS.darkBlue },
  barcodeHint: { fontSize: 10, color: COLORS.muted, marginTop: 2 },
  driverCard: { backgroundColor: '#FFF', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: COLORS.border },
  driverAvatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: COLORS.darkBlue, alignItems: 'center', justifyContent: 'center' },
  driverAvatarText: { color: COLORS.yellow, fontWeight: '800', fontSize: 14 },
  driverName: { fontSize: 12, fontWeight: '800', color: COLORS.dark },
  driverVehicle: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  cancelBtnFull: { backgroundColor: COLORS.redBg, borderRadius: 14, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  cancelBtnText: { color: COLORS.red, fontSize: 13, fontWeight: '800' },
  lockedNote: { backgroundColor: '#F1F5F9', borderRadius: 12, padding: 10, alignItems: 'center' },
  lockedNoteText: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  tambahanBox: { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 10, borderWidth: 1, borderColor: COLORS.border, gap: 4 },
  tambahanLabel: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  tambahanInput: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, backgroundColor: '#FFF', paddingHorizontal: 12, height: 40, fontSize: 12, color: COLORS.dark },
  chatDriverBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: COLORS.yellow, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  chatDriverBtnText: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  topupInfoCard: { backgroundColor: COLORS.lightBlue, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#BFDBFE' },
  topupInfoTitle: { fontSize: 12, fontWeight: '800', color: COLORS.darkBlue },
  topupInfoSub: { fontSize: 11, color: COLORS.muted, marginTop: 3, lineHeight: 16 },
  amtChip: { backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  amtChipActive: { backgroundColor: COLORS.blue },
  amtChipText: { fontSize: 11, fontWeight: '700', color: COLORS.dark },
  uploadBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: COLORS.lightBlue, borderWidth: 1, borderColor: '#BFDBFE', borderRadius: 12, paddingVertical: 10 },
  uploadBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.blue },
  proofPreview: { width: '100%', height: 150, borderRadius: 14, marginTop: 6, borderWidth: 1, borderColor: COLORS.border },
  topupHistRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F8FAFC', padding: 10, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border },
  topupHistAmt: { fontSize: 12, fontWeight: '800', color: COLORS.dark },
  topupHistDate: { fontSize: 10, color: COLORS.mutedLight, marginTop: 2 },
  topupStatusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  topupStatusText: { fontSize: 10, fontWeight: '800' },
  qrBox: { backgroundColor: '#FFF', borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: COLORS.blue, alignItems: 'center', gap: 8 },
  qrLabel: { fontSize: 12, fontWeight: '800', color: COLORS.darkBlue },
  qrImage: { width: 210, height: 210, borderRadius: 12, backgroundColor: '#F8FAFC' },
  qrHint: { fontSize: 10, color: COLORS.muted, textAlign: 'center' },
  qrEmptyBox: { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', gap: 6 },
  poiRecWrap: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
  poiRecTitle: { fontSize: 10, fontWeight: '800', color: COLORS.blue },
  poiChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.lightBlue, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 10, borderWidth: 1, borderColor: '#BFDBFE' },
  poiChipText: { fontSize: 11, fontWeight: '700', color: COLORS.darkBlue },
});

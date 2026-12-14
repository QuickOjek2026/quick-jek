import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../config';
import { DriverApi } from '../services/api';
import DriverMap from '../components/DriverMap';

export default function DriverHomeScreen({
  user,
  token,
  isOnline,
  driverStatus,
  offeredOrder,
  activeOrder,
  pendingAutoLogout,
  trips,
  onToggleOnline,
  onAcceptOrder,
  onRejectOrder,
  onVerifyBarcode,
  onAdvanceStatus,
  onCancelNoShow,
  onRefresh,
  showToast,
}) {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [countdownSec, setCountdownSec] = useState(300);
  const [scannerVisible, setScannerVisible] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  const [camPermission, requestCamPermission] = useCameraPermissions();

  // Live Chat Modal ('order' | 'support' | null)
  const [chatMode, setChatMode] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatText, setChatText] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const chatScrollRef = useRef(null);

  const fetchChat = async (showSpinner = false) => {
    if (!token || !chatMode) return;
    if (showSpinner) setChatLoading(true);
    try {
      if (chatMode === 'order' && activeOrder?.id) {
        const res = await DriverApi.getOrderChat(activeOrder.id, token);
        setChatMessages(res.messages || []);
      } else if (chatMode === 'support') {
        const res = await DriverApi.getSupportChat(token);
        setChatMessages(res.messages || []);
      }
    } catch (_) {
    } finally {
      if (showSpinner) setChatLoading(false);
    }
  };

  useEffect(() => {
    if (!chatMode) return;
    fetchChat(true);
    const id = setInterval(() => fetchChat(false), 3000);
    return () => clearInterval(id);
  }, [chatMode, activeOrder?.id, token]);

  const handleSendChat = async () => {
    const trimmed = chatText.trim();
    if (!trimmed || chatSending) return;
    setChatSending(true);
    try {
      if (chatMode === 'order' && activeOrder?.id) {
        await DriverApi.sendOrderChat(activeOrder.id, trimmed, token);
      } else if (chatMode === 'support') {
        await DriverApi.sendSupportChat(trimmed, token);
      }
      setChatText('');
      await fetchChat(false);
      setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (err) {
      if (showToast) showToast(err.message || 'Gagal mengirim pesan.', 'warning');
    } finally {
      setChatSending(false);
    }
  };

  // Live 5-minute countdown for sequential offered order
  useEffect(() => {
    if (!offeredOrder?.offer_expires_at) return;
    const tick = () => {
      const remain = Math.max(0, Math.floor((new Date(offeredOrder.offer_expires_at).getTime() - Date.now()) / 1000));
      setCountdownSec(remain);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [offeredOrder?.id, offeredOrder?.offer_expires_at]);

  const mins = Math.floor(countdownSec / 60);
  const secs = String(countdownSec % 60).padStart(2, '0');
  const incentivePct = Math.min(100, Math.round((trips / 12) * 100));

  const handleOpenScanner = async () => {
    if (!camPermission?.granted) {
      await requestCamPermission();
    }
    setManualBarcode('');
    setScannerVisible(true);
  };

  const handleBarcodeSubmit = async (code) => {
    if (!activeOrder || !code) return;
    const ok = await onVerifyBarcode(activeOrder.id, code);
    if (ok) {
      setScannerVisible(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView
        style={styles.root}
        contentContainerStyle={[styles.content, { paddingBottom: 105 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            colors={[COLORS.blue]}
            onRefresh={async () => {
              setRefreshing(true);
              try { if (onRefresh) await onRefresh(); } finally { setRefreshing(false); }
            }}
          />
        }
      >
        {pendingAutoLogout && (
          <View style={styles.logoutWarnBanner}>
            <Ionicons name="time-outline" size={16} color={COLORS.dark} />
            <Text style={styles.logoutWarnText}>
              Sesi 3 jam habis — Anda akan otomatis logout setelah pesanan aktif selesai.
            </Text>
          </View>
        )}

        {driverStatus !== 'approved' ? (
          <View style={styles.offlineBox}>
            <View style={styles.offlineIcon}>
              <Ionicons name="hourglass-outline" size={38} color={COLORS.blue} />
            </View>
            <Text style={styles.offlineTitle}>Menunggu Verifikasi Admin</Text>
            <Text style={styles.offlineDesc}>
              Pendaftaran mitra Anda sedang ditinjau oleh Admin Operasional. Setelah disetujui, Anda dapat mengaktifkan status ONLINE.
            </Text>
          </View>
        ) : activeOrder ? (
          /* ACTIVE ORDER NAVIGATION & BARCODE VERIFICATION */
          <View style={{ gap: 12 }}>
            <View style={styles.activeBanner}>
              <View>
                <Text style={styles.activeOverline}>PESANAN AKTIF #{activeOrder.order_code}</Text>
                <Text style={styles.activeStepTitle}>
                  {activeOrder.status === 'accepted'
                    ? '1. Menuju Titik Jemput'
                    : activeOrder.status === 'arrived_pickup'
                    ? '2. Di Titik Jemput'
                    : '3. Mengantar ke Tujuan'}
                </Text>
              </View>
              <View style={styles.navIconBox}>
                <Ionicons name="navigate" size={20} color={COLORS.dark} />
              </View>
            </View>

            <DriverMap
              origin={{ latitude: activeOrder.pickup_lat, longitude: activeOrder.pickup_lng }}
              destination={{ latitude: activeOrder.dropoff_lat, longitude: activeOrder.dropoff_lng }}
              height={190}
            />

            <View style={styles.custCard}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.routeCap}>PELANGGAN</Text>
                  <Text style={styles.custName}>
                    {activeOrder.customer_name} ★ {Number(activeOrder.customer_profile?.rating ?? 5).toFixed(1)}
                  </Text>
                  {!!activeOrder.customer_profile?.phone && (
                    <Text style={styles.custMeta}>HP: {activeOrder.customer_profile.phone}</Text>
                  )}
                </View>
                <TouchableOpacity style={styles.chatBtn} onPress={() => setChatMode('order')}>
                  <Ionicons name="chatbubble-ellipses" size={15} color={COLORS.dark} />
                  <Text style={styles.chatBtnText}>Chat Penumpang</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.custMeta}>Jemput: {activeOrder.pickup_address}</Text>
              <Text style={styles.custMeta}>Tujuan: {activeOrder.dropoff_address}</Text>
              {!!activeOrder.location_note && (
                <View style={styles.noteBox}>
                  <Text style={styles.noteText}>Tambahan / Patokan: {activeOrder.location_note}</Text>
                </View>
              )}
              <Text style={styles.custMeta}>
                Tarif: <Text style={{ fontWeight: '800', color: COLORS.blue }}>Rp {(activeOrder.fare || 0).toLocaleString('id-ID')}</Text> ({activeOrder.payment_method})
              </Text>
              {activeOrder.pickup_barcode_required && (
                <View style={styles.bioTag}>
                  <Ionicons name="barcode-outline" size={14} color={COLORS.blue} />
                  <Text style={styles.bioTagText}>
                    {activeOrder.pickup_barcode_verified
                      ? 'Barcode Penumpang Terverifikasi ✓'
                      : 'Wajib Scan/Verifikasi Barcode Penumpang'}
                  </Text>
                </View>
              )}
            </View>

            {activeOrder.status === 'accepted' && (
              <TouchableOpacity
                style={styles.advanceBtn}
                onPress={() => onAdvanceStatus(activeOrder.id, 'arrived_pickup')}
              >
                <Text style={styles.advanceBtnText}>Sudah Sampai di Titik Jemput</Text>
              </TouchableOpacity>
            )}

            {activeOrder.status === 'arrived_pickup' && (
              <View style={{ gap: 8 }}>
                {activeOrder.pickup_barcode_required && !activeOrder.pickup_barcode_verified ? (
                  <TouchableOpacity style={styles.scanBtn} onPress={handleOpenScanner}>
                    <Ionicons name="qr-code-outline" size={18} color={COLORS.dark} />
                    <Text style={styles.scanBtnText}>Scan / Verifikasi Barcode Penumpang</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.advanceBtn}
                    onPress={() => onAdvanceStatus(activeOrder.id, 'in_progress')}
                  >
                    <Text style={styles.advanceBtnText}>Mulai Pengantaran</Text>
                  </TouchableOpacity>
                )}
                {/* #4: Driver can cancel at pickup point if customer is not there */}
                <TouchableOpacity
                  style={{ backgroundColor: COLORS.redBg, borderRadius: 14, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: '#FECACA' }}
                  onPress={() => onCancelNoShow && onCancelNoShow(activeOrder.id)}
                >
                  <Text style={{ color: COLORS.red, fontSize: 12, fontWeight: '800' }}>
                    Batalkan Order (Customer Tidak Ada di Titik Jemput)
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {activeOrder.status === 'in_progress' && (
              <TouchableOpacity
                style={[styles.advanceBtn, { backgroundColor: COLORS.yellow }]}
                onPress={() => onAdvanceStatus(activeOrder.id, 'completed')}
              >
                <Text style={[styles.advanceBtnText, { color: COLORS.dark }]}>Selesaikan Pengantaran</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : !isOnline ? (
          /* OFFLINE STATE */
          <View style={styles.offlineBox}>
            <View style={styles.offlineIcon}>
              <Ionicons name="power" size={38} color={COLORS.muted} />
            </View>
            <Text style={styles.offlineTitle}>Status Anda Sedang OFFLINE</Text>
            <Text style={styles.offlineDesc}>
              Aktifkan tombol ONLINE di kanan atas untuk mulai menerima orderan terdekat secara otomatis.
            </Text>
            <TouchableOpacity style={styles.goOnlineBtn} onPress={onToggleOnline}>
              <Text style={styles.goOnlineBtnText}>Mulai Terima Orderan</Text>
            </TouchableOpacity>
          </View>
        ) : offeredOrder ? (
          /* SEQUENTIAL OFFERED ORDER WITH 5-MINUTE COUNTDOWN */
          <View style={{ gap: 10 }}>
            <View style={styles.incomingHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={styles.pulseDot} />
                <Text style={styles.incomingLabel}>Orderan Baru Masuk!</Text>
              </View>
              <View style={styles.timerBadge}>
                <Ionicons name="timer-outline" size={13} color={COLORS.dark} />
                <Text style={styles.timerText}>Batas {mins}:{secs}</Text>
              </View>
            </View>

            <View style={styles.orderCard}>
              <View style={styles.orderTopRow}>
                <View style={styles.serviceBadge}>
                  <Text style={styles.serviceBadgeText}>
                    {offeredOrder.service_type === 'motor' ? 'Ojek Motor' : offeredOrder.service_type === 'mobil' ? 'Ojek Mobil' : `Paket & Makanan`}
                  </Text>
                </View>
                <Text style={styles.distText}>{offeredOrder.distance_km} km • {offeredOrder.payment_method}</Text>
              </View>

              <View style={styles.fareHighlight}>
                <View>
                  <Text style={styles.fareCaption}>ONGKOS PESANAN</Text>
                  <Text style={styles.fareValue}>Rp {(offeredOrder.fare || 0).toLocaleString('id-ID')}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.custSmall}>
                    {offeredOrder.customer_name} ★ {Number(offeredOrder.customer_profile?.rating ?? 5).toFixed(1)}
                  </Text>
                  {!!offeredOrder.customer_profile?.phone && (
                    <Text style={{ fontSize: 10, color: COLORS.muted }}>{offeredOrder.customer_profile.phone}</Text>
                  )}
                </View>
              </View>

              <View style={{ gap: 8, marginBottom: 14 }}>
                <Text style={styles.routeCap}>JEMPUT: <Text style={styles.routeVal}>{offeredOrder.pickup_address}</Text></Text>
                <Text style={styles.routeCap}>ANTAR: <Text style={styles.routeVal}>{offeredOrder.dropoff_address}</Text></Text>
                {!!offeredOrder.item_note && (
                  <View style={styles.noteBox}>
                    <Text style={styles.noteText}>Catatan: {offeredOrder.item_note}</Text>
                  </View>
                )}
                {!!offeredOrder.location_note && (
                  <View style={styles.noteBox}>
                    <Text style={styles.noteText}>Tambahan / Patokan: {offeredOrder.location_note}</Text>
                  </View>
                )}
              </View>

              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity style={styles.rejectBtn} onPress={() => onRejectOrder(offeredOrder.id)}>
                  <Text style={styles.rejectBtnText}>Tolak</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.acceptBtn} onPress={() => onAcceptOrder(offeredOrder.id)}>
                  <Ionicons name="checkmark-circle" size={18} color={COLORS.dark} />
                  <Text style={styles.acceptBtnText}>Terima Order</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : (
          /* ONLINE - STANDBY WAITING FOR REAL ORDERS */
          <View style={styles.offlineBox}>
            <View style={[styles.offlineIcon, { backgroundColor: COLORS.lightBlue }]}>
              <Ionicons name="radio-outline" size={38} color={COLORS.blue} />
            </View>
            <Text style={styles.offlineTitle}>Menunggu Pesanan Terdekat...</Text>
            <Text style={styles.offlineDesc}>
              GPS aktif. Sistem akan mengirimkan pesanan terdekat ke aplikasi Anda secara otomatis (batas respon 5 menit sebelum dialihkan ke mitra lain).
            </Text>
          </View>
        )}

        {/* Daily Incentive Progress */}
        <View style={styles.incentiveCard}>
          <View style={styles.incTop}>
            <Text style={styles.incTitle}>Target Trip Harian</Text>
            <Text style={styles.incCount}>{trips} / 12 Trip</Text>
          </View>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${incentivePct}%` }]} />
          </View>
        </View>

        {/* Pusat Bantuan Admin Chat */}
        <TouchableOpacity style={styles.supportCard} onPress={() => setChatMode('support')}>
          <View style={styles.supportIcon}>
            <Ionicons name="headset" size={18} color={COLORS.dark} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.incTitle}>Pusat Bantuan Quick Jek</Text>
            <Text style={styles.custMeta}>Chat langsung dengan Admin Operasional</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.mutedLight} />
        </TouchableOpacity>
      </ScrollView>

      {/* LIVE CHAT MODAL (ORDER PENUMPANG / PUSAT BANTUAN ADMIN) */}
      <Modal visible={Boolean(chatMode)} transparent animationType="slide" statusBarTranslucent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.chatModalCard, { paddingBottom: Math.max(insets.bottom, 16) + 10 }]}>
            <View style={styles.chatHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.chatTitle}>
                  {chatMode === 'order'
                    ? `Chat Penumpang: ${activeOrder?.customer_name || ''}`
                    : 'Pusat Bantuan Quick Jek (Admin)'}
                </Text>
                <Text style={styles.chatSub}>
                  {chatMode === 'order' ? `Order #${activeOrder?.order_code || ''}` : 'Terhubung langsung ke Admin'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => { setChatMode(null); setChatMessages([]); }}>
                <Ionicons name="close" size={22} color="#FFF" />
              </TouchableOpacity>
            </View>

            <ScrollView
              ref={chatScrollRef}
              style={{ maxHeight: 340, minHeight: 220 }}
              contentContainerStyle={{ padding: 14, gap: 8 }}
              onContentSizeChange={() => chatScrollRef.current?.scrollToEnd({ animated: true })}
            >
              {chatLoading ? (
                <ActivityIndicator color={COLORS.blue} style={{ marginTop: 30 }} />
              ) : chatMessages.length === 0 ? (
                <Text style={[styles.custMeta, { textAlign: 'center', marginTop: 30 }]}>
                  Belum ada pesan. Mulai percakapan sekarang.
                </Text>
              ) : (
                chatMessages.map((m) => {
                  const isMe = m.sender_id === user?.id;
                  return (
                    <View key={m.id} style={{ flexDirection: 'row', justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                      <View style={[styles.chatBubble, isMe ? styles.chatBubbleMe : styles.chatBubbleOther]}>
                        <Text style={[styles.chatSender, isMe ? { color: '#BFDBFE' } : { color: COLORS.blue }]}>
                          {isMe ? 'Anda' : m.sender_name}
                        </Text>
                        <Text style={[styles.chatMsgText, isMe && { color: '#FFF' }]}>{m.message}</Text>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>

            <View style={styles.chatInputRow}>
              <TextInput
                style={styles.chatInput}
                value={chatText}
                onChangeText={setChatText}
                placeholder="Ketik pesan..."
              />
              <TouchableOpacity style={styles.chatSendBtn} onPress={handleSendChat} disabled={chatSending}>
                {chatSending ? <ActivityIndicator size="small" color={COLORS.dark} /> : <Ionicons name="send" size={18} color={COLORS.dark} />}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* CAMERA BARCODE SCANNER MODAL */}
      <Modal visible={scannerVisible} transparent animationType="slide" statusBarTranslucent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.scannerCard, { paddingBottom: Math.max(insets.bottom, 24) + 12 }]}>
            <View style={styles.orderTopRow}>
              <Text style={styles.offlineTitle}>Verifikasi Barcode Penumpang</Text>
              <TouchableOpacity onPress={() => setScannerVisible(false)}>
                <Ionicons name="close" size={22} color={COLORS.muted} />
              </TouchableOpacity>
            </View>

            {camPermission?.granted ? (
              <View style={styles.cameraBox}>
                <CameraView
                  style={{ flex: 1 }}
                  facing="back"
                  onBarcodeScanned={({ data }) => {
                    if (data) handleBarcodeSubmit(data);
                  }}
                />
              </View>
            ) : (
              <TouchableOpacity style={styles.goOnlineBtn} onPress={requestCamPermission}>
                <Text style={styles.goOnlineBtnText}>Izinkan Kamera untuk Scan</Text>
              </TouchableOpacity>
            )}

            <Text style={[styles.custMeta, { marginTop: 10 }]}>Atau masukkan kode barcode yang tampil di HP penumpang:</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
              <TextInput
                style={styles.barcodeInput}
                value={manualBarcode}
                onChangeText={setManualBarcode}
                autoCapitalize="characters"
                placeholder="Contoh: QJK-123456"
              />
              <TouchableOpacity style={styles.verifyBtn} onPress={() => handleBarcodeSubmit(manualBarcode)}>
                <Text style={styles.verifyBtnText}>Verifikasi</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 14 },
  logoutWarnBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: COLORS.yellow, padding: 12, borderRadius: 14,
  },
  logoutWarnText: { fontSize: 11, fontWeight: '800', color: COLORS.dark, flex: 1 },
  offlineBox: { alignItems: 'center', paddingVertical: 28, paddingHorizontal: 16 },
  offlineIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  offlineTitle: { fontSize: 16, fontWeight: '800', color: COLORS.dark },
  offlineDesc: { fontSize: 12, color: COLORS.muted, textAlign: 'center', marginTop: 6, lineHeight: 18 },
  goOnlineBtn: { marginTop: 16, backgroundColor: COLORS.blue, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 14 },
  goOnlineBtnText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
  incomingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pulseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.blue },
  incomingLabel: { fontSize: 12, fontWeight: '800', color: COLORS.blue },
  timerBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.yellow, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  timerText: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  orderCard: { backgroundColor: '#FFF', borderRadius: 20, padding: 16, borderWidth: 2, borderColor: COLORS.blue },
  orderTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  serviceBadge: { backgroundColor: COLORS.lightBlue, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  serviceBadgeText: { fontSize: 11, fontWeight: '800', color: COLORS.blue },
  distText: { fontSize: 11, fontWeight: '800', color: COLORS.muted },
  fareHighlight: { backgroundColor: COLORS.lightBlue, borderRadius: 14, padding: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  fareCaption: { fontSize: 9, fontWeight: '800', color: COLORS.muted },
  fareValue: { fontSize: 20, fontWeight: '800', color: COLORS.dark },
  custSmall: { fontSize: 11, fontWeight: '800', color: COLORS.darkBlue },
  routeCap: { fontSize: 11, fontWeight: '800', color: COLORS.muted },
  routeVal: { fontSize: 12, fontWeight: '700', color: COLORS.dark },
  noteBox: { backgroundColor: COLORS.amberBg, borderWidth: 1, borderColor: '#FCD34D', borderRadius: 12, padding: 10 },
  noteText: { fontSize: 11, color: '#78350F' },
  rejectBtn: { flex: 1, backgroundColor: '#F1F5F9', borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  rejectBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.muted },
  acceptBtn: { flex: 2, backgroundColor: COLORS.yellow, borderRadius: 12, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  acceptBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.dark },
  activeBanner: { backgroundColor: COLORS.blue, borderRadius: 18, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  activeOverline: { fontSize: 9, fontWeight: '800', color: '#BFDBFE' },
  activeStepTitle: { fontSize: 14, fontWeight: '800', color: '#FFF', marginTop: 2 },
  navIconBox: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.yellow, alignItems: 'center', justifyContent: 'center' },
  custCard: { backgroundColor: '#FFF', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 4 },
  custName: { fontSize: 14, fontWeight: '800', color: COLORS.dark, marginBottom: 4 },
  custMeta: { fontSize: 12, color: COLORS.muted },
  bioTag: { marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.lightBlue, padding: 8, borderRadius: 10 },
  bioTagText: { fontSize: 11, fontWeight: '800', color: COLORS.blue },
  advanceBtn: { backgroundColor: COLORS.darkBlue, borderRadius: 16, paddingVertical: 15, alignItems: 'center' },
  advanceBtnText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  scanBtn: { backgroundColor: COLORS.yellow, borderRadius: 16, paddingVertical: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  scanBtnText: { color: COLORS.dark, fontSize: 13, fontWeight: '800' },
  incentiveCard: { backgroundColor: '#FFF', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#F1F5F9' },
  incTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  incTitle: { fontSize: 12, fontWeight: '800', color: COLORS.dark },
  incCount: { fontSize: 11, fontWeight: '800', color: COLORS.blue },
  barTrack: { height: 10, backgroundColor: '#F1F5F9', borderRadius: 6, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: COLORS.blue, borderRadius: 6 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(8,27,58,0.7)', justifyContent: 'flex-end' },
  scannerCard: { backgroundColor: '#FFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20 },
  cameraBox: { height: 220, borderRadius: 18, overflow: 'hidden', backgroundColor: '#000' },
  barcodeInput: { flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, height: 44, fontSize: 13, fontWeight: '800' },
  verifyBtn: { backgroundColor: COLORS.blue, borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center' },
  verifyBtnText: { color: '#FFF', fontWeight: '800', fontSize: 12 },
  chatBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: COLORS.yellow, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 },
  chatBtnText: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  supportCard: { backgroundColor: '#FFF', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#F1F5F9', flexDirection: 'row', alignItems: 'center', gap: 12 },
  supportIcon: { width: 38, height: 38, borderRadius: 14, backgroundColor: COLORS.yellow, alignItems: 'center', justifyContent: 'center' },
  chatModalCard: { backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  chatHeader: { backgroundColor: COLORS.blue, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chatTitle: { fontSize: 14, fontWeight: '800', color: '#FFF' },
  chatSub: { fontSize: 10, color: '#DBEAFE', marginTop: 2 },
  chatBubble: { maxWidth: '80%', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
  chatBubbleMe: { backgroundColor: COLORS.blue, borderBottomRightRadius: 4 },
  chatBubbleOther: { backgroundColor: '#F1F5F9', borderBottomLeftRadius: 4 },
  chatSender: { fontSize: 10, fontWeight: '800', marginBottom: 2 },
  chatMsgText: { fontSize: 13, color: COLORS.dark },
  chatInputRow: { flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: COLORS.border },
  chatInput: { flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, height: 42, fontSize: 13 },
  chatSendBtn: { width: 42, height: 42, borderRadius: 12, backgroundColor: COLORS.yellow, alignItems: 'center', justifyContent: 'center' },
});

import React, { useEffect, useState } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../config';
import { PassengerApi } from '../services/api';
import InteractiveMap from '../components/InteractiveMap';

export default function OrdersScreen({ orders = [], user, token, onUpdateBalance, onRefresh, showToast }) {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [liveDriver, setLiveDriver] = useState(null);
  const [ratingVal, setRatingVal] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [tipAmount, setTipAmount] = useState('5000');
  const [complainText, setComplainText] = useState('');
  const [ticketMsgs, setTicketMsgs] = useState([]);
  const [ticketReply, setTicketReply] = useState('');
  const [busy, setBusy] = useState(false);

  const isOrderActive = (ord) =>
    ord && !['completed', 'cancelled'].includes(ord.status);

  // #18: Poll real-time driver position when viewing an active (not completed) order
  useEffect(() => {
    if (!selectedOrder || !token) return;
    if (!isOrderActive(selectedOrder)) {
      setLiveDriver(null);
      return;
    }
    const poll = async () => {
      try {
        const res = await PassengerApi.getOrder(selectedOrder.id, token);
        if (res.order) setSelectedOrder((prev) => (prev ? { ...prev, ...res.order } : res.order));
        if (res.driver) setLiveDriver(res.driver);
      } catch (_) {}
    };
    poll();
    const id = setInterval(poll, 3000);
    return () => clearInterval(id);
  }, [selectedOrder?.id, selectedOrder?.status, token]);

  // #5: Load 3-way dispute ticket chat when order has a ticket
  useEffect(() => {
    const tId = selectedOrder?.ticket?.id;
    if (!tId || !token) {
      setTicketMsgs([]);
      return;
    }
    const loadChat = async () => {
      try {
        const res = await PassengerApi.getTicketChat(tId, token);
        setTicketMsgs(res.messages || []);
      } catch (_) {}
    };
    loadChat();
    const id = setInterval(loadChat, 4000);
    return () => clearInterval(id);
  }, [selectedOrder?.ticket?.id, token]);

  const openDetail = (ord) => {
    setSelectedOrder(ord);
    setLiveDriver(null);
    setRatingVal(ord.driver_rating || 5);
    setReviewText(ord.driver_review || '');
    setTipAmount('5000');
    setComplainText('');
    setTicketReply('');
  };

  const handleSubmitRating = async () => {
    if (!selectedOrder || busy) return;
    setBusy(true);
    try {
      const res = await PassengerApi.rateOrder(selectedOrder.id, ratingVal, reviewText.trim() || null, token);
      setSelectedOrder((prev) => ({ ...prev, ...res.order }));
      if (onRefresh) await onRefresh();
      showToast('Penilaian untuk driver berhasil disimpan!', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal mengirim penilaian.', 'warning');
    } finally {
      setBusy(false);
    }
  };

  const handleSendTip = async () => {
    const amt = parseInt(String(tipAmount).replace(/\D/g, ''), 10);
    if (!selectedOrder || !amt || amt < 1000 || busy) {
      showToast('Nominal tips minimal Rp 1.000.', 'warning');
      return;
    }
    setBusy(true);
    try {
      const res = await PassengerApi.tipOrder(selectedOrder.id, amt, token);
      if (typeof res.wallet_balance === 'number' && onUpdateBalance) onUpdateBalance(res.wallet_balance);
      setSelectedOrder((prev) => ({ ...prev, ...res.order }));
      if (onRefresh) await onRefresh();
      showToast(res.message || 'Tips berhasil dikirim!', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal mengirim tips.', 'warning');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitComplain = async () => {
    if (!selectedOrder || !complainText.trim() || busy) {
      showToast('Tulis isi komplain Anda terlebih dahulu.', 'warning');
      return;
    }
    setBusy(true);
    try {
      const res = await PassengerApi.complainOrder(selectedOrder.id, complainText.trim(), token);
      setComplainText('');
      setSelectedOrder((prev) => ({ ...prev, ticket: res.ticket }));
      if (onRefresh) await onRefresh();
      showToast(res.message || 'Komplain terkirim ke Admin!', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal mengirim komplain.', 'warning');
    } finally {
      setBusy(false);
    }
  };

  const handleSendTicketMsg = async () => {
    const tId = selectedOrder?.ticket?.id;
    if (!tId || !ticketReply.trim() || busy) return;
    setBusy(true);
    try {
      await PassengerApi.sendTicketChat(tId, ticketReply.trim(), token);
      setTicketReply('');
      const res = await PassengerApi.getTicketChat(tId, token);
      setTicketMsgs(res.messages || []);
    } catch (err) {
      showToast(err.message || 'Gagal mengirim pesan keluhan.', 'warning');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmTicketResolved = async () => {
    const tId = selectedOrder?.ticket?.id;
    if (!tId || busy) return;
    setBusy(true);
    try {
      const res = await PassengerApi.confirmTicketResolved(tId, token);
      setSelectedOrder((prev) => ({ ...prev, ticket: res.ticket }));
      if (onRefresh) await onRefresh();
      showToast(res.message || 'Keluhan dikonfirmasi selesai!', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal konfirmasi keluhan.', 'warning');
    } finally {
      setBusy(false);
    }
  };

  const serviceLabel = (t) => (t === 'motor' ? 'Ojek Motor' : t === 'mobil' ? 'Ojek Mobil' : 'Paket & Makanan');

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView
        style={styles.root}
        contentContainerStyle={styles.content}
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
        <Text style={styles.title}>Aktivitas & Riwayat Pesanan</Text>
        {orders.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Belum ada riwayat pesanan.</Text>
          </View>
        ) : (
          orders.map((ord) => (
            <TouchableOpacity key={ord.id} style={styles.card} onPress={() => openDetail(ord)}>
              <View style={styles.topRow}>
                <Text style={styles.service}>{serviceLabel(ord.service_type)}</Text>
                <View style={[styles.badge, isOrderActive(ord) && { backgroundColor: COLORS.yellow }]}>
                  <Text style={[styles.badgeText, isOrderActive(ord) && { color: COLORS.dark }]}>
                    {isOrderActive(ord) ? `${ord.status} • Live Map` : ord.status}
                  </Text>
                </View>
              </View>
              <Text style={styles.route} numberOfLines={2}>
                {ord.pickup_address} → {ord.dropoff_address}
              </Text>
              <View style={styles.metaRow}>
                <Text style={styles.meta}>
                  {ord.distance_km} km • {ord.payment_method}
                </Text>
                <Text style={styles.price}>Rp {(ord.fare || 0).toLocaleString('id-ID')}</Text>
              </View>
              <View style={styles.bottomRow}>
                <Text style={styles.meta}>
                  {(ord.created_at || '').slice(0, 16).replace('T', ' ')} • #{ord.order_code}
                </Text>
                <Text style={styles.detailLink}>
                  {isOrderActive(ord) ? 'Pantau Maps ›' : 'Detail & Nilai ›'}
                </Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* ORDER DETAIL, LIVE DRIVER MAP (IF ACTIVE), RATING, TIPS & 3-WAY COMPLAINT MODAL */}
      <Modal
        visible={Boolean(selectedOrder)}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setSelectedOrder(null)}
      >
        <View style={styles.backdrop}>
          <View style={[styles.modalCard, { paddingBottom: Math.max(insets.bottom, 20) + 12 }]}>
            <View style={styles.topRow}>
              <Text style={styles.modalTitle}>Detail Pesanan #{selectedOrder?.order_code}</Text>
              <TouchableOpacity onPress={() => setSelectedOrder(null)}>
                <Ionicons name="close-circle" size={26} color={COLORS.muted} />
              </TouchableOpacity>
            </View>

            {selectedOrder && (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingTop: 6 }}>
                {/* #18: Show Real-Time Driver Map ONLY when order is NOT completed/cancelled */}
                {isOrderActive(selectedOrder) && (
                  <View style={{ gap: 4 }}>
                    <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.blue }}>
                      📍 Posisi Driver Real-Time (Menuju Lokasi)
                    </Text>
                    <InteractiveMap
                      pickup={{ latitude: selectedOrder.pickup_lat, longitude: selectedOrder.pickup_lng }}
                      dropoff={{ latitude: selectedOrder.dropoff_lat, longitude: selectedOrder.dropoff_lng }}
                      driver={
                        liveDriver?.current_lat
                          ? { latitude: liveDriver.current_lat, longitude: liveDriver.current_lng }
                          : null
                      }
                      draggable={false}
                      height={195}
                    />
                  </View>
                )}

                <View style={styles.detailBox}>
                  <Text style={styles.detailLine}>Layanan: <Text style={styles.bold}>{serviceLabel(selectedOrder.service_type)}</Text></Text>
                  <Text style={styles.detailLine}>Status: <Text style={styles.bold}>{selectedOrder.status}</Text></Text>
                  <Text style={styles.detailLine}>Driver: <Text style={styles.bold}>{selectedOrder.driver_name || '-'}</Text></Text>
                  <Text style={styles.detailLine}>Jarak: <Text style={styles.bold}>{selectedOrder.distance_km} km</Text></Text>
                  <Text style={styles.detailLine}>Metode Pembayaran: <Text style={styles.bold}>{selectedOrder.payment_method}</Text></Text>
                  {selectedOrder.app_fee > 0 && (
                    <Text style={styles.detailLine}>Biaya Aplikasi: <Text style={styles.bold}>Rp {selectedOrder.app_fee.toLocaleString('id-ID')}</Text></Text>
                  )}
                  {selectedOrder.tip_amount > 0 && (
                    <Text style={styles.detailLine}>Tips Diberikan: <Text style={[styles.bold, { color: '#16A34A' }]}>Rp {selectedOrder.tip_amount.toLocaleString('id-ID')}</Text></Text>
                  )}
                  <Text style={styles.detailLine}>Total Tarif: <Text style={[styles.bold, { color: COLORS.blue }]}>Rp {(selectedOrder.fare || 0).toLocaleString('id-ID')}</Text></Text>
                  <Text style={styles.detailLine}>Jemput: {selectedOrder.pickup_address}</Text>
                  <Text style={styles.detailLine}>Tujuan: {selectedOrder.dropoff_address}</Text>
                  {!!selectedOrder.location_note && <Text style={styles.detailLine}>Tambahan: {selectedOrder.location_note}</Text>}
                  {!!selectedOrder.cancel_reason && <Text style={[styles.detailLine, { color: COLORS.red }]}>Alasan Batal: {selectedOrder.cancel_reason}</Text>}
                </View>

                {/* #2: Beri Tips Driver (Dipotong dari Saldo QuickPay) */}
                {selectedOrder.driver_id && selectedOrder.status !== 'cancelled' && (
                  <View style={styles.tipBox}>
                    <Text style={styles.boxHeader}>Beri Tips untuk Driver (Potong Saldo QuickPay)</Text>
                    <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                      {['2000', '5000', '10000', '20000'].map((amt) => (
                        <TouchableOpacity
                          key={amt}
                          style={[styles.amtChip, tipAmount === amt && { backgroundColor: COLORS.blue }]}
                          onPress={() => setTipAmount(amt)}
                        >
                          <Text style={[styles.amtChipText, tipAmount === amt && { color: '#FFF' }]}>
                            Rp {Number(amt).toLocaleString('id-ID')}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TextInput
                        style={[styles.input, { flex: 1 }]}
                        keyboardType="numeric"
                        value={tipAmount}
                        onChangeText={setTipAmount}
                        placeholder="Nominal tips (Rp)"
                      />
                      <TouchableOpacity style={styles.tipBtn} onPress={handleSendTip} disabled={busy}>
                        <Text style={styles.tipBtnText}>Kirim Tips</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* Rating Driver (1 - 5 Stars) */}
                {selectedOrder.status === 'completed' && (
                  <View style={styles.rateBox}>
                    <Text style={styles.boxHeader}>Penilaian Driver (Skala 1 – 5 Bintang)</Text>
                    <View style={styles.starRow}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <TouchableOpacity key={n} onPress={() => setRatingVal(n)} style={{ padding: 4 }}>
                          <Ionicons
                            name={n <= ratingVal ? 'star' : 'star-outline'}
                            size={30}
                            color={n <= ratingVal ? COLORS.yellow : '#CBD5E1'}
                          />
                        </TouchableOpacity>
                      ))}
                    </View>
                    <TextInput
                      style={styles.input}
                      value={reviewText}
                      onChangeText={setReviewText}
                      placeholder="Ulasan singkat untuk driver (opsional)"
                      placeholderTextColor={COLORS.mutedLight}
                    />
                    <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmitRating} disabled={busy}>
                      {busy ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryBtnText}>Simpan Penilaian ({ratingVal} ★)</Text>}
                    </TouchableOpacity>
                  </View>
                )}

                {/* #5 & #6: Komplain & Room Chat 3-Arah (Penumpang • Driver • Admin) + Konfirmasi Selesai */}
                <View style={styles.complainBox}>
                  <Text style={styles.boxHeader}>Menu Komplain & Penyelesaian Keluhan</Text>
                  {selectedOrder.ticket ? (
                    <View style={{ gap: 8 }}>
                      <Text style={styles.detailLine}>
                        Tiket <Text style={styles.bold}>#{selectedOrder.ticket.ticket_code}</Text> ({selectedOrder.ticket.status})
                      </Text>
                      <Text style={styles.detailLine}>Keluhan: {selectedOrder.ticket.subject}</Text>

                      {/* 3-way dispute chat messages */}
                      <View style={{ backgroundColor: '#FFF', borderRadius: 12, padding: 10, gap: 6, borderWidth: 1, borderColor: COLORS.border }}>
                        <Text style={{ fontSize: 10, fontWeight: '800', color: COLORS.blue }}>ROOM CHAT KELUHAN (PENUMPANG • DRIVER • ADMIN)</Text>
                        {ticketMsgs.length === 0 ? (
                          <Text style={{ fontSize: 11, color: COLORS.mutedLight }}>Belum ada pesan di ruang keluhan.</Text>
                        ) : (
                          ticketMsgs.map((tm) => (
                            <View key={tm.id} style={{ backgroundColor: tm.sender_id === user?.id ? COLORS.lightBlue : '#F8FAFC', padding: 8, borderRadius: 10 }}>
                              <Text style={{ fontSize: 10, fontWeight: '800', color: COLORS.blue }}>{tm.sender_name}</Text>
                              <Text style={{ fontSize: 12, color: COLORS.dark }}>{tm.message}</Text>
                            </View>
                          ))
                        )}
                        <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                          <TextInput
                            style={[styles.input, { flex: 1, height: 38 }]}
                            value={ticketReply}
                            onChangeText={setTicketReply}
                            placeholder="Balas ke Admin & Driver..."
                          />
                          <TouchableOpacity style={[styles.primaryBtn, { paddingHorizontal: 14, paddingVertical: 8 }]} onPress={handleSendTicketMsg} disabled={busy}>
                            <Text style={styles.primaryBtnText}>Kirim</Text>
                          </TouchableOpacity>
                        </View>
                      </View>

                      {!selectedOrder.ticket.customer_confirmed_resolved ? (
                        <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: '#16A34A' }]} onPress={handleConfirmTicketResolved} disabled={busy}>
                          <Text style={styles.primaryBtnText}>✓ Konfirmasi Keluhan Selesai</Text>
                        </TouchableOpacity>
                      ) : (
                        <Text style={{ fontSize: 11, fontWeight: '800', color: '#16A34A', textAlign: 'center' }}>
                          ✓ Anda telah mengonfirmasi keluhan ini selesai.
                        </Text>
                      )}
                    </View>
                  ) : (
                    <>
                      <TextInput
                        style={[styles.input, { height: 68, textAlignVertical: 'top', paddingTop: 10 }]}
                        multiline
                        value={complainText}
                        onChangeText={setComplainText}
                        placeholder="Tuliskan kendala atau komplain Anda terkait pesanan ini..."
                        placeholderTextColor={COLORS.mutedLight}
                      />
                      <TouchableOpacity style={styles.complainBtn} onPress={handleSubmitComplain} disabled={busy}>
                        <Text style={styles.complainBtnText}>Kirim Komplain ke Admin</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 105, gap: 10 },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.dark, marginBottom: 4 },
  emptyCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  emptyText: { fontSize: 12, color: COLORS.muted },
  card: { backgroundColor: '#FFF', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#F1F5F9' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  service: { fontSize: 11, fontWeight: '800', color: COLORS.blue },
  badge: { backgroundColor: COLORS.lightBlue, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeText: { fontSize: 10, fontWeight: '800', color: COLORS.blue },
  route: { fontSize: 13, fontWeight: '700', color: COLORS.dark },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  meta: { fontSize: 11, color: COLORS.mutedLight },
  price: { fontSize: 13, fontWeight: '800', color: COLORS.dark },
  detailLink: { fontSize: 11, fontWeight: '800', color: COLORS.blue },
  backdrop: { flex: 1, backgroundColor: 'rgba(8,27,58,0.6)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#FFF', borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 18, maxHeight: '90%' },
  modalTitle: { fontSize: 15, fontWeight: '800', color: COLORS.dark },
  detailBox: { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: COLORS.border, gap: 4 },
  detailLine: { fontSize: 12, color: COLORS.muted, lineHeight: 18 },
  bold: { fontWeight: '800', color: COLORS.dark },
  tipBox: { backgroundColor: '#FEFCE8', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: '#FDE047', gap: 8 },
  amtChip: { backgroundColor: '#FFF', borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  amtChipText: { fontSize: 11, fontWeight: '700', color: COLORS.dark },
  tipBtn: { backgroundColor: COLORS.yellow, borderRadius: 12, paddingHorizontal: 14, justifyContent: 'center' },
  tipBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.dark },
  rateBox: { backgroundColor: COLORS.lightBlue, borderRadius: 16, padding: 12, gap: 8 },
  complainBox: { backgroundColor: '#FEF2F2', borderRadius: 16, padding: 12, gap: 8 },
  boxHeader: { fontSize: 12, fontWeight: '800', color: COLORS.dark },
  starRow: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, backgroundColor: '#FFF', paddingHorizontal: 12, height: 42, fontSize: 12, color: '#000' },
  primaryBtn: { backgroundColor: COLORS.blue, borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  primaryBtnText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  complainBtn: { backgroundColor: COLORS.red, borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  complainBtnText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
});

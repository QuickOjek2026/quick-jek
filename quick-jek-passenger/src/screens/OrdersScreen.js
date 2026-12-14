import React, { useState } from 'react';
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

export default function OrdersScreen({ orders = [], token, onRefresh, showToast }) {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [ratingVal, setRatingVal] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [complainText, setComplainText] = useState('');
  const [busy, setBusy] = useState(false);

  const openDetail = (ord) => {
    setSelectedOrder(ord);
    setRatingVal(ord.driver_rating || 5);
    setReviewText(ord.driver_review || '');
    setComplainText('');
  };

  const handleSubmitRating = async () => {
    if (!selectedOrder || busy) return;
    setBusy(true);
    try {
      const res = await PassengerApi.rateOrder(selectedOrder.id, ratingVal, reviewText.trim() || null, token);
      setSelectedOrder(res.order);
      if (onRefresh) await onRefresh();
      showToast('Penilaian untuk driver berhasil disimpan!', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal mengirim penilaian.', 'warning');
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
      showToast(res.message || 'Komplain terkirim ke Admin!', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal mengirim komplain.', 'warning');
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
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{ord.status}</Text>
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
                <Text style={styles.detailLink}>Detail & Nilai ›</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* ORDER DETAIL, DRIVER RATING (1-5 STARS) & COMPLAINT MODAL */}
      <Modal visible={Boolean(selectedOrder)} transparent animationType="slide" statusBarTranslucent>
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
                <View style={styles.detailBox}>
                  <Text style={styles.detailLine}>Layanan: <Text style={styles.bold}>{serviceLabel(selectedOrder.service_type)}</Text></Text>
                  <Text style={styles.detailLine}>Driver: <Text style={styles.bold}>{selectedOrder.driver_name || '-'}</Text></Text>
                  <Text style={styles.detailLine}>Jarak: <Text style={styles.bold}>{selectedOrder.distance_km} km</Text></Text>
                  <Text style={styles.detailLine}>Metode Pembayaran: <Text style={styles.bold}>{selectedOrder.payment_method}</Text></Text>
                  {selectedOrder.app_fee > 0 && (
                    <Text style={styles.detailLine}>Biaya Aplikasi: <Text style={styles.bold}>Rp {selectedOrder.app_fee.toLocaleString('id-ID')}</Text></Text>
                  )}
                  <Text style={styles.detailLine}>Total Tarif: <Text style={[styles.bold, { color: COLORS.blue }]}>Rp {(selectedOrder.fare || 0).toLocaleString('id-ID')}</Text></Text>
                  <Text style={styles.detailLine}>Jemput: {selectedOrder.pickup_address}</Text>
                  <Text style={styles.detailLine}>Tujuan: {selectedOrder.dropoff_address}</Text>
                  {!!selectedOrder.location_note && <Text style={styles.detailLine}>Tambahan: {selectedOrder.location_note}</Text>}
                </View>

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

                {/* Komplain Pesanan */}
                <View style={styles.complainBox}>
                  <Text style={styles.boxHeader}>Menu Komplain Pesanan</Text>
                  <TextInput
                    style={[styles.input, { height: 70, textAlignVertical: 'top', paddingTop: 10 }]}
                    multiline
                    value={complainText}
                    onChangeText={setComplainText}
                    placeholder="Tuliskan kendala atau komplain Anda terkait pesanan ini..."
                    placeholderTextColor={COLORS.mutedLight}
                  />
                  <TouchableOpacity style={styles.complainBtn} onPress={handleSubmitComplain} disabled={busy}>
                    <Text style={styles.complainBtnText}>Kirim Komplain ke Admin</Text>
                  </TouchableOpacity>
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
  modalCard: { backgroundColor: '#FFF', borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 18, maxHeight: '88%' },
  modalTitle: { fontSize: 15, fontWeight: '800', color: COLORS.dark },
  detailBox: { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: COLORS.border, gap: 4 },
  detailLine: { fontSize: 12, color: COLORS.muted, lineHeight: 18 },
  bold: { fontWeight: '800', color: COLORS.dark },
  rateBox: { backgroundColor: COLORS.lightBlue, borderRadius: 16, padding: 12, gap: 8 },
  complainBox: { backgroundColor: '#FEF2F2', borderRadius: 16, padding: 12, gap: 8 },
  boxHeader: { fontSize: 12, fontWeight: '800', color: COLORS.dark },
  starRow: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, backgroundColor: '#FFF', paddingHorizontal: 12, height: 42, fontSize: 12, color: COLORS.dark },
  primaryBtn: { backgroundColor: COLORS.blue, borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  primaryBtnText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  complainBtn: { backgroundColor: COLORS.red, borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  complainBtnText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
});

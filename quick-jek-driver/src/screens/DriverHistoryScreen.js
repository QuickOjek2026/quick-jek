import React, { useEffect, useState } from 'react';
import { Modal, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../config';
import { DriverApi } from '../services/api';

export default function DriverHistoryScreen({ orders = [], user, token, onRefresh, showToast }) {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderChatMsgs, setOrderChatMsgs] = useState([]);
  const [ticketChatMsgs, setTicketChatMsgs] = useState([]);
  const [ticketReply, setTicketReply] = useState('');

  useEffect(() => {
    if (!selectedOrder || !token) return;
    DriverApi.getOrderChat(selectedOrder.id, token)
      .then((res) => setOrderChatMsgs(res.messages || []))
      .catch(() => setOrderChatMsgs([]));

    if (selectedOrder.ticket?.id) {
      DriverApi.getTicketChat(selectedOrder.ticket.id, token)
        .then((res) => setTicketChatMsgs(res.messages || []))
        .catch(() => setTicketChatMsgs([]));
    } else {
      setTicketChatMsgs([]);
    }
  }, [selectedOrder?.id, token]);

  const handleSendTicketReply = async () => {
    const tId = selectedOrder?.ticket?.id;
    if (!tId || !ticketReply.trim()) return;
    try {
      await DriverApi.sendTicketChat(tId, ticketReply.trim(), token);
      setTicketReply('');
      const res = await DriverApi.getTicketChat(tId, token);
      setTicketChatMsgs(res.messages || []);
    } catch (err) {
      if (showToast) showToast(err.message || 'Gagal mengirim balasan keluhan.', 'warning');
    }
  };

  const svcLabel = (t) => (t === 'motor' ? 'Ojek Motor' : t === 'mobil' ? 'Ojek Mobil' : 'Paket & Makanan');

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
        <Text style={styles.title}>Riwayat Perjalanan Mitra</Text>
        {orders.length === 0 ? (
          <View style={styles.emptyCard}><Text style={styles.route}>Belum ada riwayat perjalanan.</Text></View>
        ) : (
          orders.map((ord) => (
            <TouchableOpacity key={ord.id} style={styles.card} onPress={() => setSelectedOrder(ord)}>
              <View style={styles.topRow}>
                <Text style={styles.code}>#{ord.order_code} • {svcLabel(ord.service_type)}</Text>
                <Text style={styles.done}>{ord.status}</Text>
              </View>
              <Text style={styles.route} numberOfLines={2}>
                {ord.pickup_address} → {ord.dropoff_address}
              </Text>
              <View style={[styles.topRow, { marginTop: 8 }]}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#D97706' }}>
                  {ord.driver_rating ? `Penilaian: ${ord.driver_rating} ★` : 'Belum dinilai'}
                  {ord.ticket ? ' • ⚠ Ada Komplain' : ''}
                </Text>
                <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.blue }}>
                  Rp {(ord.fare || 0).toLocaleString('id-ID')} ›
                </Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* #12: DETAIL RIWAYAT PERJALANAN (BINTANG, KOMPLAIN & ROOM CHAT) */}
      <Modal visible={Boolean(selectedOrder)} transparent animationType="slide" statusBarTranslucent onRequestClose={() => setSelectedOrder(null)}>
        <View style={styles.backdrop}>
          <View style={[styles.modalCard, { paddingBottom: Math.max(insets.bottom, 20) + 12 }]}>
            <View style={styles.topRow}>
              <Text style={styles.title}>Detail Trip #{selectedOrder?.order_code}</Text>
              <TouchableOpacity onPress={() => setSelectedOrder(null)}>
                <Ionicons name="close-circle" size={26} color={COLORS.muted} />
              </TouchableOpacity>
            </View>

            {selectedOrder && (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: 8 }}>
                <View style={styles.infoBox}>
                  <Text style={styles.line}>Penumpang: <Text style={styles.bold}>{selectedOrder.customer_name}</Text></Text>
                  <Text style={styles.line}>Jarak & Bayar: <Text style={styles.bold}>{selectedOrder.distance_km} km • {selectedOrder.payment_method}</Text></Text>
                  <Text style={styles.line}>Tarif: <Text style={styles.bold}>Rp {(selectedOrder.fare || 0).toLocaleString('id-ID')}</Text></Text>
                  {selectedOrder.tip_amount > 0 && (
                    <Text style={styles.line}>Tips Diterima: <Text style={[styles.bold, { color: '#16A34A' }]}>+Rp {selectedOrder.tip_amount.toLocaleString('id-ID')}</Text></Text>
                  )}
                  <Text style={styles.line}>
                    Penilaian Bintang: <Text style={[styles.bold, { color: '#D97706' }]}>{selectedOrder.driver_rating ? `${selectedOrder.driver_rating} ★` : 'Belum dinilai'}</Text>
                  </Text>
                  {!!selectedOrder.driver_review && <Text style={styles.line}>Ulasan: "{selectedOrder.driver_review}"</Text>}
                </View>

                {/* Komplain & Room Chat 3-Arah (Penumpang • Driver • Admin) */}
                {selectedOrder.ticket && (
                  <View style={styles.ticketBox}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.red }}>
                      ⚠ Komplain #{selectedOrder.ticket.ticket_code} ({selectedOrder.ticket.status})
                    </Text>
                    <Text style={styles.line}>Keluhan: {selectedOrder.ticket.subject}</Text>
                    <View style={{ backgroundColor: '#FFF', borderRadius: 10, padding: 8, gap: 6 }}>
                      <Text style={{ fontSize: 10, fontWeight: '800', color: COLORS.blue }}>ROOM CHAT KELUHAN (PENUMPANG • DRIVER • ADMIN)</Text>
                      {ticketChatMsgs.map((m) => (
                        <View key={m.id} style={{ backgroundColor: '#F8FAFC', padding: 6, borderRadius: 8 }}>
                          <Text style={{ fontSize: 10, fontWeight: '800', color: COLORS.blue }}>{m.sender_name}</Text>
                          <Text style={{ fontSize: 12, color: COLORS.dark }}>{m.message}</Text>
                        </View>
                      ))}
                      <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                        <TextInput
                          style={styles.input}
                          value={ticketReply}
                          onChangeText={setTicketReply}
                          placeholder="Balas ke Admin & Penumpang..."
                        />
                        <TouchableOpacity style={styles.sendBtn} onPress={handleSendTicketReply}>
                          <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>Kirim</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                )}

                {/* Riwayat Room Chat Order */}
                <View style={styles.infoBox}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.blue, marginBottom: 4 }}>RIWAYAT CHAT ORDER</Text>
                  {orderChatMsgs.length === 0 ? (
                    <Text style={styles.line}>Tidak ada pesan chat (atau sudah terhapus otomatis 24 jam setelah selesai).</Text>
                  ) : (
                    orderChatMsgs.map((m) => (
                      <View key={m.id} style={{ backgroundColor: m.sender_id === user?.id ? COLORS.lightBlue : '#FFF', padding: 8, borderRadius: 10, marginBottom: 4 }}>
                        <Text style={{ fontSize: 10, fontWeight: '800', color: COLORS.blue }}>{m.sender_name}</Text>
                        <Text style={{ fontSize: 12, color: COLORS.dark }}>{m.message}</Text>
                      </View>
                    ))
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
  title: { fontSize: 16, fontWeight: '800', color: COLORS.dark },
  emptyCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 20, alignItems: 'center' },
  card: { backgroundColor: '#FFF', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#F1F5F9' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  code: { fontSize: 12, fontWeight: '800', color: COLORS.dark },
  done: { fontSize: 11, fontWeight: '800', color: COLORS.blue },
  route: { fontSize: 12, color: COLORS.muted },
  backdrop: { flex: 1, backgroundColor: 'rgba(8,27,58,0.6)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, maxHeight: '88%' },
  infoBox: { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: COLORS.border, gap: 4 },
  ticketBox: { backgroundColor: '#FEF2F2', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#FECACA', gap: 6 },
  line: { fontSize: 12, color: COLORS.muted },
  bold: { fontWeight: '800', color: COLORS.dark },
  input: { flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, paddingHorizontal: 10, height: 38, fontSize: 12, color: '#000' },
  sendBtn: { backgroundColor: COLORS.blue, borderRadius: 10, paddingHorizontal: 12, justifyContent: 'center' },
});

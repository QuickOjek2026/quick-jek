import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  KeyboardAvoidingView,
  Platform,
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

export default function ChatScreen({
  user,
  token,
  orders = [],
  initialOrder = null,
  onClearInitialOrder,
  showToast,
}) {
  const insets = useSafeAreaInsets();
  // mode: null (list) | 'support' | 'order'
  const [mode, setMode] = useState(null);
  const [activeOrder, setActiveOrder] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatExpired, setChatExpired] = useState(false);
  const [chatClosed, setChatClosed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);

  const driverOrders = (orders || []).filter((o) => o.driver_id);

  useEffect(() => {
    if (initialOrder && initialOrder.id) {
      setActiveOrder(initialOrder);
      setMode('order');
      if (onClearInitialOrder) onClearInitialOrder();
    }
  }, [initialOrder?.id]);

  const fetchMessages = async (showSpinner = false) => {
    if (!token || !mode) return;
    if (showSpinner) setLoading(true);
    try {
      if (mode === 'support') {
        const res = await PassengerApi.getSupportChat(token);
        setMessages(res.messages || []);
        setChatExpired(false);
      } else if (mode === 'order' && activeOrder?.id) {
        const res = await PassengerApi.getOrderChat(activeOrder.id, token);
        setMessages(res.messages || []);
        setChatExpired(Boolean(res.expired));
        setChatClosed(Boolean(res.closed));
      }
    } catch (_) {
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  useEffect(() => {
    if (!mode) return;
    fetchMessages(true);
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') fetchMessages(false);
    }, 5000);
    return () => clearInterval(timer);
  }, [mode, activeOrder?.id, token]);

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    try {
      if (mode === 'support') {
        await PassengerApi.sendSupportChat(trimmed, token);
      } else if (mode === 'order' && activeOrder?.id) {
        await PassengerApi.sendOrderChat(activeOrder.id, trimmed, token);
      }
      setText('');
      await fetchMessages(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (err) {
      showToast(err.message || 'Gagal mengirim pesan.', 'warning');
    } finally {
      setSending(false);
    }
  };

  if (mode) {
    const roomTitle =
      mode === 'support'
        ? 'Pusat Bantuan Quick Jek (Admin)'
        : `${activeOrder?.driver_name || 'Mitra Driver'} • #${activeOrder?.order_code || ''}`;

    return (
      <KeyboardAvoidingView
        style={styles.roomRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={70}
      >
        {/* Chat Room Header */}
        <View style={styles.roomHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => {
              setMode(null);
              setMessages([]);
            }}
          >
            <Ionicons name="arrow-back" size={20} color="#FFF" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.roomTitle} numberOfLines={1}>{roomTitle}</Text>
            <Text style={styles.roomSub}>
              {mode === 'support' ? 'Terhubung langsung ke Admin Operasional' : 'Chat Langsung Penumpang & Driver'}
            </Text>
          </View>
          {mode === 'order' && !chatClosed && !chatExpired && (
            <TouchableOpacity style={styles.backBtn} onPress={() => setMenuOpen(!menuOpen)}>
              <Ionicons name="ellipsis-vertical" size={18} color="#FFF" />
            </TouchableOpacity>
          )}
        </View>

        {/* #11: Dropdown menu titik 3 untuk Akhiri Chat */}
        {menuOpen && mode === 'order' && (
          <View style={styles.dropdownMenu}>
            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={async () => {
                setMenuOpen(false);
                try {
                  await PassengerApi.endOrderChat(activeOrder.id, token);
                  setChatClosed(true);
                  showToast('Sesi chat dengan driver telah diakhiri.', 'info');
                } catch (err) {
                  showToast(err.message || 'Gagal mengakhiri chat.', 'warning');
                }
              }}
            >
              <Ionicons name="close-circle-outline" size={16} color={COLORS.red} />
              <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.red }}>Akhiri Chat</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Messages */}
        <ScrollView
          ref={scrollRef}
          style={styles.msgList}
          contentContainerStyle={{ padding: 14, gap: 8, paddingBottom: 20 }}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.blue} style={{ marginTop: 30 }} />
          ) : messages.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="chatbubble-ellipses-outline" size={32} color={COLORS.mutedLight} />
              <Text style={styles.emptyText}>
                {chatExpired
                  ? 'Riwayat chat telah dihapus otomatis 24 jam setelah pesanan selesai.'
                  : mode === 'support'
                  ? 'Halo! Silakan tulis kendala atau pertanyaan Anda. Admin Quick Jek siap membantu.'
                  : 'Belum ada pesan. Mulai percakapan dengan Mitra Driver Anda.'}
              </Text>
            </View>
          ) : (
            messages.map((m) => {
              const isMe = m.sender_id === user?.id;
              return (
                <View key={m.id} style={[styles.bubbleWrap, isMe ? styles.bubbleRight : styles.bubbleLeft]}>
                  <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
                    <Text style={[styles.senderName, isMe ? { color: '#BFDBFE' } : { color: COLORS.blue }]}>
                      {isMe ? 'Anda' : m.sender_name}
                    </Text>
                    <Text style={[styles.bubbleText, isMe && { color: '#FFF' }]}>{m.message}</Text>
                    <Text style={[styles.bubbleTime, isMe && { color: '#DBEAFE' }]}>
                      {(m.created_at || '').slice(11, 16)}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>

        {/* Input Bar safely above bottom nav */}
        {!chatExpired && !chatClosed ? (
          <View style={[styles.inputBar, { marginBottom: 62 + Math.max(insets.bottom, 6) }]}>
            <TextInput
              style={styles.chatInput}
              value={text}
              onChangeText={setText}
              placeholder="Ketik pesan..."
              placeholderTextColor={COLORS.mutedLight}
            />
            <TouchableOpacity style={styles.sendBtn} onPress={handleSend} disabled={sending}>
              {sending ? (
                <ActivityIndicator size="small" color={COLORS.dark} />
              ) : (
                <Ionicons name="send" size={18} color={COLORS.dark} />
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.inputBar, { marginBottom: 62 + Math.max(insets.bottom, 6), justifyContent: 'center' }]}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: COLORS.muted }}>
              {chatClosed ? 'Sesi chat telah diakhiri oleh Anda.' : 'Chat kedaluwarsa (24 jam setelah order selesai).'}
            </Text>
          </View>
        )}
      </KeyboardAvoidingView>
    );
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Pesan & Pusat Bantuan</Text>

      {/* Pusat Bantuan -> Direct Admin Room Chat */}
      <TouchableOpacity style={styles.card} onPress={() => setMode('support')}>
        <View style={styles.avatarYellow}>
          <Ionicons name="headset" size={20} color={COLORS.dark} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>Pusat Bantuan Quick Jek</Text>
          <Text style={styles.msg}>Chat langsung dengan Admin Operasional</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={COLORS.mutedLight} />
      </TouchableOpacity>

      <Text style={styles.sectionLabel}>CHAT DENGAN MITRA DRIVER</Text>
      {driverOrders.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyCardText}>
            Chat dengan driver akan otomatis muncul di sini saat pesanan Anda diterima oleh Mitra Driver.
          </Text>
        </View>
      ) : (
        driverOrders.map((ord) => (
          <TouchableOpacity
            key={ord.id}
            style={styles.card}
            onPress={() => {
              setActiveOrder(ord);
              setMode('order');
            }}
          >
            <View style={styles.avatarBlue}>
              <Text style={styles.avatarBlueText}>{(ord.driver_name || 'DR').slice(0, 2).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.row}>
                <Text style={styles.name}>{ord.driver_name || 'Mitra Driver'}</Text>
                <Text style={styles.orderTag}>#{ord.order_code}</Text>
              </View>
              <Text style={styles.msg} numberOfLines={1}>
                {ord.pickup_address} → {ord.dropoff_address}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.mutedLight} />
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 110, gap: 10 },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.dark, marginBottom: 4 },
  sectionLabel: { fontSize: 11, fontWeight: '800', color: COLORS.mutedLight, marginTop: 8 },
  card: {
    backgroundColor: '#FFF', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#F1F5F9',
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  avatarBlue: { width: 42, height: 42, borderRadius: 21, backgroundColor: COLORS.blue, alignItems: 'center', justifyContent: 'center' },
  avatarBlueText: { color: COLORS.yellow, fontWeight: '800', fontSize: 14 },
  avatarYellow: { width: 42, height: 42, borderRadius: 21, backgroundColor: COLORS.yellow, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 13, fontWeight: '800', color: COLORS.dark },
  orderTag: { fontSize: 10, fontWeight: '800', color: COLORS.blue, backgroundColor: COLORS.lightBlue, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8 },
  msg: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  emptyCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  emptyCardText: { fontSize: 12, color: COLORS.muted, textAlign: 'center', lineHeight: 18 },
  roomRoot: { flex: 1, backgroundColor: COLORS.bg },
  roomHeader: { backgroundColor: COLORS.blue, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: { width: 34, height: 34, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  roomTitle: { fontSize: 14, fontWeight: '800', color: '#FFF' },
  roomSub: { fontSize: 10, color: '#DBEAFE', marginTop: 1 },
  msgList: { flex: 1 },
  emptyBox: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 24, gap: 8 },
  emptyText: { fontSize: 12, color: COLORS.muted, textAlign: 'center', lineHeight: 18 },
  bubbleWrap: { flexDirection: 'row' },
  bubbleRight: { justifyContent: 'flex-end' },
  bubbleLeft: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '80%', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
  bubbleMe: { backgroundColor: COLORS.blue, borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: '#FFF', borderWidth: 1, borderColor: COLORS.border, borderBottomLeftRadius: 4 },
  senderName: { fontSize: 10, fontWeight: '800', marginBottom: 2 },
  bubbleText: { fontSize: 13, color: COLORS.dark, lineHeight: 18 },
  bubbleTime: { fontSize: 9, color: COLORS.mutedLight, textAlign: 'right', marginTop: 3 },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: COLORS.border },
  chatInput: { flex: 1, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, paddingHorizontal: 12, height: 42, fontSize: 13, color: COLORS.dark },
  sendBtn: { width: 42, height: 42, borderRadius: 14, backgroundColor: COLORS.yellow, alignItems: 'center', justifyContent: 'center' },
  dropdownMenu: { position: 'absolute', top: 56, right: 14, zIndex: 50, backgroundColor: '#FFF', borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, elevation: 6, padding: 4 },
  dropdownItem: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 10 },
});

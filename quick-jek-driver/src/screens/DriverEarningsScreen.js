import React, { useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../config';
import { DriverApi } from '../services/api';

export default function DriverEarningsScreen({ wallet, bank, token, onUpdateWallet, onPayout, showToast }) {
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState('all'); // all | credit | debit
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [transactions, setTransactions] = useState([]);

  const hasValidBank = Boolean(bank?.number && bank.number !== '-' && bank.number.trim().length >= 6);

  const loadTx = async (showSpin = false) => {
    if (!token) return;
    if (showSpin) setLoading(true);
    try {
      const params = {};
      if (filterType !== 'all') params.type = filterType;
      if (startDate.trim()) params.start_date = startDate.trim();
      if (endDate.trim()) params.end_date = endDate.trim();
      const res = await DriverApi.walletTransactions(token, params);
      if (typeof res.wallet_balance === 'number' && onUpdateWallet) onUpdateWallet(res.wallet_balance);
      setTransactions(res.transactions || []);
    } catch (_) {
    } finally {
      if (showSpin) setLoading(false);
    }
  };

  useEffect(() => {
    loadTx(true);
  }, [filterType, token]);

  const handlePressPayout = () => {
    if (!hasValidBank) {
      if (showToast) showToast('Isi nomor rekening terlebih dahulu di menu Akun sebelum menarik saldo!', 'warning');
      return;
    }
    onPayout();
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          colors={[COLORS.blue]}
          onRefresh={async () => {
            setRefreshing(true);
            try { await loadTx(false); } finally { setRefreshing(false); }
          }}
        />
      }
    >
      <Text style={styles.title}>Riwayat Saldo & Dompet Mitra</Text>

      <LinearGradient colors={[COLORS.blue, COLORS.darkBlue]} style={styles.walletCard}>
        <Text style={styles.walletSub}>Saldo Dompet Mitra</Text>
        <Text style={styles.walletAmt}>Rp {(wallet || 0).toLocaleString('id-ID')}</Text>
        <Text style={styles.bankPreview}>
          Rekening: {hasValidBank ? `${bank.bank} • ${bank.number} (${bank.holder})` : 'Belum diisi — lengkapi di menu Akun'}
        </Text>
        <TouchableOpacity
          style={[styles.payoutBtn, !hasValidBank && { backgroundColor: '#94A3B8' }]}
          onPress={handlePressPayout}
        >
          <Text style={[styles.payoutBtnText, !hasValidBank && { color: '#FFF' }]}>
            {hasValidBank ? 'Tarik Saldo ke Rekening' : 'Isi Nomor Rekening Dahulu'}
          </Text>
        </TouchableOpacity>
      </LinearGradient>

      {/* #7: Filter Saldo Masuk / Keluar */}
      <View style={styles.filterRow}>
        {[
          { key: 'all', label: 'Semua' },
          { key: 'credit', label: 'Saldo Masuk (+)' },
          { key: 'debit', label: 'Saldo Keluar (-)' },
        ].map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filterChip, filterType === f.key && styles.filterChipActive]}
            onPress={() => setFilterType(f.key)}
          >
            <Text style={[styles.filterChipText, filterType === f.key && { color: '#FFF' }]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* #7: Filter Rentang Tanggal */}
      <View style={styles.dateBox}>
        <Text style={styles.dateTitle}>Filter Rentang Tanggal (YYYY-MM-DD)</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
          <TextInput style={styles.dateInput} value={startDate} onChangeText={setStartDate} placeholder="Dari: 2026-12-01" placeholderTextColor={COLORS.mutedLight} />
          <TextInput style={styles.dateInput} value={endDate} onChangeText={setEndDate} placeholder="Sampai: 2026-12-31" placeholderTextColor={COLORS.mutedLight} />
        </View>
        <TouchableOpacity style={styles.applyBtn} onPress={() => loadTx(true)}>
          <Text style={styles.applyBtnText}>Terapkan Filter Tanggal</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.overline}>RIWAYAT SALDO MASUK & KELUAR</Text>
      {loading ? (
        <ActivityIndicator color={COLORS.blue} style={{ marginTop: 16 }} />
      ) : transactions.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.tripTime}>Belum ada mutasi saldo untuk filter ini.</Text>
        </View>
      ) : (
        transactions.map((tx) => (
          <View key={tx.id} style={styles.tripRow}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.tripTitle}>{tx.description}</Text>
              <Text style={styles.tripTime}>{(tx.created_at || '').slice(0, 16).replace('T', ' ')}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.tripFare, { color: tx.type === 'credit' ? '#16A34A' : COLORS.red }]}>
                {tx.type === 'credit' ? '+' : '-'}Rp {(tx.amount || 0).toLocaleString('id-ID')}
              </Text>
              <Text style={styles.tripTime}>Saldo: Rp {(tx.balance_after || 0).toLocaleString('id-ID')}</Text>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 105, gap: 10 },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.dark },
  walletCard: { borderRadius: 20, padding: 18, marginBottom: 4 },
  walletSub: { fontSize: 12, color: '#BFDBFE' },
  walletAmt: { fontSize: 26, fontWeight: '800', color: '#FFF', marginTop: 4 },
  bankPreview: { fontSize: 11, fontWeight: '700', color: COLORS.yellow, marginTop: 6 },
  payoutBtn: { marginTop: 14, backgroundColor: COLORS.yellow, borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  payoutBtnText: { color: COLORS.dark, fontWeight: '800', fontSize: 12 },
  filterRow: { flexDirection: 'row', gap: 6 },
  filterChip: { flex: 1, backgroundColor: '#FFF', borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingVertical: 8, alignItems: 'center' },
  filterChipActive: { backgroundColor: COLORS.blue, borderColor: COLORS.blue },
  filterChipText: { fontSize: 11, fontWeight: '800', color: COLORS.muted },
  dateBox: { backgroundColor: '#FFF', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: COLORS.border },
  dateTitle: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  dateInput: { flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, paddingHorizontal: 10, height: 38, fontSize: 11, color: '#000' },
  applyBtn: { marginTop: 8, backgroundColor: COLORS.yellow, borderRadius: 10, paddingVertical: 9, alignItems: 'center' },
  applyBtnText: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  overline: { fontSize: 11, fontWeight: '800', color: COLORS.muted, marginTop: 4 },
  emptyCard: { backgroundColor: '#FFF', borderRadius: 14, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: '#F1F5F9' },
  tripRow: {
    backgroundColor: '#FFF', borderRadius: 14, padding: 13, borderWidth: 1, borderColor: '#F1F5F9',
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  tripTitle: { fontSize: 12, fontWeight: '700', color: COLORS.dark },
  tripTime: { fontSize: 10, color: COLORS.mutedLight, marginTop: 2 },
  tripFare: { fontSize: 13, fontWeight: '800', color: COLORS.blue },
});

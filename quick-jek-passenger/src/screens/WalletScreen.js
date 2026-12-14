import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../config';
import { PassengerApi } from '../services/api';

export default function WalletScreen({ balance, token, onUpdateBalance, showToast }) {
  const [filterType, setFilterType] = useState('all'); // all | credit | debit
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadTx = async (showSpin = false) => {
    if (!token) return;
    if (showSpin) setLoading(true);
    try {
      const params = {};
      if (filterType !== 'all') params.type = filterType;
      if (startDate.trim()) params.start_date = startDate.trim();
      if (endDate.trim()) params.end_date = endDate.trim();
      const res = await PassengerApi.walletTransactions(token, params);
      if (typeof res.wallet_balance === 'number' && onUpdateBalance) {
        onUpdateBalance(res.wallet_balance);
      }
      setTransactions(res.transactions || []);
    } catch (_) {
    } finally {
      if (showSpin) setLoading(false);
    }
  };

  useEffect(() => {
    loadTx(true);
  }, [filterType, token]);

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
      <Text style={styles.title}>Riwayat Saldo QuickPay</Text>

      <LinearGradient colors={[COLORS.blue, COLORS.darkBlue]} style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>SALDO QUICKPAY AKTIF</Text>
        <Text style={styles.balanceVal}>Rp {(balance || 0).toLocaleString('id-ID')}</Text>
      </LinearGradient>

      {/* Filter Jenis Saldo */}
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

      {/* Filter Rentang Tanggal */}
      <View style={styles.dateBox}>
        <Text style={styles.dateTitle}>Filter Rentang Tanggal (YYYY-MM-DD)</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
          <TextInput
            style={styles.dateInput}
            value={startDate}
            onChangeText={setStartDate}
            placeholder="Dari: 2026-12-01"
            placeholderTextColor={COLORS.mutedLight}
          />
          <TextInput
            style={styles.dateInput}
            value={endDate}
            onChangeText={setEndDate}
            placeholder="Sampai: 2026-12-31"
            placeholderTextColor={COLORS.mutedLight}
          />
        </View>
        <TouchableOpacity style={styles.applyBtn} onPress={() => loadTx(true)}>
          <Text style={styles.applyBtnText}>Terapkan Filter Tanggal</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.blue} style={{ marginTop: 20 }} />
      ) : transactions.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>Tidak ada riwayat mutasi saldo untuk filter ini.</Text>
        </View>
      ) : (
        transactions.map((tx) => (
          <View key={tx.id} style={styles.txCard}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.txDesc}>{tx.description}</Text>
              <Text style={styles.txTime}>{(tx.created_at || '').slice(0, 16).replace('T', ' ')}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.txAmt, { color: tx.type === 'credit' ? '#16A34A' : COLORS.red }]}>
                {tx.type === 'credit' ? '+' : '-'}Rp {(tx.amount || 0).toLocaleString('id-ID')}
              </Text>
              <Text style={styles.txTime}>Saldo: Rp {(tx.balance_after || 0).toLocaleString('id-ID')}</Text>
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
  balanceCard: { borderRadius: 20, padding: 18 },
  balanceLabel: { fontSize: 10, fontWeight: '800', color: '#BFDBFE' },
  balanceVal: { fontSize: 24, fontWeight: '800', color: '#FFF', marginTop: 4 },
  filterRow: { flexDirection: 'row', gap: 6 },
  filterChip: { flex: 1, backgroundColor: '#FFF', borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingVertical: 8, alignItems: 'center' },
  filterChipActive: { backgroundColor: COLORS.blue, borderColor: COLORS.blue },
  filterChipText: { fontSize: 11, fontWeight: '800', color: COLORS.muted },
  dateBox: { backgroundColor: '#FFF', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: COLORS.border },
  dateTitle: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  dateInput: { flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, paddingHorizontal: 10, height: 38, fontSize: 11, color: '#000' },
  applyBtn: { marginTop: 8, backgroundColor: COLORS.yellow, borderRadius: 10, paddingVertical: 9, alignItems: 'center' },
  applyBtnText: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  emptyCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  emptyText: { fontSize: 12, color: COLORS.muted },
  txCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: '#F1F5F9', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  txDesc: { fontSize: 12, fontWeight: '800', color: COLORS.dark },
  txTime: { fontSize: 10, color: COLORS.mutedLight, marginTop: 2 },
  txAmt: { fontSize: 13, fontWeight: '800' },
});

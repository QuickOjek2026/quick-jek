import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../config';

export default function DriverEarningsScreen({ wallet, bank, history = [], transactions = [], onRefresh, onPayout }) {
  const [refreshing, setRefreshing] = useState(false);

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
            try { if (onRefresh) await onRefresh(); } finally { setRefreshing(false); }
          }}
        />
      }
    >
      <Text style={styles.title}>Dompet & Riwayat Saldo Mitra</Text>

      <LinearGradient colors={[COLORS.blue, COLORS.darkBlue]} style={styles.walletCard}>
        <Text style={styles.walletSub}>Saldo Dompet Mitra</Text>
        <Text style={styles.walletAmt}>Rp {wallet.toLocaleString('id-ID')}</Text>
        <Text style={styles.bankPreview}>
          Rekening Tujuan: {bank.bank} • {bank.number} ({bank.holder})
        </Text>
        <TouchableOpacity style={styles.payoutBtn} onPress={onPayout}>
          <Text style={styles.payoutBtnText}>Tarik Saldo ke Rekening</Text>
        </TouchableOpacity>
      </LinearGradient>

      <Text style={styles.overline}>RIWAYAT SALDO MASUK & KELUAR</Text>
      {transactions.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.tripTime}>Belum ada mutasi saldo.</Text>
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

      <Text style={styles.overline}>RINCIAN TRIP TERAKHIR</Text>
      {history.map((item) => (
        <View key={item.id} style={styles.tripRow}>
          <View>
            <Text style={styles.tripTitle}>
              {item.service} • #{item.id}
            </Text>
            <Text style={styles.tripTime}>{item.time}</Text>
          </View>
          <Text style={styles.tripFare}>Rp {item.fare.toLocaleString('id-ID')}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 105, gap: 10 },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.dark },
  walletCard: { borderRadius: 20, padding: 18, marginBottom: 6 },
  walletSub: { fontSize: 12, color: '#BFDBFE' },
  walletAmt: { fontSize: 26, fontWeight: '800', color: '#FFF', marginTop: 4 },
  bankPreview: { fontSize: 11, fontWeight: '700', color: COLORS.yellow, marginTop: 6 },
  payoutBtn: { marginTop: 14, backgroundColor: COLORS.yellow, borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  payoutBtnText: { color: COLORS.dark, fontWeight: '800', fontSize: 12 },
  overline: { fontSize: 11, fontWeight: '800', color: COLORS.muted, marginTop: 6 },
  emptyCard: { backgroundColor: '#FFF', borderRadius: 14, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: '#F1F5F9' },
  tripRow: {
    backgroundColor: '#FFF', borderRadius: 14, padding: 13, borderWidth: 1, borderColor: '#F1F5F9',
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  tripTitle: { fontSize: 12, fontWeight: '700', color: COLORS.dark },
  tripTime: { fontSize: 10, color: COLORS.mutedLight, marginTop: 2 },
  tripFare: { fontSize: 13, fontWeight: '800', color: COLORS.blue },
});

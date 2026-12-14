import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../config';

export default function OrdersScreen({ history }) {
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Aktivitas & Riwayat Pesanan</Text>
      {history.map((item) => (
        <View key={item.id} style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.service}>{item.service}</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{item.status}</Text>
            </View>
          </View>
          <Text style={styles.route}>{item.route}</Text>
          <View style={styles.bottomRow}>
            <Text style={styles.meta}>
              {item.time} • #{item.code || item.id}
            </Text>
            <Text style={styles.price}>{item.price}</Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 96, gap: 10 },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.dark, marginBottom: 4 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  service: { fontSize: 11, fontWeight: '800', color: COLORS.blue },
  badge: { backgroundColor: COLORS.lightBlue, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeText: { fontSize: 10, fontWeight: '800', color: COLORS.blue },
  route: { fontSize: 13, fontWeight: '700', color: COLORS.dark },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  meta: { fontSize: 11, color: COLORS.mutedLight },
  price: { fontSize: 12, fontWeight: '800', color: COLORS.dark },
});

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../config';

export default function DriverHistoryScreen({ history }) {
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Riwayat Perjalanan</Text>
      {history.map((item) => (
        <View key={item.id} style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.code}>
              #{item.id} • {item.service}
            </Text>
            <Text style={styles.done}>Selesai</Text>
          </View>
          <Text style={styles.route}>
            {item.route} • Rp {item.fare.toLocaleString('id-ID')}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 100, gap: 10 },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.dark },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  code: { fontSize: 12, fontWeight: '800', color: COLORS.dark },
  done: { fontSize: 11, fontWeight: '800', color: COLORS.blue },
  route: { fontSize: 12, color: COLORS.muted },
});

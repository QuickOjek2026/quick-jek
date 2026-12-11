import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../config';

export default function ChatScreen({ showToast }) {
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Pesan & Bantuan</Text>

      <TouchableOpacity
        style={styles.card}
        onPress={() => showToast('Membuka percakapan dengan Budi Santoso...', 'info')}
      >
        <View style={styles.avatarBlue}>
          <Text style={styles.avatarBlueText}>BS</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.row}>
            <Text style={styles.name}>Budi Santoso (Mitra Driver)</Text>
            <Text style={styles.time}>09:15</Text>
          </View>
          <Text style={styles.msg} numberOfLines={1}>
            Baik kak, saya sudah di depan lobi ya.
          </Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.card}
        onPress={() => showToast('Menghubungkan ke Pusat Bantuan Quick Jek...', 'info')}
      >
        <View style={styles.avatarYellow}>
          <Ionicons name="headset" size={20} color={COLORS.dark} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>Pusat Bantuan Quick Jek</Text>
          <Text style={styles.msg}>Siap membantu kendala perjalanan & paket</Text>
        </View>
      </TouchableOpacity>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarBlue: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBlueText: { color: COLORS.yellow, fontWeight: '800', fontSize: 14 },
  avatarYellow: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 13, fontWeight: '800', color: COLORS.dark },
  time: { fontSize: 10, color: COLORS.mutedLight },
  msg: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
});

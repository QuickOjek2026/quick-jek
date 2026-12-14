import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../config';
import { PassengerApi } from '../services/api';

export default function AccountScreen({
  user,
  token,
  pickupBarcodeEnabled,
  onTogglePickupBarcode,
  onLogout,
  showToast,
}) {
  const [bioEnabled, setBioEnabled] = useState(user.biometric_enabled ?? true);
  const [pwdOpen, setPwdOpen] = useState(false);
  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');

  const initials = (user.name || 'QJ')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const toggleBio = async (val) => {
    setBioEnabled(val);
    try {
      await PassengerApi.toggleBiometric(val, token);
      showToast(val ? 'Biometrik diaktifkan.' : 'Biometrik dinonaktifkan.', 'info');
    } catch (_) {}
  };

  const handleChangePwd = async () => {
    if (!oldPwd || !newPwd || newPwd !== confirmPwd) {
      showToast('Konfirmasi password baru tidak sesuai!', 'warning');
      return;
    }
    try {
      await PassengerApi.changePassword(oldPwd, newPwd, token);
      setOldPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setPwdOpen(false);
      showToast('Password akun berhasil diubah!', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal mengubah password.', 'warning');
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Profil & Keamanan Akun</Text>

      <LinearGradient colors={[COLORS.blue, COLORS.darkBlue]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.phone}>{user.phone || user.email}</Text>
          <View style={styles.memberBadge}>
            <Text style={styles.memberBadgeText}>Penumpang Terverifikasi</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Pickup Security Barcode Toggle */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.rowLeft}>
            <View style={styles.iconBlue}>
              <Ionicons name="barcode-outline" size={20} color={COLORS.blue} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Barcode Keamanan Penjemputan</Text>
              <Text style={[styles.cardSub, pickupBarcodeEnabled && { color: COLORS.blue }]}>
                {pickupBarcodeEnabled ? 'Aktif — driver wajib verifikasi barcode' : 'Nonaktif'}
              </Text>
            </View>
          </View>
          <Switch
            value={pickupBarcodeEnabled}
            onValueChange={onTogglePickupBarcode}
            trackColor={{ false: '#CBD5E1', true: COLORS.blue }}
            thumbColor={COLORS.yellow}
          />
        </View>
      </View>

      {/* Biometric Security Card */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.rowLeft}>
            <View style={styles.iconBlue}>
              <Ionicons name="finger-print" size={20} color={COLORS.blue} />
            </View>
            <View>
              <Text style={styles.cardTitle}>Login & Bayar Biometrik</Text>
              <Text style={[styles.cardSub, bioEnabled && { color: COLORS.blue }]}>
                {bioEnabled ? 'Aktif (Sidik Jari / Face ID)' : 'Nonaktif'}
              </Text>
            </View>
          </View>
          <Switch
            value={bioEnabled}
            onValueChange={toggleBio}
            trackColor={{ false: '#CBD5E1', true: COLORS.blue }}
            thumbColor={COLORS.yellow}
          />
        </View>
      </View>

      {/* Change Password Card */}
      <View style={styles.card}>
        <TouchableOpacity style={styles.rowBetween} onPress={() => setPwdOpen(!pwdOpen)}>
          <View style={styles.rowLeft}>
            <View style={styles.iconAmber}>
              <Ionicons name="key-outline" size={18} color={COLORS.amberText} />
            </View>
            <View>
              <Text style={styles.cardTitle}>Ubah Password Akun</Text>
              <Text style={styles.cardSub}>Perbarui kata sandi secara berkala</Text>
            </View>
          </View>
          <Ionicons name={pwdOpen ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.mutedLight} />
        </TouchableOpacity>

        {pwdOpen && (
          <View style={styles.pwdForm}>
            <View style={styles.fieldGroup}>
              <Text style={styles.inputLabel}>Password Lama</Text>
              <TextInput
                style={styles.input}
                secureTextEntry
                value={oldPwd}
                onChangeText={setOldPwd}
                placeholder="Masukkan password lama Anda"
              />
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.inputLabel}>Password Baru</Text>
              <TextInput
                style={styles.input}
                secureTextEntry
                value={newPwd}
                onChangeText={setNewPwd}
                placeholder="Minimal 6 karakter"
              />
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.inputLabel}>Konfirmasi Password</Text>
              <TextInput
                style={styles.input}
                secureTextEntry
                value={confirmPwd}
                onChangeText={setConfirmPwd}
                placeholder="Ulangi password baru"
              />
            </View>
            <TouchableOpacity style={styles.savePwdBtn} onPress={handleChangePwd}>
              <Text style={styles.savePwdBtnText}>Simpan Password Baru</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Logout */}
      <View style={styles.menuCard}>
        <TouchableOpacity style={styles.menuRow} onPress={onLogout}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="log-out-outline" size={18} color={COLORS.red} />
            <Text style={[styles.menuText, { color: COLORS.red, fontWeight: '800' }]}>Keluar (Logout)</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.red} />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 110, gap: 12 },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.dark },
  profileCard: { borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 54, height: 54, borderRadius: 16, backgroundColor: COLORS.yellow, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '800', color: COLORS.dark },
  name: { fontSize: 15, fontWeight: '800', color: '#FFF' },
  phone: { fontSize: 12, color: '#BFDBFE', marginTop: 2 },
  memberBadge: { alignSelf: 'flex-start', backgroundColor: COLORS.yellow, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, marginTop: 6 },
  memberBadgeText: { fontSize: 10, fontWeight: '800', color: COLORS.dark },
  card: { backgroundColor: '#FFF', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  iconBlue: { width: 38, height: 38, borderRadius: 12, backgroundColor: COLORS.lightBlue, alignItems: 'center', justifyContent: 'center' },
  iconAmber: { width: 38, height: 38, borderRadius: 12, backgroundColor: COLORS.amberBg, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 13, fontWeight: '800', color: COLORS.dark },
  cardSub: { fontSize: 11, color: COLORS.mutedLight, marginTop: 2 },
  pwdForm: { borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 12, gap: 10 },
  fieldGroup: { gap: 4 },
  inputLabel: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, height: 42, fontSize: 12, color: COLORS.dark },
  savePwdBtn: { backgroundColor: COLORS.blue, borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  savePwdBtnText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  menuCard: { backgroundColor: '#FFF', borderRadius: 18, borderWidth: 1, borderColor: COLORS.border },
  menuRow: { padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  menuText: { fontSize: 13, fontWeight: '600', color: COLORS.dark },
});

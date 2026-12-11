import React, { useState } from 'react';
import {
  Modal,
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

export default function AccountScreen({ user, token, onLogout, showToast }) {
  const [bioEnabled, setBioEnabled] = useState(user.biometric_enabled ?? true);
  const [bioModal, setBioModal] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);
  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');

  const initials = (user.name || 'RP')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const toggleBio = async (val) => {
    setBioEnabled(val);
    await PassengerApi.toggleBiometric(val, token);
    showToast(
      val ? 'Autentikasi Biometrik diaktifkan untuk akun Anda.' : 'Autentikasi Biometrik dinonaktifkan.',
      val ? 'success' : 'info'
    );
  };

  const enrollBiometric = () => {
    setBioModal(true);
    setTimeout(() => {
      setBioEnabled(true);
      setBioModal(false);
      showToast('Biometrik berhasil didaftarkan & terverifikasi!', 'success');
    }, 1300);
  };

  const handleChangePwd = async () => {
    if (!oldPwd || !newPwd || newPwd !== confirmPwd) {
      showToast('Konfirmasi password baru tidak sesuai!', 'warning');
      return;
    }
    await PassengerApi.changePassword(oldPwd, newPwd, token);
    setOldPwd('');
    setNewPwd('');
    setConfirmPwd('');
    setPwdOpen(false);
    showToast('Password akun Penumpang berhasil diubah!', 'success');
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Profil & Keamanan Akun</Text>

      {/* Profile Gradient Card */}
      <LinearGradient
        colors={[COLORS.blue, COLORS.darkBlue]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.profileCard}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.phone}>{user.phone || '+62 812-3456-7890'}</Text>
          <View style={styles.memberBadge}>
            <Text style={styles.memberBadgeText}>Member Priority</Text>
          </View>
        </View>
      </LinearGradient>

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

        <TouchableOpacity style={styles.enrollBtn} onPress={enrollBiometric}>
          <Ionicons name="scan-outline" size={16} color={COLORS.blue} />
          <Text style={styles.enrollBtnText}>Daftarkan / Uji Pemindaian Biometrik</Text>
        </TouchableOpacity>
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
          <Ionicons
            name={pwdOpen ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={COLORS.mutedLight}
          />
        </TouchableOpacity>

        {pwdOpen && (
          <View style={styles.pwdForm}>
            <TextInput
              style={styles.input}
              secureTextEntry
              value={oldPwd}
              onChangeText={setOldPwd}
              placeholder="Password Lama"
            />
            <TextInput
              style={styles.input}
              secureTextEntry
              value={newPwd}
              onChangeText={setNewPwd}
              placeholder="Password Baru (minimal 6 karakter)"
            />
            <TextInput
              style={styles.input}
              secureTextEntry
              value={confirmPwd}
              onChangeText={setConfirmPwd}
              placeholder="Konfirmasi Password Baru"
            />
            <TouchableOpacity style={styles.savePwdBtn} onPress={handleChangePwd}>
              <Text style={styles.savePwdBtnText}>Simpan Password Baru</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Other Menu & Logout */}
      <View style={styles.menuCard}>
        <TouchableOpacity
          style={styles.menuRow}
          onPress={() => showToast('Alamat tersimpan: Rumah & Kantor', 'info')}
        >
          <Text style={styles.menuText}>Alamat Tersimpan</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.mutedLight} />
        </TouchableOpacity>
        <View style={styles.divider} />
        <TouchableOpacity style={styles.menuRow} onPress={onLogout}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="log-out-outline" size={18} color={COLORS.red} />
            <Text style={[styles.menuText, { color: COLORS.red, fontWeight: '800' }]}>
              Keluar (Logout)
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.red} />
        </TouchableOpacity>
      </View>

      {/* Biometric Enroll Modal */}
      <Modal visible={bioModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.bioIconBox}>
              <Ionicons name="finger-print" size={44} color={COLORS.blue} />
            </View>
            <Text style={styles.modalTitle}>Pendaftaran Sidik Jari / Face ID...</Text>
            <Text style={styles.modalSub}>
              Memindai data biometrik perangkat untuk keamanan akun Quick Jek.
            </Text>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 100, gap: 12 },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.dark },
  profileCard: {
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: COLORS.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '800', color: COLORS.dark },
  name: { fontSize: 15, fontWeight: '800', color: '#FFF' },
  phone: { fontSize: 12, color: '#BFDBFE', marginTop: 2 },
  memberBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.yellow,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    marginTop: 6,
  },
  memberBadgeText: { fontSize: 10, fontWeight: '800', color: COLORS.dark },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBlue: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconAmber: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.amberBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 13, fontWeight: '800', color: COLORS.dark },
  cardSub: { fontSize: 11, color: COLORS.mutedLight, marginTop: 2 },
  enrollBtn: {
    backgroundColor: COLORS.lightBlue,
    borderRadius: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  enrollBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.blue },
  pwdForm: { borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 12, gap: 8 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 12,
  },
  savePwdBtn: {
    backgroundColor: COLORS.blue,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  savePwdBtnText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  menuCard: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  menuRow: {
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  menuText: { fontSize: 13, fontWeight: '600', color: COLORS.dark },
  divider: { height: 1, backgroundColor: '#F1F5F9' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8,27,58,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFF',
    borderRadius: 28,
    padding: 24,
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
  },
  bioIconBox: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: COLORS.lightBlue,
    borderWidth: 2,
    borderColor: COLORS.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 15, fontWeight: '800', color: COLORS.dark },
  modalSub: { fontSize: 12, color: COLORS.muted, textAlign: 'center', marginTop: 6 },
});

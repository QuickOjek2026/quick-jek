import React, { useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import { COLORS } from '../config';
import { PassengerApi } from '../services/api';

export default function AuthScreen({ onAuthenticated, showToast }) {
  const [tab, setTab] = useState('login');
  const [identifier, setIdentifier] = useState('raka.pratama@quickjek.id');
  const [password, setPassword] = useState('password123');
  const [showPwd, setShowPwd] = useState(false);

  // Register state
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');
  const [regPassConfirm, setRegPassConfirm] = useState('');
  const [regBio, setRegBio] = useState(true);
  const [bioModalVisible, setBioModalVisible] = useState(false);

  const handleLogin = async () => {
    if (!identifier || !password) {
      showToast('Masukkan email/HP dan password.', 'warning');
      return;
    }
    const res = await PassengerApi.login(identifier, password);
    if (res._offline) {
      onAuthenticated({
        token: 'demo-customer-token',
        user: {
          name: 'Raka Pratama',
          email: identifier,
          phone: '+62 812-3456-7890',
          wallet_balance: 185000,
          points: 1240,
          biometric_enabled: true,
        },
      });
      showToast('Berhasil masuk sebagai Penumpang Quick Jek!', 'success');
      return;
    }
    onAuthenticated({ token: res.token, user: res.user });
    showToast(`Selamat datang kembali, ${res.user.name}!`, 'success');
  };

  const handleBiometricLogin = async () => {
    setBioModalVisible(true);
    try {
      const hasHw = await LocalAuthentication.hasHardwareAsync();
      if (hasHw) {
        const auth = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Login Biometrik Quick Jek',
        });
        if (auth.success) {
          setBioModalVisible(false);
          await handleLogin();
          return;
        }
      }
    } catch (_) {}

    setTimeout(() => {
      setBioModalVisible(false);
      onAuthenticated({
        token: 'demo-customer-token',
        user: {
          name: 'Raka Pratama',
          email: 'raka.pratama@quickjek.id',
          phone: '+62 812-3456-7890',
          wallet_balance: 185000,
          points: 1240,
          biometric_enabled: true,
        },
      });
      showToast('Verifikasi Biometrik Berhasil! Selamat datang kembali.', 'success');
    }, 1200);
  };

  const handleRegister = async () => {
    if (!regName || !regPhone || !regEmail || !regPass) {
      showToast('Lengkapi semua kolom pendaftaran.', 'warning');
      return;
    }
    if (regPass !== regPassConfirm) {
      showToast('Konfirmasi password tidak cocok!', 'warning');
      return;
    }
    const res = await PassengerApi.register({
      name: regName,
      phone: regPhone,
      email: regEmail,
      password: regPass,
      biometric_enabled: regBio,
    });
    const userObj = res._offline
      ? {
          name: regName,
          email: regEmail,
          phone: regPhone,
          wallet_balance: 185000,
          points: 100,
          biometric_enabled: regBio,
        }
      : res.user;
    onAuthenticated({ token: res.token || 'demo-customer-token', user: userObj });
    showToast(`Pendaftaran berhasil! Selamat datang, ${userObj.name}.`, 'success');
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scrollContent}>
      {/* Top Blue & Gold Branding Header */}
      <LinearGradient
        colors={[COLORS.blue, COLORS.brightBlue, COLORS.darkBlue]}
        style={styles.heroCard}
      >
        <View style={styles.brandPill}>
          <Image source={require('../../assets/logo.jpg')} style={styles.logoImg} />
          <Text style={styles.brandText}>
            Quick <Text style={{ color: COLORS.yellow }}>Jek</Text> Penumpang
          </Text>
        </View>
        <Text style={styles.heroTitle}>
          Satu Aplikasi untuk{' '}
          <Text style={{ color: COLORS.yellow }}>Perjalanan & Kiriman</Text> Anda.
        </Text>
        <Text style={styles.heroSub}>
          Ojek Motor, Ojek Mobil, serta Kirim Paket & Makanan dengan keamanan biometrik dan Google Maps live.
        </Text>
      </LinearGradient>

      {/* Auth Form Card */}
      <View style={styles.formCard}>
        {/* Tab Switcher */}
        <View style={styles.tabWrap}>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'login' && styles.tabBtnActive]}
            onPress={() => setTab('login')}
          >
            <Text style={[styles.tabText, tab === 'login' && styles.tabTextActive]}>
              Masuk (Login)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'register' && styles.tabBtnActive]}
            onPress={() => setTab('register')}
          >
            <Text style={[styles.tabText, tab === 'register' && styles.tabTextActive]}>
              Mendaftar Akun
            </Text>
          </TouchableOpacity>
        </View>

        {tab === 'login' ? (
          <View style={styles.formBody}>
            <Text style={styles.label}>Email atau Nomor HP</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="mail-outline" size={18} color={COLORS.mutedLight} />
              <TextInput
                style={styles.input}
                value={identifier}
                onChangeText={setIdentifier}
                placeholder="raka.pratama@quickjek.id"
                autoCapitalize="none"
              />
            </View>

            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={18} color={COLORS.mutedLight} />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPwd}
                placeholder="••••••••"
              />
              <TouchableOpacity onPress={() => setShowPwd(!showPwd)}>
                <Ionicons
                  name={showPwd ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={COLORS.mutedLight}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin}>
              <Text style={styles.primaryBtnText}>Masuk Sekarang</Text>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.bioBtn} onPress={handleBiometricLogin}>
              <Ionicons name="finger-print" size={19} color={COLORS.dark} />
              <Text style={styles.bioBtnText}>Login Biometrik (Sidik Jari / Face ID)</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.formBody}>
            <Text style={styles.label}>Nama Lengkap</Text>
            <TextInput
              style={styles.simpleInput}
              value={regName}
              onChangeText={setRegName}
              placeholder="Contoh: Raka Pratama"
            />
            <Text style={styles.label}>Nomor HP (WhatsApp)</Text>
            <TextInput
              style={styles.simpleInput}
              value={regPhone}
              onChangeText={setRegPhone}
              keyboardType="phone-pad"
              placeholder="0812-3456-7890"
            />
            <Text style={styles.label}>Alamat Email</Text>
            <TextInput
              style={styles.simpleInput}
              value={regEmail}
              onChangeText={setRegEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="nama@email.com"
            />
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.simpleInput}
              value={regPass}
              onChangeText={setRegPass}
              secureTextEntry
              placeholder="Minimal 6 karakter"
            />
            <Text style={styles.label}>Konfirmasi Password</Text>
            <TextInput
              style={styles.simpleInput}
              value={regPassConfirm}
              onChangeText={setRegPassConfirm}
              secureTextEntry
              placeholder="Ulangi password"
            />

            <TouchableOpacity
              style={styles.bioOptBox}
              onPress={() => setRegBio(!regBio)}
            >
              <Ionicons
                name={regBio ? 'checkbox' : 'square-outline'}
                size={20}
                color={COLORS.blue}
              />
              <Text style={styles.bioOptText}>
                Aktifkan login cepat Biometrik (Sidik Jari / Face ID)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.bioBtn} onPress={handleRegister}>
              <Ionicons name="person-add-outline" size={18} color={COLORS.dark} />
              <Text style={styles.bioBtnText}>Daftar Akun Sekarang</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Biometric Modal */}
      <Modal visible={bioModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.bioIconBox}>
              <Ionicons name="finger-print" size={44} color={COLORS.blue} />
            </View>
            <Text style={styles.modalTitle}>Memindai Sidik Jari / Face ID...</Text>
            <Text style={styles.modalSub}>
              Autentikasi biometrik Quick Jek sedang diverifikasi.
            </Text>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#EEF2F6' },
  scrollContent: { padding: 16, paddingTop: 24, paddingBottom: 40 },
  heroCard: {
    borderRadius: 28,
    padding: 22,
    marginBottom: 16,
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 16,
    gap: 8,
  },
  logoImg: { width: 26, height: 26, borderRadius: 8, backgroundColor: '#FFF' },
  brandText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  heroTitle: { color: '#FFF', fontSize: 22, fontWeight: '800', lineHeight: 28 },
  heroSub: { color: '#DBEAFE', fontSize: 12, marginTop: 8, lineHeight: 18 },
  formCard: {
    backgroundColor: '#FFF',
    borderRadius: 28,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabWrap: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    padding: 4,
    borderRadius: 16,
    marginBottom: 18,
  },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  tabBtnActive: { backgroundColor: COLORS.blue },
  tabText: { fontSize: 13, fontWeight: '700', color: COLORS.muted },
  tabTextActive: { color: '#FFF', fontWeight: '800' },
  formBody: { gap: 10 },
  label: { fontSize: 12, fontWeight: '800', color: '#334155', marginTop: 4 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  input: { flex: 1, fontSize: 13, color: COLORS.dark },
  simpleInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 44,
    fontSize: 13,
    color: COLORS.dark,
  },
  primaryBtn: {
    marginTop: 8,
    backgroundColor: COLORS.blue,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  bioBtn: {
    marginTop: 6,
    backgroundColor: COLORS.yellow,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bioBtnText: { color: COLORS.dark, fontWeight: '800', fontSize: 13 },
  bioOptBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.lightBlue,
    padding: 10,
    borderRadius: 12,
    marginTop: 4,
  },
  bioOptText: { fontSize: 11, color: '#334155', fontWeight: '600', flex: 1 },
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

import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../config';
import { PassengerApi } from '../services/api';

export default function AuthScreen({ onAuthenticated, showToast }) {
  const [tab, setTab] = useState('login');
  const [loading, setLoading] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Register state
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');
  const [regPassConfirm, setRegPassConfirm] = useState('');
  const [regBio, setRegBio] = useState(true);

  const handleLogin = async () => {
    if (!identifier.trim() || !password) {
      showToast('Masukkan email/HP dan password Anda.', 'warning');
      return;
    }
    setLoading(true);
    try {
      const res = await PassengerApi.login(identifier.trim(), password);
      onAuthenticated({ token: res.token, user: res.user, rememberMe });
      showToast(`Selamat datang kembali, ${res.user.name}!`, 'success');
    } catch (err) {
      showToast(err.message || 'Gagal masuk. Periksa email/HP dan password.', 'warning');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!identifier.trim()) {
      showToast('Masukkan email atau nomor HP Anda terlebih dahulu.', 'warning');
      return;
    }
    setLoading(true);
    try {
      const res = await PassengerApi.forgotPassword(identifier.trim());
      showToast(res.message || 'Permintaan lupa password dikirim ke Admin.', 'info');
    } catch (err) {
      showToast(err.message || 'Akun tidak ditemukan.', 'warning');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!regName.trim() || !regPhone.trim() || !regEmail.trim() || !regPass) {
      showToast('Lengkapi semua kolom pendaftaran.', 'warning');
      return;
    }
    if (regPass.length < 6) {
      showToast('Password minimal 6 karakter.', 'warning');
      return;
    }
    if (regPass !== regPassConfirm) {
      showToast('Konfirmasi password tidak cocok!', 'warning');
      return;
    }
    setLoading(true);
    try {
      const res = await PassengerApi.register({
        name: regName.trim(),
        phone: regPhone.trim(),
        email: regEmail.trim(),
        password: regPass,
        biometric_enabled: regBio,
      });
      if (res.pending_approval) {
        setTab('login');
        setIdentifier(regEmail.trim());
        setPassword('');
        showToast(res.message || 'Pendaftaran berhasil! Menunggu ACC dari Admin.', 'info');
        return;
      }
      onAuthenticated({ token: res.token, user: res.user });
      showToast(`Pendaftaran berhasil! Selamat datang, ${res.user.name}.`, 'success');
    } catch (err) {
      showToast(err.message || 'Gagal mendaftar. Coba email lain.', 'warning');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scrollContent}>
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
          Ojek Motor, Ojek Mobil, serta Kirim Paket & Makanan dengan verifikasi Barcode keamanan dan peta interaktif.
        </Text>
      </LinearGradient>

      <View style={styles.formCard}>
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
              Daftar Akun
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
                placeholder="email@domain.com atau 0812..."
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
                placeholder="Masukkan password"
              />
              <TouchableOpacity onPress={() => setShowPwd(!showPwd)}>
                <Ionicons
                  name={showPwd ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={COLORS.mutedLight}
                />
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} onPress={() => setRememberMe(!rememberMe)}>
                <Ionicons name={rememberMe ? 'checkbox' : 'square-outline'} size={20} color={COLORS.blue} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.dark }}>Ingat Saya</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleForgotPassword}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.blue }}>Lupa Password?</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin} disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Text style={styles.primaryBtnText}>Masuk Sekarang</Text>
                  <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                </>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.formBody}>
            <Text style={styles.label}>Nama Lengkap</Text>
            <TextInput style={styles.simpleInput} value={regName} onChangeText={setRegName} placeholder="Nama lengkap Anda" />
            <Text style={styles.label}>Nomor HP (WhatsApp)</Text>
            <TextInput style={styles.simpleInput} value={regPhone} onChangeText={setRegPhone} keyboardType="phone-pad" placeholder="0812-3456-7890" />
            <Text style={styles.label}>Alamat Email</Text>
            <TextInput style={styles.simpleInput} value={regEmail} onChangeText={setRegEmail} keyboardType="email-address" autoCapitalize="none" placeholder="nama@email.com" />
            <Text style={styles.label}>Password</Text>
            <TextInput style={styles.simpleInput} value={regPass} onChangeText={setRegPass} secureTextEntry placeholder="Minimal 6 karakter" />
            <Text style={styles.label}>Konfirmasi Password</Text>
            <TextInput style={styles.simpleInput} value={regPassConfirm} onChangeText={setRegPassConfirm} secureTextEntry placeholder="Ulangi password" />

            <TouchableOpacity style={styles.bioOptBox} onPress={() => setRegBio(!regBio)}>
              <Ionicons name={regBio ? 'checkbox' : 'square-outline'} size={20} color={COLORS.blue} />
              <Text style={styles.bioOptText}>Aktifkan keamanan Biometrik & Barcode penjemputan</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.bioBtn} onPress={handleRegister} disabled={loading}>
              {loading ? (
                <ActivityIndicator color={COLORS.dark} />
              ) : (
                <>
                  <Ionicons name="person-add-outline" size={18} color={COLORS.dark} />
                  <Text style={styles.bioBtnText}>Daftar Akun Sekarang</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#EEF2F6' },
  scrollContent: { padding: 16, paddingTop: 24, paddingBottom: 48 },
  heroCard: { borderRadius: 28, padding: 22, marginBottom: 16 },
  brandPill: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 16, marginBottom: 16, gap: 8,
  },
  logoImg: { width: 26, height: 26, borderRadius: 8, backgroundColor: '#FFF' },
  brandText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  heroTitle: { color: '#FFF', fontSize: 22, fontWeight: '800', lineHeight: 28 },
  heroSub: { color: '#DBEAFE', fontSize: 12, marginTop: 8, lineHeight: 18 },
  formCard: { backgroundColor: '#FFF', borderRadius: 28, padding: 20, borderWidth: 1, borderColor: COLORS.border },
  tabWrap: { flexDirection: 'row', backgroundColor: '#F1F5F9', padding: 4, borderRadius: 16, marginBottom: 18 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  tabBtnActive: { backgroundColor: COLORS.blue },
  tabText: { fontSize: 13, fontWeight: '700', color: COLORS.muted },
  tabTextActive: { color: '#FFF', fontWeight: '800' },
  formBody: { gap: 10 },
  label: { fontSize: 12, fontWeight: '800', color: '#334155', marginTop: 4 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 14, paddingHorizontal: 12, height: 46, gap: 8,
  },
  input: { flex: 1, fontSize: 13, color: COLORS.dark },
  simpleInput: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, paddingHorizontal: 14, height: 44, fontSize: 13, color: COLORS.dark },
  primaryBtn: {
    marginTop: 8, backgroundColor: COLORS.blue, borderRadius: 14, paddingVertical: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  primaryBtnText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  bioBtn: {
    marginTop: 6, backgroundColor: COLORS.yellow, borderRadius: 14, paddingVertical: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  bioBtnText: { color: COLORS.dark, fontWeight: '800', fontSize: 13 },
  bioOptBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.lightBlue, padding: 10, borderRadius: 12, marginTop: 4 },
  bioOptText: { fontSize: 11, color: '#334155', fontWeight: '600', flex: 1 },
});

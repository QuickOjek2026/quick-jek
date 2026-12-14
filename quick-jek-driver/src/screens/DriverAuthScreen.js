import React, { useEffect, useState } from 'react';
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
import * as ImagePicker from 'expo-image-picker';
import { COLORS } from '../config';
import { DriverApi } from '../services/api';

export default function DriverAuthScreen({ onAuthenticated, showToast }) {
  const [tab, setTab] = useState('login');
  const [loading, setLoading] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Register Driver fields
  const [regName, setRegName] = useState('');
  const [regNik, setRegNik] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regVehicle, setRegVehicle] = useState('Ojek Motor & Paket');
  const [regPlate, setRegPlate] = useState('');
  const [regPass, setRegPass] = useState('');
  const [driverPhoto, setDriverPhoto] = useState(null);
  const [stnkPhoto, setStnkPhoto] = useState(null);
  const [simPhoto, setSimPhoto] = useState(null);
  const [ktpPhoto, setKtpPhoto] = useState(null);
  const [maxPhotoKb, setMaxPhotoKb] = useState(1024);

  useEffect(() => {
    DriverApi.tariffsConfig()
      .then((cfg) => {
        if (cfg?.max_driver_photo_kb) setMaxPhotoKb(Number(cfg.max_driver_photo_kb));
      })
      .catch(() => {});
  }, []);

  const pickDocPhoto = async (setter) => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showToast('Izin akses galeri diperlukan untuk upload foto dokumen.', 'warning');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.35,
        base64: true,
      });
      if (!res.canceled && res.assets && res.assets[0]) {
        const asset = res.assets[0];
        const approxBytes = asset.base64 ? Math.floor((asset.base64.length * 3) / 4) : (asset.fileSize || 0);
        if (approxBytes > maxPhotoKb * 1024) {
          showToast(`Ukuran foto melebihi batas maksimal ${maxPhotoKb} KB (${(maxPhotoKb / 1024).toFixed(1)} MB). Pilih foto lebih kecil.`, 'warning');
          return;
        }
        const mime = asset.mimeType || 'image/jpeg';
        setter({ uri: asset.uri, dataUrl: `data:${mime};base64,${asset.base64}` });
      }
    } catch (_) {
      showToast('Gagal memilih foto.', 'warning');
    }
  };

  const handleLogin = async () => {
    if (!identifier.trim() || !password) {
      showToast('Masukkan email/HP dan password mitra Anda.', 'warning');
      return;
    }
    setLoading(true);
    try {
      const res = await DriverApi.login(identifier.trim(), password);
      onAuthenticated({
        token: res.token,
        user: res.user,
        sessionExpiresAt: res.session_expires_at
          ? new Date(res.session_expires_at).getTime()
          : Date.now() + 3 * 60 * 60 * 1000,
      });
      showToast(`Selamat bertugas, ${res.user.name}! (Sesi aktif 3 jam)`, 'success');
    } catch (err) {
      showToast(err.message || 'Gagal masuk. Periksa email/HP dan password.', 'warning');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!identifier.trim()) {
      showToast('Masukkan email atau nomor HP mitra Anda terlebih dahulu.', 'warning');
      return;
    }
    setLoading(true);
    try {
      const res = await DriverApi.forgotPassword(identifier.trim());
      showToast(res.message || 'Permintaan lupa password dikirim ke Admin.', 'info');
    } catch (err) {
      showToast(err.message || 'Akun mitra tidak ditemukan.', 'warning');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!regName.trim() || !regNik.trim() || !regPhone.trim() || !regEmail.trim() || !regPass) {
      showToast('Lengkapi semua data pendaftaran mitra termasuk NIK.', 'warning');
      return;
    }
    if (!driverPhoto || !stnkPhoto || !simPhoto || !ktpPhoto) {
      showToast('Upload Foto Driver, Foto STNK, Foto SIM, dan Foto KTP terlebih dahulu.', 'warning');
      return;
    }
    if (regPass.length < 6) {
      showToast('Password minimal 6 karakter.', 'warning');
      return;
    }
    setLoading(true);
    try {
      const res = await DriverApi.register({
        name: regName.trim(),
        nik: regNik.trim(),
        phone: regPhone.trim(),
        email: regEmail.trim(),
        password: regPass,
        vehicle_type: regVehicle,
        plate_number: (regPlate || '').toUpperCase(),
        driver_photo: driverPhoto.dataUrl,
        stnk_photo: stnkPhoto.dataUrl,
        sim_photo: simPhoto.dataUrl,
        ktp_photo: ktpPhoto.dataUrl,
      });
      if (res.pending_approval) {
        setTab('login');
        setIdentifier(regEmail.trim());
        setPassword('');
        showToast(res.message || 'Pendaftaran mitra berhasil! Menunggu ACC Admin.', 'info');
        return;
      }
      onAuthenticated({
        token: res.token,
        user: res.user,
        sessionExpiresAt: res.session_expires_at
          ? new Date(res.session_expires_at).getTime()
          : Date.now() + 3 * 60 * 60 * 1000,
      });
      showToast('Pendaftaran berhasil! Menunggu verifikasi Admin sebelum bisa Online.', 'info');
    } catch (err) {
      showToast(err.message || 'Gagal mendaftar mitra.', 'warning');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <LinearGradient colors={[COLORS.darkBlue, COLORS.blue]} style={styles.heroCard}>
        <View style={styles.brandPill}>
          <Image source={require('../../assets/logo.jpg')} style={styles.logoImg} />
          <Text style={styles.brandText}>
            Quick <Text style={{ color: COLORS.yellow }}>Jek</Text> Mitra Driver
          </Text>
        </View>
        <Text style={styles.heroTitle}>
          Raih Penghasilan Maksimal Bersama{' '}
          <Text style={{ color: COLORS.yellow }}>Quick Jek</Text>
        </Text>
        <Text style={styles.heroSub}>
          Order dikirim bergantian berdasarkan jarak terdekat. Demi keamanan, sesi login mitra diperbarui setiap 3 jam.
        </Text>
      </LinearGradient>

      <View style={styles.formCard}>
        <View style={styles.tabWrap}>
          <TouchableOpacity style={[styles.tabBtn, tab === 'login' && styles.tabBtnActive]} onPress={() => setTab('login')}>
            <Text style={[styles.tabText, tab === 'login' && styles.tabTextActive]}>Masuk Mitra</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.tabBtn, tab === 'register' && styles.tabBtnActive]} onPress={() => setTab('register')}>
            <Text style={[styles.tabText, tab === 'register' && styles.tabTextActive]}>Daftar Mitra</Text>
          </TouchableOpacity>
        </View>

        {tab === 'login' ? (
          <View style={{ gap: 10 }}>
            <Text style={styles.label}>Email / Nomor HP Mitra</Text>
            <TextInput style={styles.input} value={identifier} onChangeText={setIdentifier} autoCapitalize="none" placeholder="email@domain.com atau 0813..." placeholderTextColor="#64748B" />
            <Text style={styles.label}>Password</Text>
            <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry placeholder="Masukkan password" placeholderTextColor="#64748B" />
            <TouchableOpacity style={{ alignSelf: 'flex-end' }} onPress={handleForgotPassword}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.blue }}>Lupa Password?</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin} disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Text style={styles.primaryBtnText}>Masuk Aplikasi Driver</Text>
                  <Ionicons name="arrow-forward" size={18} color="#FFF" />
                </>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <Text style={styles.label}>Nama Lengkap</Text>
            <TextInput style={styles.input} value={regName} onChangeText={setRegName} placeholder="Nama lengkap Anda" placeholderTextColor="#64748B" />
            <Text style={styles.label}>NIK (Nomor Induk Kependudukan)</Text>
            <TextInput style={styles.input} value={regNik} onChangeText={setRegNik} keyboardType="number-pad" maxLength={20} placeholder="16 digit NIK sesuai KTP" placeholderTextColor="#64748B" />
            <Text style={styles.label}>Nomor HP (WhatsApp)</Text>
            <TextInput style={styles.input} value={regPhone} onChangeText={setRegPhone} keyboardType="phone-pad" placeholder="0813-xxxx-xxxx" placeholderTextColor="#64748B" />
            <Text style={styles.label}>Alamat Email</Text>
            <TextInput style={styles.input} value={regEmail} onChangeText={setRegEmail} keyboardType="email-address" autoCapitalize="none" placeholder="nama@email.com" placeholderTextColor="#64748B" />

            <View style={styles.vehicleBox}>
              <Text style={styles.vehicleTitle}>Data Kendaraan Mitra Driver</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {['Ojek Motor & Paket', 'Ojek Mobil'].map((vt) => (
                  <TouchableOpacity
                    key={vt}
                    style={[styles.vtBtn, regVehicle === vt && styles.vtBtnActive]}
                    onPress={() => setRegVehicle(vt)}
                  >
                    <Text style={[styles.vtText, regVehicle === vt && { color: COLORS.dark, fontWeight: '800' }]}>{vt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.label}>Plat Nomor</Text>
              <TextInput
                style={[styles.input, { backgroundColor: '#FFF' }]}
                value={regPlate}
                onChangeText={setRegPlate}
                autoCapitalize="characters"
                placeholder="Contoh: W 1234 AB"
                placeholderTextColor="#64748B"
              />
            </View>

            {/* Upload 4 Dokumen Wajib: Foto Driver, STNK, SIM, KTP */}
            <View style={styles.docsBox}>
              <Text style={styles.vehicleTitle}>Upload Foto Dokumen Mitra (Maks. {(maxPhotoKb / 1024).toFixed(1)} MB / foto)</Text>
              <View style={styles.docsGrid}>
                {[
                  { label: 'Foto Driver', state: driverPhoto, setter: setDriverPhoto },
                  { label: 'Foto STNK', state: stnkPhoto, setter: setStnkPhoto },
                  { label: 'Foto SIM', state: simPhoto, setter: setSimPhoto },
                  { label: 'Foto KTP', state: ktpPhoto, setter: setKtpPhoto },
                ].map((doc) => (
                  <TouchableOpacity key={doc.label} style={styles.docCard} onPress={() => pickDocPhoto(doc.setter)}>
                    {doc.state ? (
                      <Image source={{ uri: doc.state.uri }} style={styles.docImg} resizeMode="cover" />
                    ) : (
                      <Ionicons name="camera-outline" size={22} color={COLORS.blue} />
                    )}
                    <Text style={styles.docLabel}>{doc.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <Text style={styles.label}>Password</Text>
            <TextInput style={styles.input} value={regPass} onChangeText={setRegPass} secureTextEntry placeholder="Minimal 6 karakter" placeholderTextColor="#64748B" />

            <TouchableOpacity style={styles.goldBtn} onPress={handleRegister} disabled={loading}>
              {loading ? <ActivityIndicator color={COLORS.dark} /> : <Text style={styles.goldBtnText}>Daftar Mitra Sekarang</Text>}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#EEF2F6' },
  content: { padding: 16, paddingTop: 24, paddingBottom: 48 },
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
  tabWrap: { flexDirection: 'row', backgroundColor: '#F1F5F9', padding: 4, borderRadius: 16, marginBottom: 16 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  tabBtnActive: { backgroundColor: COLORS.blue },
  tabText: { fontSize: 13, fontWeight: '700', color: COLORS.muted },
  tabTextActive: { color: '#FFF', fontWeight: '800' },
  label: { fontSize: 12, fontWeight: '800', color: '#334155' },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, paddingHorizontal: 14, height: 44, fontSize: 13, color: '#000000', backgroundColor: '#FFFFFF' },
  docsBox: { backgroundColor: COLORS.lightBlue, borderWidth: 1, borderColor: '#BFDBFE', borderRadius: 16, padding: 12, gap: 8 },
  docsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  docCard: { width: '48%', backgroundColor: '#FFF', borderRadius: 12, borderWidth: 1, borderColor: '#CBD5E1', padding: 10, alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 82 },
  docImg: { width: '100%', height: 64, borderRadius: 8 },
  docLabel: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  vehicleBox: { backgroundColor: COLORS.amberBg, borderWidth: 1, borderColor: COLORS.yellow, borderRadius: 16, padding: 12, gap: 8 },
  vehicleTitle: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  vtBtn: { flex: 1, backgroundColor: '#FFF', paddingVertical: 8, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#FDE68A' },
  vtBtnActive: { backgroundColor: COLORS.yellow, borderColor: COLORS.yellow },
  vtText: { fontSize: 11, fontWeight: '700', color: COLORS.muted },
  primaryBtn: { marginTop: 8, backgroundColor: COLORS.blue, borderRadius: 14, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryBtnText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  goldBtn: { marginTop: 6, backgroundColor: COLORS.yellow, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  goldBtnText: { color: COLORS.dark, fontWeight: '800', fontSize: 14 },
});

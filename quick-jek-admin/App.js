import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  BackHandler,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { COLORS } from './src/config';
import { AdminApi } from './src/services/api';
import { initQuickJekNotifications, triggerQuickJekAlert } from './src/utils/notify';
import ErrorBoundary from './src/components/ErrorBoundary';

function MainAdminApp() {
  const insets = useSafeAreaInsets();
  const [session, setSession] = useState(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState('acc'); // acc | users | topup | chat | points
  const [data, setData] = useState({
    pending_users: [],
    all_users: [],
    topups: [],
    wallet_transactions: [],
    map_points: [],
    orders: [],
    support_threads: [],
    qr_image: null,
    qr_label: 'QRIS Resmi Quick Jek',
  });
  const [toast, setToast] = useState(null);

  // Proof lightbox
  const [proofModalImg, setProofModalImg] = useState(null);

  // QR Statis form
  const [qrLabel, setQrLabel] = useState('QRIS Resmi Quick Jek');
  const [qrSaving, setQrSaving] = useState(false);

  // Support chat active thread
  const [activeThreadUserId, setActiveThreadUserId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Map point form (single coordinates input)
  const [ptName, setPtName] = useState('');
  const [ptCategory, setPtCategory] = useState('Umum');
  const [ptCoords, setPtCoords] = useState('');
  const [ptDesc, setPtDesc] = useState('');
  const [ptSaving, setPtSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [timeoutMinutes, setTimeoutMinutes] = useState('5');
  const [timeoutSaving, setTimeoutSaving] = useState(false);
  const [appFeeEnabled, setAppFeeEnabled] = useState(false);
  const [appFeeAmount, setAppFeeAmount] = useState('2000');
  const [appFeeSaving, setAppFeeSaving] = useState(false);
  const [noChatMins, setNoChatMins] = useState('5');
  const [maxPhotoKb, setMaxPhotoKb] = useState('1024');
  const [rulesSaving, setRulesSaving] = useState(false);

  // Notification watermark refs
  const lastSeenRef = useRef({
    initialized: false,
    userId: 0,
    topupId: 0,
    msgId: 0,
    orderId: 0,
  });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    initQuickJekNotifications();
  }, []);

  // Android Hardware Back Button handler
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (proofModalImg) {
        setProofModalImg(null);
        return true;
      }
      if (activeThreadUserId) {
        setActiveThreadUserId(null);
        return true;
      }
      if (session && activeTab !== 'acc') {
        setActiveTab('acc');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [session, activeTab, activeThreadUserId, proofModalImg]);

  const fetchOverview = async (tkn = null) => {
    const authToken = tkn || session?.token;
    if (!authToken) return;
    try {
      const res = await AdminApi.overview(authToken);
      setData(res);
      if (res.qr_label && !qrLabel) setQrLabel(res.qr_label);
      if (res.order_offer_timeout_minutes) setTimeoutMinutes(String(res.order_offer_timeout_minutes));
      if (typeof res.app_fee_enabled === 'boolean') setAppFeeEnabled(res.app_fee_enabled);
      if (typeof res.app_fee_amount === 'number') setAppFeeAmount(String(res.app_fee_amount));
      if (typeof res.driver_no_chat_cancel_minutes === 'number') setNoChatMins(String(res.driver_no_chat_cancel_minutes));
      if (typeof res.max_driver_photo_kb === 'number') setMaxPhotoKb(String(res.max_driver_photo_kb));

      const c = res.counters || {};
      const seen = lastSeenRef.current;
      if (!seen.initialized) {
        lastSeenRef.current = {
          initialized: true,
          userId: c.latest_pending_user_id || 0,
          topupId: c.latest_topup_id || 0,
          msgId: c.latest_support_msg_id || 0,
          orderId: c.latest_order_id || 0,
        };
      } else {
        if ((c.latest_support_msg_id || 0) > seen.msgId) {
          seen.msgId = c.latest_support_msg_id;
          triggerQuickJekAlert('Chat Bantuan Baru!', 'Ada pesan baru di Pusat Bantuan Quick Jek.');
        }
        if ((c.latest_topup_id || 0) > seen.topupId) {
          seen.topupId = c.latest_topup_id;
          triggerQuickJekAlert('Pengajuan Top Up Baru!', 'Penumpang mengirim bukti transfer Top Up.');
        }
        if ((c.latest_pending_user_id || 0) > seen.userId) {
          seen.userId = c.latest_pending_user_id;
          triggerQuickJekAlert('Pendaftaran Akun Baru!', 'Ada akun Penumpang/Driver menunggu ACC Admin.');
        }
        if ((c.latest_order_id || 0) > seen.orderId) {
          seen.orderId = c.latest_order_id;
          triggerQuickJekAlert('Pesanan Baru Masuk!', 'Ada order perjalanan baru di Quick Jek.');
        }
      }
    } catch (_) {}
  };

  useEffect(() => {
    if (!session?.token) return;
    fetchOverview(session.token);

    // Lightweight 10s poll (<200 bytes) that pauses when app is backgrounded & only fetches full overview on changes
    const id = setInterval(async () => {
      if (AppState.currentState !== 'active') return;
      try {
        const res = await AdminApi.poll(session.token);
        const c = res?.counters || {};
        const seen = lastSeenRef.current;
        const changed =
          !seen.initialized ||
          (c.latest_support_msg_id || 0) > seen.msgId ||
          (c.latest_topup_id || 0) > seen.topupId ||
          (c.latest_pending_user_id || 0) > seen.userId ||
          (c.latest_order_id || 0) > seen.orderId;
        if (changed) {
          await fetchOverview(session.token);
        }
      } catch (_) {}
    }, 10000);
    return () => clearInterval(id);
  }, [session?.token]);

  const handleLogin = async () => {
    if (!identifier.trim() || !password) {
      showToast('Masukkan email dan password Admin.', 'warning');
      return;
    }
    setLoggingIn(true);
    try {
      const res = await AdminApi.login(identifier.trim(), password);
      lastSeenRef.current.initialized = false;
      setSession({ token: res.token, user: res.user });
      setPassword('');
      await initQuickJekNotifications();
      showToast(`Selamat datang, ${res.user.name}!`, 'success');
    } catch (err) {
      showToast(err.message || 'Login gagal.', 'warning');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (session?.token) {
      try { await AdminApi.logout(session.token); } catch (_) {}
    }
    setSession(null);
    lastSeenRef.current.initialized = false;
  };

  const handleVerifyUser = async (id, action) => {
    try {
      const res = await AdminApi.verifyUser(id, action, session.token);
      showToast(res.message, action === 'approve' ? 'success' : 'info');
      fetchOverview();
    } catch (err) {
      showToast(err.message || 'Gagal memproses akun.', 'warning');
    }
  };

  const handleTopupAction = async (id, approve) => {
    try {
      const res = approve
        ? await AdminApi.approveTopup(id, session.token)
        : await AdminApi.rejectTopup(id, session.token);
      showToast(res.message, approve ? 'success' : 'info');
      fetchOverview();
    } catch (err) {
      showToast(err.message || 'Gagal memproses Top Up.', 'warning');
    }
  };

  const handlePickQr = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showToast('Izin galeri diperlukan untuk upload QR Code.', 'warning');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.5,
        base64: true,
      });
      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        const mime = asset.mimeType || 'image/png';
        setQrSaving(true);
        await AdminApi.updateTopupQr(
          { qr_label: qrLabel, qr_image: `data:${mime};base64,${asset.base64}` },
          session.token
        );
        showToast('QR Code pembayaran statis berhasil diperbarui!', 'success');
        fetchOverview();
      }
    } catch (err) {
      showToast(err.message || 'Gagal upload QR Code.', 'warning');
    } finally {
      setQrSaving(false);
    }
  };

  const handleSendReply = async () => {
    if (!activeThreadUserId || !replyText.trim() || sendingReply) return;
    setSendingReply(true);
    try {
      await AdminApi.replySupportChat(activeThreadUserId, replyText.trim(), session.token);
      setReplyText('');
      await fetchOverview();
    } catch (err) {
      showToast(err.message || 'Gagal mengirim balasan.', 'warning');
    } finally {
      setSendingReply(false);
    }
  };

  const handleAddMapPoint = async () => {
    if (!ptName.trim() || !ptCoords.trim()) {
      showToast('Isi nama titik poin dan koordinat (Lat, Lng).', 'warning');
      return;
    }
    setPtSaving(true);
    try {
      await AdminApi.storeMapPoint(
        { name: ptName.trim(), category: ptCategory, coordinates: ptCoords.trim(), description: ptDesc.trim() || null },
        session.token
      );
      setPtName('');
      setPtCoords('');
      setPtDesc('');
      showToast('Titik poin berhasil ditambahkan!', 'success');
      fetchOverview();
    } catch (err) {
      showToast(err.message || 'Format koordinat tidak valid.', 'warning');
    } finally {
      setPtSaving(false);
    }
  };

  const handleDeleteMapPoint = async (id) => {
    try {
      await AdminApi.deleteMapPoint(id, session.token);
      showToast('Titik poin dihapus.', 'info');
      fetchOverview();
    } catch (err) {
      showToast(err.message || 'Gagal menghapus titik poin.', 'warning');
    }
  };

  const handleSaveTimeout = async () => {
    const mins = parseInt(String(timeoutMinutes).replace(/\D/g, ''), 10);
    if (!mins || mins < 1 || mins > 60) {
      showToast('Masukkan waktu antara 1 hingga 60 menit.', 'warning');
      return;
    }
    setTimeoutSaving(true);
    try {
      const res = await AdminApi.updateOrderTimeout(mins, session.token);
      showToast(res.message || 'Waktu global berhasil disimpan!', 'success');
      fetchOverview();
    } catch (err) {
      showToast(err.message || 'Gagal menyimpan waktu order.', 'warning');
    } finally {
      setTimeoutSaving(false);
    }
  };

  const handleSaveAppFee = async () => {
    const amt = parseInt(String(appFeeAmount).replace(/\D/g, ''), 10) || 0;
    setAppFeeSaving(true);
    try {
      const res = await AdminApi.updateAppFee(appFeeEnabled, amt, session.token);
      showToast(res.message || 'Biaya aplikasi disimpan!', 'success');
      fetchOverview();
    } catch (err) {
      showToast(err.message || 'Gagal menyimpan biaya aplikasi.', 'warning');
    } finally {
      setAppFeeSaving(false);
    }
  };

  const handleSaveRules = async () => {
    setRulesSaving(true);
    try {
      const res = await AdminApi.updateOperationalRules(
        {
          driver_no_chat_cancel_minutes: parseInt(String(noChatMins).replace(/\D/g, ''), 10) || 0,
          max_driver_photo_kb: parseInt(String(maxPhotoKb).replace(/\D/g, ''), 10) || 1024,
        },
        session.token
      );
      showToast(res.message || 'Aturan operasional disimpan!', 'success');
      fetchOverview();
    } catch (err) {
      showToast(err.message || 'Gagal menyimpan aturan.', 'warning');
    } finally {
      setRulesSaving(false);
    }
  };

  const handleToggleUser = async (id) => {
    try {
      const res = await AdminApi.toggleUserActive(id, session.token);
      showToast(res.message, 'info');
      fetchOverview();
    } catch (err) {
      showToast(err.message || 'Gagal mengubah status akun.', 'warning');
    }
  };

  const handleResetUserPwd = async (u) => {
    try {
      const res = await AdminApi.resetUserPassword(u.id, session.token);
      Alert.alert('Password Baru Dibuat', `Akun: ${u.name}\nEmail: ${u.email}\nPassword Baru: ${res.new_password}`);
      fetchOverview();
    } catch (err) {
      showToast(err.message || 'Gagal reset password.', 'warning');
    }
  };

  const handleReplaceDriverDoc = async (userId, field, label) => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showToast('Izin galeri diperlukan.', 'warning');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.4, base64: true });
      if (!res.canceled && res.assets && res.assets[0]) {
        const asset = res.assets[0];
        const mime = asset.mimeType || 'image/jpeg';
        await AdminApi.updateDriverPhotos(userId, { [field]: `data:${mime};base64,${asset.base64}` }, session.token);
        showToast(`Foto ${label} driver berhasil diperbarui!`, 'success');
        fetchOverview();
      }
    } catch (err) {
      showToast(err.message || `Gagal memperbarui foto ${label}.`, 'warning');
    }
  };

  const activeThread = (data.support_threads || []).find((t) => t.user_id === activeThreadUserId);

  if (!session) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <StatusBar style="light" backgroundColor={COLORS.darkBlue} />
        <LinearGradient colors={[COLORS.darkBlue, COLORS.blue]} style={styles.loginRoot}>
          <View style={styles.loginCard}>
            <Image source={require('./assets/logo.jpg')} style={styles.loginLogo} />
            <Text style={styles.loginTitle}>Quick Jek Admin</Text>
            <Text style={styles.loginSub}>Aplikasi Operasional Admin & Notifikasi Real-time</Text>

            <View style={{ width: '100%', gap: 10, marginTop: 18 }}>
              <View>
                <Text style={styles.label}>Email / No. HP Admin</Text>
                <TextInput
                  style={styles.input}
                  value={identifier}
                  onChangeText={setIdentifier}
                  autoCapitalize="none"
                  placeholder="admin@quickjek.id"
                />
              </View>
              <View>
                <Text style={styles.label}>Password</Text>
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  placeholder="Masukkan password"
                />
              </View>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin} disabled={loggingIn}>
                {loggingIn ? <ActivityIndicator color={COLORS.dark} /> : <Text style={styles.primaryBtnText}>Masuk Dashboard Admin</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>
        {toast && (
          <View style={[styles.toast, { bottom: 24 + insets.bottom }]}>
            <Text style={styles.toastText}>{toast.message}</Text>
          </View>
        )}
      </SafeAreaView>
    );
  }

  const pendingTopupsCount = (data.topups || []).filter((t) => t.status === 'pending').length;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar style="light" backgroundColor={COLORS.darkBlue} />

      {/* Header */}
      <LinearGradient colors={[COLORS.darkBlue, COLORS.blue]} style={styles.header}>
        <View style={styles.headerRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Image source={require('./assets/logo.jpg')} style={styles.headerLogo} />
            <View>
              <Text style={styles.headerTitle}>Quick Jek Admin</Text>
              <Text style={styles.headerSub}>{session.user.name} • Notifikasi Aktif</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.logoutChip} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={16} color={COLORS.dark} />
            <Text style={styles.logoutText}>Keluar</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Main Content with Pull-to-Refresh */}
      <ScrollView
        style={styles.body}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 + insets.bottom, gap: 12 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            colors={[COLORS.blue]}
            onRefresh={async () => {
              setRefreshing(true);
              try {
                await fetchOverview();
                showToast('Data Admin diperbarui.', 'info');
              } finally {
                setRefreshing(false);
              }
            }}
          />
        }
      >
        {activeTab === 'acc' && (
          <>
            <Text style={styles.secTitle}>ACC Pendaftaran Akun ({(data.pending_users || []).length})</Text>
            {(data.pending_users || []).length === 0 ? (
              <View style={styles.emptyCard}><Text style={styles.emptyText}>Tidak ada pendaftaran akun yang menunggu ACC.</Text></View>
            ) : (
              data.pending_users.map((u) => (
                <View key={u.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>{u.name}</Text>
                    <View style={[styles.badge, u.role === 'driver' ? { backgroundColor: COLORS.yellow } : { backgroundColor: COLORS.blue }]}>
                      <Text style={[styles.badgeText, u.role === 'driver' ? { color: COLORS.dark } : { color: '#FFF' }]}>
                        {u.role === 'driver' ? 'Driver' : 'Penumpang'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.cardSub}>{u.email} • {u.phone}</Text>
                  {u.role === 'driver' && <Text style={styles.cardSub}>{u.vehicle_type} • Plat: {u.plate_number || '-'}</Text>}
                  {u.role === 'driver' && (u.driver_photo || u.stnk_photo || u.sim_photo || u.ktp_photo) && (
                    <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                      {[
                        { key: 'driver_photo', label: 'Driver' },
                        { key: 'stnk_photo', label: 'STNK' },
                        { key: 'sim_photo', label: 'SIM' },
                        { key: 'ktp_photo', label: 'KTP' },
                      ].map((d) =>
                        u[d.key] ? (
                          <TouchableOpacity key={d.key} onPress={() => setProofModalImg(u[d.key])} style={{ flex: 1, alignItems: 'center' }}>
                            <Image source={{ uri: u[d.key] }} style={{ width: '100%', height: 48, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border }} />
                            <Text style={{ fontSize: 9, fontWeight: '800', color: COLORS.blue, marginTop: 2 }}>{d.label}</Text>
                          </TouchableOpacity>
                        ) : null
                      )}
                    </View>
                  )}
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    <TouchableOpacity style={styles.rejectBtn} onPress={() => handleVerifyUser(u.id, 'reject')}>
                      <Text style={styles.rejectBtnText}>Tolak</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.approveBtn} onPress={() => handleVerifyUser(u.id, 'approve')}>
                      <Text style={styles.approveBtnText}>Setujui (ACC)</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </>
        )}

        {activeTab === 'users' && (
          <>
            <Text style={styles.secTitle}>Kelola Akun Penumpang & Driver ({(data.all_users || []).length})</Text>
            {(data.all_users || []).map((u) => (
              <View key={u.id} style={[styles.card, u.password_reset_requested && { borderColor: COLORS.yellow, borderWidth: 2 }]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{u.name} ★ {Number(u.rating ?? 5).toFixed(1)}</Text>
                  <View style={[styles.badge, u.is_active ? { backgroundColor: '#DCFCE7' } : { backgroundColor: '#FEE2E2' }]}>
                    <Text style={[styles.badgeText, u.is_active ? { color: '#15803D' } : { color: COLORS.red }]}>
                      {u.is_active ? 'Aktif' : 'Nonaktif'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.cardSub}>{u.role.toUpperCase()} • {u.email} • {u.phone}</Text>
                {u.role === 'driver' && (
                  <Text style={styles.cardSub}>NIK: {u.nik || '-'} • Plat: {u.plate_number || '-'}</Text>
                )}
                <Text style={[styles.cardSub, { color: COLORS.blue, fontWeight: '800' }]}>
                  Saldo: Rp {(u.wallet_balance || 0).toLocaleString('id-ID')}
                </Text>
                {u.password_reset_requested && (
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#D97706' }}>⚠ Pengguna meminta reset Lupa Password</Text>
                )}
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                  <TouchableOpacity style={styles.rejectBtn} onPress={() => handleToggleUser(u.id)}>
                    <Text style={styles.rejectBtnText}>{u.is_active ? 'Nonaktifkan' : 'Aktifkan'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.approveBtn} onPress={() => handleResetUserPwd(u)}>
                    <Text style={styles.approveBtnText}>Generate Password</Text>
                  </TouchableOpacity>
                </View>
                {u.role === 'driver' && (
                  <View style={{ gap: 6, marginTop: 8 }}>
                    {(u.driver_photo || u.ktp_photo || u.stnk_photo || u.sim_photo) && (
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        {[
                          { key: 'driver_photo', label: 'Driver' },
                          { key: 'ktp_photo', label: 'KTP' },
                          { key: 'stnk_photo', label: 'STNK' },
                          { key: 'sim_photo', label: 'SIM' },
                        ].map((d) =>
                          u[d.key] ? (
                            <TouchableOpacity key={d.key} onPress={() => setProofModalImg(u[d.key])} style={{ flex: 1, alignItems: 'center' }}>
                              <Image source={{ uri: u[d.key] }} style={{ width: '100%', height: 44, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border }} />
                              <Text style={{ fontSize: 9, fontWeight: '800', color: COLORS.blue }}>{d.label}</Text>
                            </TouchableOpacity>
                          ) : null
                        )}
                      </View>
                    )}
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {[
                        { field: 'driver_photo', label: 'Driver' },
                        { field: 'ktp_photo', label: 'KTP' },
                        { field: 'stnk_photo', label: 'STNK' },
                        { field: 'sim_photo', label: 'SIM' },
                      ].map((btn) => (
                        <TouchableOpacity
                          key={btn.field}
                          style={[styles.delBtn, { width: '48%', alignItems: 'center', backgroundColor: COLORS.lightBlue }]}
                          onPress={() => handleReplaceDriverDoc(u.id, btn.field, btn.label)}
                        >
                          <Text style={{ fontSize: 10, fontWeight: '800', color: COLORS.blue }}>Ubah Foto {btn.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            ))}
          </>
        )}

        {activeTab === 'topup' && (
          <>
            {/* Static QR Upload Card */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>QR Code Pembayaran Statis (Top Up)</Text>
              <Text style={styles.cardSub}>QR Code ini akan ditampilkan ke Penumpang saat melakukan Top Up.</Text>
              <TextInput style={[styles.input, { marginTop: 8 }]} value={qrLabel} onChangeText={setQrLabel} placeholder="Nama Merchant / Rekening" />
              {data.qr_image && (
                <Image source={{ uri: data.qr_image }} style={styles.qrPreview} resizeMode="contain" />
              )}
              <TouchableOpacity style={[styles.approveBtn, { marginTop: 8 }]} onPress={handlePickQr} disabled={qrSaving}>
                {qrSaving ? <ActivityIndicator color="#FFF" /> : <Text style={styles.approveBtnText}>Upload / Ganti Gambar QR Code</Text>}
              </TouchableOpacity>
            </View>

            <Text style={styles.secTitle}>Konfirmasi Top Up ({pendingTopupsCount} Menunggu)</Text>
            {(data.topups || []).length === 0 ? (
              <View style={styles.emptyCard}><Text style={styles.emptyText}>Belum ada pengajuan Top Up.</Text></View>
            ) : (
              data.topups.map((tp) => (
                <View key={tp.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{tp.user_name}</Text>
                      <Text style={styles.amountText}>Rp {(tp.amount || 0).toLocaleString('id-ID')}</Text>
                      {!!tp.note && <Text style={styles.cardSub}>Catatan: {tp.note}</Text>}
                      <Text style={styles.statusText}>Status: {tp.status.toUpperCase()}</Text>
                    </View>
                    {!!tp.proof_image && (
                      <TouchableOpacity onPress={() => setProofModalImg(tp.proof_image)}>
                        <Image source={{ uri: tp.proof_image }} style={styles.proofThumb} />
                        <Text style={{ fontSize: 10, color: COLORS.blue, fontWeight: '700', textAlign: 'center', marginTop: 2 }}>Perbesar</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  {tp.status === 'pending' && (
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                      <TouchableOpacity style={styles.rejectBtn} onPress={() => handleTopupAction(tp.id, false)}>
                        <Text style={styles.rejectBtnText}>Tolak</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.approveBtn} onPress={() => handleTopupAction(tp.id, true)}>
                        <Text style={styles.approveBtnText}>Konfirmasi (ACC)</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))
            )}

            <Text style={[styles.secTitle, { marginTop: 6 }]}>Riwayat Saldo Masuk & Keluar</Text>
            {(data.wallet_transactions || []).length === 0 ? (
              <View style={styles.emptyCard}><Text style={styles.emptyText}>Belum ada mutasi saldo.</Text></View>
            ) : (
              data.wallet_transactions.map((tx) => (
                <View key={tx.id} style={[styles.card, styles.rowBetween]}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.cardTitle}>{tx.user_name} ({tx.user_role})</Text>
                    <Text style={styles.cardSub}>{tx.description}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: tx.type === 'credit' ? '#16A34A' : COLORS.red }}>
                      {tx.type === 'credit' ? '+' : '-'}Rp {(tx.amount || 0).toLocaleString('id-ID')}
                    </Text>
                    <Text style={styles.cardSub}>Saldo: Rp {(tx.balance_after || 0).toLocaleString('id-ID')}</Text>
                  </View>
                </View>
              ))
            )}
          </>
        )}

        {activeTab === 'chat' && (
          activeThread ? (
            <View style={{ gap: 10 }}>
              <TouchableOpacity style={styles.backRow} onPress={() => setActiveThreadUserId(null)}>
                <Ionicons name="arrow-back" size={18} color={COLORS.blue} />
                <Text style={styles.backText}>Kembali ke Daftar Chat ({activeThread.user_name})</Text>
              </TouchableOpacity>

              <View style={styles.card}>
                {(activeThread.messages || []).map((m) => {
                  const isAdmin = m.sender_role === 'admin' || m.sender_role === 'superadmin';
                  return (
                    <View key={m.id} style={{ alignItems: isAdmin ? 'flex-end' : 'flex-start', marginBottom: 8 }}>
                      <View style={[styles.bubble, isAdmin ? styles.bubbleAdmin : styles.bubbleUser]}>
                        <Text style={[styles.bubbleSender, isAdmin ? { color: '#BFDBFE' } : { color: COLORS.blue }]}>{m.sender_name}</Text>
                        <Text style={[styles.bubbleText, isAdmin && { color: '#FFF' }]}>{m.message}</Text>
                      </View>
                    </View>
                  );
                })}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  <TextInput style={[styles.input, { flex: 1 }]} value={replyText} onChangeText={setReplyText} placeholder="Balas pesan..." />
                  <TouchableOpacity style={styles.sendBtn} onPress={handleSendReply} disabled={sendingReply}>
                    {sendingReply ? <ActivityIndicator size="small" color={COLORS.dark} /> : <Ionicons name="send" size={18} color={COLORS.dark} />}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ) : (
            <>
              <Text style={styles.secTitle}>Room Chat Pusat Bantuan ({(data.support_threads || []).length})</Text>
              {(data.support_threads || []).length === 0 ? (
                <View style={styles.emptyCard}><Text style={styles.emptyText}>Belum ada pesan bantuan masuk.</Text></View>
              ) : (
                data.support_threads.map((th) => (
                  <TouchableOpacity key={th.user_id} style={styles.card} onPress={() => setActiveThreadUserId(th.user_id)}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.cardTitle}>{th.user_name}</Text>
                      <Text style={styles.cardSub}>{th.user_role}</Text>
                    </View>
                    <Text style={styles.cardSub} numberOfLines={2}>{th.last_message}</Text>
                  </TouchableOpacity>
                ))
              )}
            </>
          )
        )}

        {activeTab === 'points' && (
          <>
            {/* Global Order Offer Timeout Setting */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Pengaturan Global Waktu Order ke Driver</Text>
              <Text style={styles.cardSub}>Batas waktu driver menerima pesanan sebelum otomatis dialihkan ke driver lain (1–60 menit).</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'center' }}>
                <TextInput
                  style={[styles.input, { width: 84, textAlign: 'center', fontWeight: '800' }]}
                  keyboardType="numeric"
                  value={timeoutMinutes}
                  onChangeText={setTimeoutMinutes}
                />
                <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.dark }}>Menit</Text>
                <TouchableOpacity style={[styles.primaryBtn, { flex: 1, marginTop: 0, paddingVertical: 11 }]} onPress={handleSaveTimeout} disabled={timeoutSaving}>
                  {timeoutSaving ? <ActivityIndicator color={COLORS.dark} /> : <Text style={styles.primaryBtnText}>Simpan Waktu</Text>}
                </TouchableOpacity>
              </View>
            </View>

            {/* Biaya Aplikasi Penumpang (Aktif/Nonaktif) */}
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>Biaya Aplikasi Penumpang</Text>
                  <Text style={styles.cardSub}>Aktifkan atau nonaktifkan biaya aplikasi pada setiap pesanan.</Text>
                </View>
                <Switch
                  value={appFeeEnabled}
                  onValueChange={setAppFeeEnabled}
                  trackColor={{ false: '#CBD5E1', true: COLORS.blue }}
                  thumbColor={COLORS.yellow}
                />
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'center' }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.dark }}>Rp</Text>
                <TextInput
                  style={[styles.input, { flex: 1, fontWeight: '800' }]}
                  keyboardType="numeric"
                  value={appFeeAmount}
                  onChangeText={setAppFeeAmount}
                  placeholder="2000"
                />
                <TouchableOpacity style={[styles.approveBtn, { flex: 1 }]} onPress={handleSaveAppFee} disabled={appFeeSaving}>
                  {appFeeSaving ? <ActivityIndicator color="#FFF" /> : <Text style={styles.approveBtnText}>Simpan Biaya</Text>}
                </TouchableOpacity>
              </View>
            </View>

            {/* #3 & #14: Auto-Cancel Tanpa Chat Awal Driver & Maksimal Foto Driver */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Aturan Global (Auto-Cancel Chat & Maks. Foto Driver)</Text>
              <Text style={styles.label}>Auto-Cancel Tanpa Chat Awal Driver (Menit, 0=Off)</Text>
              <TextInput style={styles.input} keyboardType="numeric" value={noChatMins} onChangeText={setNoChatMins} />
              <Text style={styles.label}>Maksimal Ukuran Foto Pendaftaran Driver (KB, 1024=1MB)</Text>
              <TextInput style={styles.input} keyboardType="numeric" value={maxPhotoKb} onChangeText={setMaxPhotoKb} />
              <TouchableOpacity style={[styles.primaryBtn, { marginTop: 8 }]} onPress={handleSaveRules} disabled={rulesSaving}>
                {rulesSaving ? <ActivityIndicator color={COLORS.dark} /> : <Text style={styles.primaryBtnText}>Simpan Aturan Global</Text>}
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Tambah Titik Poin Peta</Text>
              <Text style={styles.label}>Nama Titik Poin</Text>
              <TextInput style={styles.input} value={ptName} onChangeText={setPtName} placeholder="Cth: Terminal Bunder" />
              <Text style={styles.label}>Koordinat (Latitude, Longitude)</Text>
              <TextInput style={styles.input} value={ptCoords} onChangeText={setPtCoords} placeholder="-6.982413810214561, 112.52537536282325" />
              <Text style={styles.label}>Keterangan (Opsional)</Text>
              <TextInput style={styles.input} value={ptDesc} onChangeText={setPtDesc} placeholder="Patokan area" />
              <TouchableOpacity style={[styles.approveBtn, { marginTop: 8 }]} onPress={handleAddMapPoint} disabled={ptSaving}>
                {ptSaving ? <ActivityIndicator color="#FFF" /> : <Text style={styles.approveBtnText}>+ Simpan Titik Poin</Text>}
              </TouchableOpacity>
            </View>

            <Text style={styles.secTitle}>Daftar Titik Poin ({(data.map_points || []).length})</Text>
            {(data.map_points || []).map((pt) => (
              <View key={pt.id} style={[styles.card, styles.rowBetween]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{pt.name}</Text>
                  <Text style={styles.cardSub}>{pt.latitude}, {pt.longitude}</Text>
                </View>
                <TouchableOpacity style={styles.delBtn} onPress={() => handleDeleteMapPoint(pt.id)}>
                  <Text style={styles.delBtnText}>Hapus</Text>
                </TouchableOpacity>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        {[
          { key: 'acc', label: `ACC (${(data.pending_users || []).length})`, icon: 'person-add' },
          { key: 'users', label: 'Akun', icon: 'people' },
          { key: 'topup', label: `Saldo (${pendingTopupsCount})`, icon: 'wallet' },
          { key: 'chat', label: 'Chat', icon: 'chatbubbles' },
          { key: 'points', label: 'Atur', icon: 'settings' },
        ].map((t) => {
          const active = activeTab === t.key;
          return (
            <TouchableOpacity key={t.key} style={styles.navItem} onPress={() => setActiveTab(t.key)}>
              <Ionicons name={active ? t.icon : `${t.icon}-outline`} size={21} color={active ? COLORS.blue : COLORS.mutedLight} />
              <Text style={[styles.navLabel, active && styles.navLabelActive]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Proof Fullscreen Modal */}
      <Modal visible={Boolean(proofModalImg)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <TouchableOpacity style={{ alignSelf: 'flex-end', marginBottom: 8 }} onPress={() => setProofModalImg(null)}>
              <Ionicons name="close-circle" size={28} color={COLORS.dark} />
            </TouchableOpacity>
            {proofModalImg && <Image source={{ uri: proofModalImg }} style={{ width: '100%', height: 360, borderRadius: 12 }} resizeMode="contain" />}
          </View>
        </View>
      </Modal>

      {toast && (
        <View style={[styles.toast, { bottom: 76 + insets.bottom }]}>
          <Text style={styles.toastText}>{toast.message}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <MainAdminApp />
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.darkBlue },
  loginRoot: { flex: 1, justifyContent: 'center', padding: 20 },
  loginCard: { backgroundColor: '#FFF', borderRadius: 24, padding: 22, alignItems: 'center' },
  loginLogo: { width: 64, height: 64, borderRadius: 18, marginBottom: 10 },
  loginTitle: { fontSize: 18, fontWeight: '800', color: COLORS.dark },
  loginSub: { fontSize: 11, color: COLORS.muted, textAlign: 'center', marginTop: 4 },
  label: { fontSize: 11, fontWeight: '800', color: COLORS.dark, marginTop: 6, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, height: 42, fontSize: 12, backgroundColor: '#FFF', color: COLORS.dark },
  primaryBtn: { backgroundColor: COLORS.yellow, borderRadius: 14, paddingVertical: 13, alignItems: 'center', marginTop: 6 },
  primaryBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.dark },
  header: { paddingHorizontal: 16, paddingVertical: 14 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerLogo: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#FFF' },
  headerTitle: { fontSize: 15, fontWeight: '800', color: '#FFF' },
  headerSub: { fontSize: 10, color: '#DBEAFE' },
  logoutChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.yellow, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  logoutText: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  body: { flex: 1, backgroundColor: COLORS.bg },
  secTitle: { fontSize: 14, fontWeight: '800', color: COLORS.dark },
  card: { backgroundColor: '#FFF', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 4 },
  emptyCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  emptyText: { fontSize: 12, color: COLORS.muted },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 13, fontWeight: '800', color: COLORS.dark },
  cardSub: { fontSize: 11, color: COLORS.muted },
  amountText: { fontSize: 16, fontWeight: '800', color: COLORS.blue, marginTop: 2 },
  statusText: { fontSize: 10, fontWeight: '800', color: COLORS.mutedLight, marginTop: 2 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeText: { fontSize: 10, fontWeight: '800' },
  approveBtn: { flex: 1, backgroundColor: COLORS.blue, borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  approveBtnText: { color: '#FFF', fontWeight: '800', fontSize: 12 },
  rejectBtn: { flex: 1, backgroundColor: '#F1F5F9', borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  rejectBtnText: { color: COLORS.red, fontWeight: '800', fontSize: 12 },
  proofThumb: { width: 68, height: 68, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border },
  qrPreview: { width: 180, height: 180, alignSelf: 'center', marginTop: 8, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backText: { fontSize: 12, fontWeight: '800', color: COLORS.blue },
  bubble: { maxWidth: '82%', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
  bubbleAdmin: { backgroundColor: COLORS.blue },
  bubbleUser: { backgroundColor: '#F1F5F9' },
  bubbleSender: { fontSize: 10, fontWeight: '800', marginBottom: 2 },
  bubbleText: { fontSize: 12, color: COLORS.dark },
  sendBtn: { width: 42, height: 42, borderRadius: 12, backgroundColor: COLORS.yellow, alignItems: 'center', justifyContent: 'center' },
  delBtn: { backgroundColor: COLORS.redBg, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  delBtnText: { color: COLORS.red, fontSize: 11, fontWeight: '800' },
  bottomNav: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: COLORS.border, flexDirection: 'row', paddingTop: 8 },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  navLabel: { fontSize: 10, fontWeight: '700', color: COLORS.mutedLight },
  navLabelActive: { color: COLORS.blue, fontWeight: '800' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(8,27,58,0.75)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#FFF', borderRadius: 20, padding: 14 },
  toast: { position: 'absolute', left: 16, right: 16, backgroundColor: COLORS.darkBlue, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, borderLeftWidth: 4, borderLeftColor: COLORS.yellow, elevation: 8 },
  toastText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
});

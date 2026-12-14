import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../config';
import { DriverApi } from '../services/api';

export default function DriverProfileScreen({
  user,
  token,
  wallet,
  bank,
  onUpdateBank,
  onLogout,
  onCloseAccount,
  showToast,
}) {
  const [bankFormOpen, setBankFormOpen] = useState(false);
  const [bankName, setBankName] = useState(bank.bank);
  const [bankNumber, setBankNumber] = useState(bank.number);
  const [bankHolder, setBankHolder] = useState(bank.holder);

  const [pwdOpen, setPwdOpen] = useState(false);
  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');

  const [closeModal, setCloseModal] = useState(false);
  const [closePwd, setClosePwd] = useState('');

  const saveBank = async () => {
    if (!bankNumber || bankNumber.length < 6) {
      showToast('Masukkan nomor rekening yang valid.', 'warning');
      return;
    }
    await DriverApi.updateBank(
      { bank_name: bankName, bank_account_number: bankNumber, bank_account_holder: bankHolder },
      token
    );
    onUpdateBank({ bank: bankName, number: bankNumber, holder: bankHolder });
    setBankFormOpen(false);
    showToast(`Rekening pencairan diperbarui ke ${bankName} (${bankNumber})!`, 'success');
  };

  const savePwd = async () => {
    if (!oldPwd || !newPwd || newPwd !== confirmPwd) {
      showToast('Konfirmasi password baru tidak sesuai!', 'warning');
      return;
    }
    await DriverApi.changePassword(oldPwd, newPwd, token);
    setOldPwd('');
    setNewPwd('');
    setConfirmPwd('');
    setPwdOpen(false);
    showToast('Password Mitra Driver berhasil diperbarui!', 'success');
  };

  const confirmCloseAccount = async () => {
    if (!closePwd) {
      showToast('Masukkan password untuk konfirmasi penutupan akun.', 'warning');
      return;
    }
    await DriverApi.closeAccount(token);
    setCloseModal(false);
    setClosePwd('');
    onCloseAccount();
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Profil & Pengaturan Mitra</Text>

      {/* Identity Summary */}
      <View style={styles.card}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Nama Mitra</Text>
          <Text style={styles.infoVal}>{user.name}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Layanan Aktif</Text>
          <Text style={[styles.infoVal, { color: COLORS.blue }]}>
            {user.vehicle_type || 'Ojek Motor, Paket & Makanan'}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Plat Nomor</Text>
          <Text style={styles.infoVal}>{user.plate_number || 'B 4829 TYZ'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Status Dokumen</Text>
          <View style={styles.verifiedBadge}>
            <Text style={styles.verifiedText}>Terverifikasi</Text>
          </View>
        </View>
      </View>

      {/* 1. UBAH NOMOR REKENING */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.rowLeft}>
            <View style={styles.iconBlue}>
              <Ionicons name="business-outline" size={18} color={COLORS.blue} />
            </View>
            <View>
              <Text style={styles.cardTitle}>Rekening Pencairan Dana</Text>
              <Text style={styles.bankVal}>
                {bank.bank} • {bank.number}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => setBankFormOpen(!bankFormOpen)}
          >
            <Text style={styles.editBtnText}>Ubah</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.holderText}>
          Atas Nama: <Text style={{ fontWeight: '800', color: COLORS.dark }}>{bank.holder}</Text>
        </Text>

        {bankFormOpen && (
          <View style={styles.subForm}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {['BCA', 'BRI', 'Mandiri', 'BNI'].map((b) => (
                <TouchableOpacity
                  key={b}
                  style={[styles.bankChip, bankName === b && styles.bankChipActive]}
                  onPress={() => setBankName(b)}
                >
                  <Text style={[styles.bankChipText, bankName === b && { color: '#FFF' }]}>
                    {b}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.input}
              value={bankNumber}
              onChangeText={setBankNumber}
              keyboardType="number-pad"
              placeholder="Nomor Rekening Baru"
            />
            <TextInput
              style={styles.input}
              value={bankHolder}
              onChangeText={setBankHolder}
              placeholder="Nama Pemilik Rekening"
            />
            <TouchableOpacity style={styles.saveBtn} onPress={saveBank}>
              <Text style={styles.saveBtnText}>Simpan Rekening Baru</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* 2. UBAH PASSWORD DRIVER */}
      <View style={styles.card}>
        <TouchableOpacity style={styles.rowBetween} onPress={() => setPwdOpen(!pwdOpen)}>
          <View style={styles.rowLeft}>
            <View style={styles.iconAmber}>
              <Ionicons name="key-outline" size={18} color={COLORS.amberText} />
            </View>
            <View>
              <Text style={styles.cardTitle}>Ubah Password Mitra</Text>
              <Text style={styles.subText}>Amankan akun & dompet pendapatan Anda</Text>
            </View>
          </View>
          <Ionicons
            name={pwdOpen ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={COLORS.mutedLight}
          />
        </TouchableOpacity>

        {pwdOpen && (
          <View style={styles.subForm}>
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
            <TouchableOpacity style={styles.saveBtn} onPress={savePwd}>
              <Text style={styles.saveBtnText}>Perbarui Password</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* 3. LOGOUT & TUTUP AKUN MITRA */}
      <View style={styles.menuCard}>
        <TouchableOpacity style={styles.menuRow} onPress={onLogout}>
          <View style={styles.rowLeft}>
            <Ionicons name="log-out-outline" size={18} color={COLORS.blue} />
            <Text style={styles.menuText}>Keluar (Logout)</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.mutedLight} />
        </TouchableOpacity>
        <View style={styles.divider} />
        <TouchableOpacity style={styles.menuRow} onPress={() => setCloseModal(true)}>
          <View style={styles.rowLeft}>
            <Ionicons name="person-remove-outline" size={18} color={COLORS.red} />
            <Text style={[styles.menuText, { color: COLORS.red }]}>
              Tutup Akun Mitra Permanen
            </Text>
          </View>
          <Ionicons name="warning-outline" size={18} color={COLORS.red} />
        </TouchableOpacity>
      </View>

      {/* Close Driver Account Modal */}
      <Modal visible={closeModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Tutup Akun Mitra Driver</Text>
            <Text style={styles.modalDesc}>
              Sisa saldo dompet mitra (Rp {wallet.toLocaleString('id-ID')}) akan otomatis ditransfer ke rekening {bank.bank} ({bank.number}) maksimal 1x24 jam sebelum akun dinonaktifkan.
            </Text>
            <TextInput
              style={[styles.input, { width: '100%', marginTop: 12 }]}
              secureTextEntry
              value={closePwd}
              onChangeText={setClosePwd}
              placeholder="Masukkan password untuk konfirmasi"
            />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, width: '100%' }}>
              <TouchableOpacity
                style={styles.cancelModalBtn}
                onPress={() => setCloseModal(false)}
              >
                <Text style={styles.cancelModalText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.dangerModalBtn}
                onPress={confirmCloseAccount}
              >
                <Text style={styles.dangerModalText}>Ya, Tutup Akun</Text>
              </TouchableOpacity>
            </View>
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
  card: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoLabel: { fontSize: 12, color: COLORS.mutedLight },
  infoVal: { fontSize: 12, fontWeight: '800', color: COLORS.dark },
  verifiedBadge: { backgroundColor: COLORS.lightBlue, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  verifiedText: { fontSize: 11, fontWeight: '800', color: COLORS.blue },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBlue: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconAmber: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.amberBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 13, fontWeight: '800', color: COLORS.dark },
  bankVal: { fontSize: 11, fontWeight: '800', color: COLORS.blue, marginTop: 1 },
  subText: { fontSize: 11, color: COLORS.mutedLight, marginTop: 1 },
  editBtn: { backgroundColor: COLORS.yellow, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  editBtnText: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  holderText: { fontSize: 11, color: COLORS.muted },
  subForm: { borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 10, gap: 10 },
  fieldGroup: { gap: 4 },
  inputLabel: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  bankChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  bankChipActive: { backgroundColor: COLORS.blue },
  bankChipText: { fontSize: 11, fontWeight: '800', color: COLORS.muted },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 12,
  },
  saveBtn: { backgroundColor: COLORS.blue, borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  saveBtnText: { color: '#FFF', fontWeight: '800', fontSize: 12 },
  menuCard: { backgroundColor: '#FFF', borderRadius: 18, borderWidth: 1, borderColor: COLORS.border },
  menuRow: { padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  menuText: { fontSize: 13, fontWeight: '800', color: COLORS.dark },
  divider: { height: 1, backgroundColor: '#F1F5F9' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8,27,58,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#FFF', borderRadius: 24, padding: 20, width: '100%', maxWidth: 340 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: COLORS.dark },
  modalDesc: { fontSize: 12, color: COLORS.muted, marginTop: 8, lineHeight: 18 },
  cancelModalBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelModalText: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  dangerModalBtn: {
    flex: 1,
    backgroundColor: COLORS.red,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  dangerModalText: { fontSize: 12, fontWeight: '800', color: '#FFF' },
});

import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../config';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || String(error) };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.box}>
          <Text style={styles.title}>Terjadi Kendala Tampilan</Text>
          <Text style={styles.msg}>{this.state.errorMessage}</Text>
          <TouchableOpacity
            style={styles.btn}
            onPress={() => this.setState({ hasError: false, errorMessage: '' })}
          >
            <Text style={styles.btnText}>Muat Ulang</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  box: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.dark },
  msg: { fontSize: 12, color: COLORS.muted, textAlign: 'center', marginTop: 8 },
  btn: { marginTop: 16, backgroundColor: COLORS.blue, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 14 },
  btnText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
});

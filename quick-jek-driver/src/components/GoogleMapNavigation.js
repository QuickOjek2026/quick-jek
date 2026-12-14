import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { COLORS, GOOGLE_MAPS_API_KEY } from '../config';

function loadMapsModule() {
  if (Platform.OS === 'web') return null;
  try {
    return require('react-native-maps');
  } catch (e) {
    return null;
  }
}

export default function GoogleMapNavigation({
  origin = { latitude: -6.1950, longitude: 106.8200, title: 'Titik Jemput' },
  destination = { latitude: -6.2442, longitude: 106.7981, title: 'Tujuan Antar' },
  height = 175,
}) {
  if (Platform.OS === 'web') {
    const embedUrl = `https://www.google.com/maps/embed/v1/directions?key=${GOOGLE_MAPS_API_KEY}&origin=${origin.latitude},${origin.longitude}&destination=${destination.latitude},${destination.longitude}&mode=driving`;
    return (
      <View style={[styles.container, { height }]}>
        <iframe
          title="Quick Jek Driver Navigation Map"
          src={embedUrl}
          style={{ width: '100%', height: '100%', border: 0 }}
          loading="lazy"
          allowFullScreen
        />
      </View>
    );
  }

  const Maps = loadMapsModule();
  const MapView = Maps?.default;
  const Marker = Maps?.Marker;
  const Polyline = Maps?.Polyline;
  const PROVIDER_GOOGLE = Maps?.PROVIDER_GOOGLE;

  if (!MapView) {
    return (
      <View style={[styles.container, styles.fallback, { height }]}>
        <Text style={styles.fallbackText}>Belok kanan 300m ke lokasi (Google Maps)</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { height }]}>
      <MapView
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFillObject}
        initialRegion={{
          latitude: (origin.latitude + destination.latitude) / 2,
          longitude: (origin.longitude + destination.longitude) / 2,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        {Marker && <Marker coordinate={origin} title={origin.title} pinColor={COLORS.blue} />}
        {Marker && <Marker coordinate={destination} title={destination.title} pinColor={COLORS.yellow} />}
        {Polyline && (
          <Polyline coordinates={[origin, destination]} strokeColor={COLORS.blue} strokeWidth={4} />
        )}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: COLORS.lightBlue,
  },
  fallback: { alignItems: 'center', justifyContent: 'center', padding: 14 },
  fallbackText: { fontSize: 12, fontWeight: '700', color: COLORS.blue },
});

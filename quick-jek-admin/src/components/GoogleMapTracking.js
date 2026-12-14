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

export default function GoogleMapTracking({
  pickup = { latitude: -6.2088, longitude: 106.8229, title: 'Titik Jemput' },
  dropoff = { latitude: -6.2241, longitude: 106.8358, title: 'Tujuan Antar' },
  driver = { latitude: -6.2155, longitude: 106.8285, title: 'Budi Santoso (Driver)' },
  height = 190,
}) {
  if (Platform.OS === 'web') {
    const embedUrl = `https://www.google.com/maps/embed/v1/directions?key=${GOOGLE_MAPS_API_KEY}&origin=${pickup.latitude},${pickup.longitude}&destination=${dropoff.latitude},${dropoff.longitude}&mode=driving`;
    return (
      <View style={[styles.container, { height }]}>
        <iframe
          title="Quick Jek Live Google Map"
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
        <Text style={styles.fallbackTitle}>Google Maps Live Tracking</Text>
        <Text style={styles.fallbackSub}>
          Jemput ({pickup.latitude.toFixed(4)}, {pickup.longitude.toFixed(4)}) → Tujuan ({dropoff.latitude.toFixed(4)}, {dropoff.longitude.toFixed(4)})
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { height }]}>
      <MapView
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFillObject}
        initialRegion={{
          latitude: (pickup.latitude + dropoff.latitude) / 2,
          longitude: (pickup.longitude + dropoff.longitude) / 2,
          latitudeDelta: 0.035,
          longitudeDelta: 0.035,
        }}
      >
        {Marker && <Marker coordinate={pickup} title={pickup.title} pinColor={COLORS.blue} />}
        {Marker && <Marker coordinate={dropoff} title={dropoff.title} pinColor={COLORS.yellow} />}
        {Marker && driver && (
          <Marker coordinate={driver} title={driver.title} pinColor="#081B3A" />
        )}
        {Polyline && (
          <Polyline
            coordinates={[pickup, driver || pickup, dropoff]}
            strokeColor={COLORS.blue}
            strokeWidth={4}
          />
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
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  fallbackTitle: {
    fontWeight: '800',
    fontSize: 13,
    color: COLORS.blue,
  },
  fallbackSub: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
    textAlign: 'center',
  },
});

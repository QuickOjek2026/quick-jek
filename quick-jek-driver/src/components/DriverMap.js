import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { COLORS } from '../config';

export default function DriverMap({
  origin = { latitude: -7.1568, longitude: 112.6555 },
  destination = { latitude: -7.1715, longitude: 112.6155 },
  height = 190,
}) {
  const html = useMemo(() => {
    const oLat = Number(origin.latitude) || -7.1568;
    const oLng = Number(origin.longitude) || 112.6555;
    const dLat = Number(destination.latitude) || -7.1715;
    const dLng = Number(destination.longitude) || 112.6155;

    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { margin:0; padding:0; width:100%; height:100%; background:#EBF3FF; }
    .pin { font-family:sans-serif; font-size:10px; font-weight:800; padding:2px 6px; border-radius:8px; white-space:nowrap; }
    .p1 { background:#0057D9; color:#FFF; border:2px solid #FFF; }
    .p2 { background:#FFC700; color:#0F172A; border:2px solid #081B3A; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const map = L.map('map', { zoomControl: false }).setView([${(oLat + dLat) / 2}, ${(oLng + dLng) / 2}], 13);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { maxZoom: 19 }).addTo(map);
    L.marker([${oLat}, ${oLng}], { icon: L.divIcon({ className:'', html:'<div class="pin p1">Jemput</div>', iconSize:[56,22], iconAnchor:[28,11] }) }).addTo(map);
    L.marker([${dLat}, ${dLng}], { icon: L.divIcon({ className:'', html:'<div class="pin p2">Tujuan</div>', iconSize:[56,22], iconAnchor:[28,11] }) }).addTo(map);
    fetch('https://router.project-osrm.org/route/v1/driving/${oLng},${oLat};${dLng},${dLat}?overview=full&geometries=geojson')
      .then(r => r.json())
      .then(d => {
        if (d.routes && d.routes[0]) {
          const line = L.polyline(d.routes[0].geometry.coordinates.map(c => [c[1], c[0]]), { color: '#0057D9', weight: 4 }).addTo(map);
          map.fitBounds(line.getBounds(), { padding: [24, 24] });
        }
      }).catch(() => {
        const line = L.polyline([[${oLat}, ${oLng}], [${dLat}, ${dLng}]], { color: '#0057D9', weight: 3, dashArray: '6,6' }).addTo(map);
        map.fitBounds(line.getBounds(), { padding: [24, 24] });
      });
  </script>
</body>
</html>`;
  }, [origin.latitude, origin.longitude, destination.latitude, destination.longitude]);

  return (
    <View style={[styles.container, { height }]}>
      <WebView source={{ html }} style={{ flex: 1 }} javaScriptEnabled domStorageEnabled originWhitelist={['*']} />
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
});

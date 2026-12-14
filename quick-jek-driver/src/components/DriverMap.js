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
    .p2 { background:#FFC700; color:#0F172A; border:2px solid #081B3A; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const map = L.map('map', { zoomControl: true, dragging: true, touchZoom: true }).setView([${(oLat + dLat) / 2}, ${(oLng + dLng) / 2}], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(map);
    const pickupSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="42" height="58" viewBox="0 0 64 90">'
      + '<rect x="29" y="54" width="6" height="34" rx="3" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>'
      + '<circle cx="32" cy="30" r="28" fill="#FF6B1A" stroke="#FFFFFF" stroke-width="2.5"/>'
      + '<text x="32" y="27" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-weight="800" font-size="13">Pick up</text>'
      + '<text x="32" y="42" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-weight="800" font-size="13">point</text>'
      + '</svg>';
    const dropoffSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="42" height="58" viewBox="0 0 64 90">'
      + '<rect x="29" y="54" width="6" height="34" rx="3" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>'
      + '<circle cx="32" cy="30" r="28" fill="#16A34A" stroke="#FFFFFF" stroke-width="2.5"/>'
      + '<text x="32" y="34" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-weight="800" font-size="13">Tujuan</text>'
      + '</svg>';
    L.marker([${oLat}, ${oLng}], { icon: L.divIcon({ className:'', html: pickupSvg, iconSize:[42,58], iconAnchor:[21,56] }) }).addTo(map);
    L.marker([${dLat}, ${dLng}], { icon: L.divIcon({ className:'', html: dropoffSvg, iconSize:[42,58], iconAnchor:[21,56] }) }).addTo(map);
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

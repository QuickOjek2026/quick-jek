import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { COLORS } from '../config';

/**
 * Interactive Leaflet + CartoDB Voyager Map (100% Free, Zero Watermark)
 * Supports draggable Pickup (Blue) & Dropoff (Yellow) markers + OSRM road route + Live Driver marker.
 */
export default function InteractiveMap({
  pickup = { latitude: -7.1568, longitude: 112.6555 },
  dropoff = { latitude: -7.1715, longitude: 112.6155 },
  driver = null,
  draggable = true,
  height = 220,
  onLocationChange,
  onRouteCalculated,
}) {
  const html = useMemo(() => {
    const pLat = Number(pickup.latitude) || -7.1568;
    const pLng = Number(pickup.longitude) || 112.6555;
    const dLat = Number(dropoff.latitude) || -7.1715;
    const dLng = Number(dropoff.longitude) || 112.6155;
    const drvLat = driver?.latitude ? Number(driver.latitude) : null;
    const drvLng = driver?.longitude ? Number(driver.longitude) : null;

    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { margin:0; padding:0; width:100%; height:100%; background:#EBF3FF; }
    .pin-label { font-family: sans-serif; font-size: 10px; font-weight: 800; padding: 2px 6px; border-radius: 8px; white-space: nowrap; box-shadow: 0 2px 6px rgba(0,0,0,0.2); }
    .pin-pickup { background: #0057D9; color: #FFFFFF; border: 2px solid #FFFFFF; }
    .pin-dropoff { background: #FFC700; color: #0F172A; border: 2px solid #081B3A; }
    .pin-driver { background: #081B3A; color: #FFC700; border: 2px solid #FFC700; }
    .hint { position: absolute; bottom: 8px; left: 8px; right: 8px; z-index: 999; background: rgba(8,27,58,0.86); color: #FFF; font-family: sans-serif; font-size: 10px; font-weight: 700; padding: 5px 10px; border-radius: 10px; text-align: center; pointer-events: none; }
  </style>
</head>
<body>
  <div id="map"></div>
  ${draggable ? '<div class="hint">Geser pin Biru (Jemput) atau Kuning (Tujuan) di peta</div>' : ''}
  <script>
    const map = L.map('map', { zoomControl: false }).setView([${(pLat + dLat) / 2}, ${(pLng + dLng) / 2}], 13);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      maxZoom: 19,
      attribution: '&copy; OSM &copy; CARTO'
    }).addTo(map);

    const pickupIcon = L.divIcon({ className: '', html: '<div class="pin-label pin-pickup">● Jemput</div>', iconSize: [64, 24], iconAnchor: [32, 12] });
    const dropoffIcon = L.divIcon({ className: '', html: '<div class="pin-label pin-dropoff">● Tujuan</div>', iconSize: [64, 24], iconAnchor: [32, 12] });
    const driverIcon = L.divIcon({ className: '', html: '<div class="pin-label pin-driver">★ Driver</div>', iconSize: [64, 24], iconAnchor: [32, 12] });

    const pickupMarker = L.marker([${pLat}, ${pLng}], { icon: pickupIcon, draggable: ${draggable ? 'true' : 'false'} }).addTo(map);
    const dropoffMarker = L.marker([${dLat}, ${dLng}], { icon: dropoffIcon, draggable: ${draggable ? 'true' : 'false'} }).addTo(map);
    ${drvLat && drvLng ? `L.marker([${drvLat}, ${drvLng}], { icon: driverIcon }).addTo(map);` : ''}

    let routeLine = null;

    function postMsg(obj) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(obj));
      }
    }

    async function updateRoute() {
      const p = pickupMarker.getLatLng();
      const d = dropoffMarker.getLatLng();
      try {
        const res = await fetch('https://router.project-osrm.org/route/v1/driving/' + p.lng + ',' + p.lat + ';' + d.lng + ',' + d.lat + '?overview=full&geometries=geojson');
        const data = await res.json();
        if (data.routes && data.routes.length > 0) {
          const r = data.routes[0];
          const coords = r.geometry.coordinates.map(c => [c[1], c[0]]);
          if (routeLine) map.removeLayer(routeLine);
          routeLine = L.polyline(coords, { color: '#0057D9', weight: 4 }).addTo(map);
          map.fitBounds(routeLine.getBounds(), { padding: [28, 28] });
          postMsg({
            type: 'route',
            distanceKm: Math.max(0.5, Number((r.distance / 1000).toFixed(1))),
            durationMin: Math.max(3, Math.round(r.duration / 60)),
          });
          return;
        }
      } catch (e) {}
      if (routeLine) map.removeLayer(routeLine);
      routeLine = L.polyline([[p.lat, p.lng], [d.lat, d.lng]], { color: '#0057D9', weight: 3, dashArray: '6,6' }).addTo(map);
      map.fitBounds(routeLine.getBounds(), { padding: [28, 28] });
    }

    async function reverseGeocode(target, lat, lng) {
      let label = lat.toFixed(5) + ', ' + lng.toFixed(5);
      try {
        const res = await fetch('https://photon.komoot.io/reverse?lon=' + lng + '&lat=' + lat);
        const data = await res.json();
        if (data.features && data.features.length > 0) {
          const props = data.features[0].properties || {};
          label = [props.name, props.street, props.city || props.county].filter(Boolean).join(', ') || label;
        }
      } catch (e) {}
      postMsg({ type: 'pinMoved', target, lat, lng, address: label });
    }

    pickupMarker.on('dragend', () => {
      const pos = pickupMarker.getLatLng();
      reverseGeocode('pickup', pos.lat, pos.lng);
      updateRoute();
    });

    dropoffMarker.on('dragend', () => {
      const pos = dropoffMarker.getLatLng();
      reverseGeocode('dropoff', pos.lat, pos.lng);
      updateRoute();
    });

    updateRoute();
  </script>
</body>
</html>`;
  }, [
    pickup.latitude,
    pickup.longitude,
    dropoff.latitude,
    dropoff.longitude,
    driver?.latitude,
    driver?.longitude,
    draggable,
  ]);

  return (
    <View style={[styles.container, { height }]}>
      <WebView
        source={{ html }}
        style={{ flex: 1 }}
        javaScriptEnabled
        domStorageEnabled
        originWhitelist={['*']}
        onMessage={(event) => {
          try {
            const msg = JSON.parse(event.nativeEvent.data);
            if (msg.type === 'pinMoved' && onLocationChange) {
              onLocationChange(msg.target, {
                latitude: msg.lat,
                longitude: msg.lng,
                address: msg.address,
              });
            } else if (msg.type === 'route' && onRouteCalculated) {
              onRouteCalculated(msg.distanceKm, msg.durationMin);
            }
          } catch (_) {}
        }}
      />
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

import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { COLORS } from '../config';

/**
 * Interactive OpenStreetMap + Leaflet Map (100% Free, Zero API Key)
 * - Pickup marker uses custom orange round "Pick up point" sign on white pole (draggable)
 * - Dropoff starts empty when dropoff === null; tapping the map places a draggable Dropoff marker
 */
export default function InteractiveMap({
  pickup = { latitude: -7.1568, longitude: 112.6555 },
  dropoff = null,
  driver = null,
  mapPoints = [],
  draggable = true,
  height = 225,
  onLocationChange,
  onRouteCalculated,
}) {
  const mapPointsJson = JSON.stringify(
    (mapPoints || []).map((pt) => ({
      id: pt.id,
      name: pt.name,
      category: pt.category || 'Umum',
      lat: Number(pt.latitude ?? pt.lat),
      lng: Number(pt.longitude ?? pt.lng),
    }))
  );

  const html = useMemo(() => {
    const pLat = Number(pickup?.latitude) || -7.1568;
    const pLng = Number(pickup?.longitude) || 112.6555;
    const hasDropoff = Boolean(dropoff && dropoff.latitude && dropoff.longitude);
    const dLat = hasDropoff ? Number(dropoff.latitude) : null;
    const dLng = hasDropoff ? Number(dropoff.longitude) : null;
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
    .pin-label { font-family: sans-serif; font-size: 10px; font-weight: 800; padding: 3px 8px; border-radius: 10px; white-space: nowrap; box-shadow: 0 2px 6px rgba(0,0,0,0.22); }
    .pin-driver { background: #081B3A; color: #FFC700; border: 2px solid #FFC700; }
    .hint { position: absolute; bottom: 8px; left: 8px; right: 8px; z-index: 999; background: rgba(8,27,58,0.86); color: #FFF; font-family: sans-serif; font-size: 10px; font-weight: 700; padding: 5px 10px; border-radius: 10px; text-align: center; pointer-events: none; }
  </style>
</head>
<body>
  <div id="map"></div>
  ${draggable ? '<div class="hint">Geser peta bebas • Geser pin oranye/hijau atau ketuk peta untuk Tujuan</div>' : ''}
  <script>
    const map = L.map('map', { zoomControl: true, dragging: true, touchZoom: true, scrollWheelZoom: true }).setView([${pLat}, ${pLng}], 15);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    const pickupSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="44" height="60" viewBox="0 0 64 90">'
      + '<rect x="29" y="54" width="6" height="34" rx="3" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>'
      + '<circle cx="32" cy="30" r="28" fill="#FF6B1A" stroke="#FFFFFF" stroke-width="2.5"/>'
      + '<text x="32" y="27" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-weight="800" font-size="13">Pick up</text>'
      + '<text x="32" y="42" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-weight="800" font-size="13">point</text>'
      + '</svg>';

    const dropoffSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="44" height="60" viewBox="0 0 64 90">'
      + '<rect x="29" y="54" width="6" height="34" rx="3" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>'
      + '<circle cx="32" cy="30" r="28" fill="#16A34A" stroke="#FFFFFF" stroke-width="2.5"/>'
      + '<text x="32" y="34" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-weight="800" font-size="13">Tujuan</text>'
      + '</svg>';

    const pickupIcon = L.divIcon({ className: '', html: pickupSvg, iconSize: [44, 60], iconAnchor: [22, 58] });
    const dropoffIcon = L.divIcon({ className: '', html: dropoffSvg, iconSize: [44, 60], iconAnchor: [22, 58] });
    const driverIcon = L.divIcon({ className: '', html: '<div class="pin-label pin-driver">★ Driver</div>', iconSize: [68, 24], iconAnchor: [34, 12] });

    const pickupMarker = L.marker([${pLat}, ${pLng}], { icon: pickupIcon, draggable: ${draggable ? 'true' : 'false'} }).addTo(map);
    let dropoffMarker = ${hasDropoff ? `L.marker([${dLat}, ${dLng}], { icon: dropoffIcon, draggable: ${draggable ? 'true' : 'false'} }).addTo(map)` : 'null'};
    ${drvLat && drvLng ? `L.marker([${drvLat}, ${drvLng}], { icon: driverIcon }).addTo(map);` : ''}

    const adminPoints = ${mapPointsJson};
    adminPoints.forEach((pt) => {
      if (!isNaN(pt.lat) && !isNaN(pt.lng)) {
        const poi = L.circleMarker([pt.lat, pt.lng], {
          radius: 7, fillColor: '#0057D9', color: '#FFC700', weight: 2.5, fillOpacity: 0.95
        }).addTo(map);
        poi.bindTooltip(pt.name, { direction: 'top', offset: [0, -6] });
        if (${draggable ? 'true' : 'false'}) {
          poi.on('click', (e) => {
            L.DomEvent.stopPropagation(e);
            if (!dropoffMarker) {
              dropoffMarker = L.marker([pt.lat, pt.lng], { icon: dropoffIcon, draggable: true }).addTo(map);
              bindDropoffEvents(dropoffMarker);
            } else {
              dropoffMarker.setLatLng([pt.lat, pt.lng]);
            }
            postMsg({ type: 'pinMoved', target: 'dropoff', lat: pt.lat, lng: pt.lng, address: pt.name });
            updateRoute();
          });
        }
      }
    });

    let routeLine = null;

    function postMsg(obj) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(obj));
      }
    }

    async function updateRoute() {
      if (!dropoffMarker) return;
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
          map.fitBounds(routeLine.getBounds(), { padding: [30, 30] });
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
      map.fitBounds(routeLine.getBounds(), { padding: [30, 30] });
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

    function bindDropoffEvents(m) {
      m.on('dragend', () => {
        const pos = m.getLatLng();
        reverseGeocode('dropoff', pos.lat, pos.lng);
        updateRoute();
      });
    }

    if (dropoffMarker) {
      bindDropoffEvents(dropoffMarker);
      updateRoute();
    }

    pickupMarker.on('dragend', () => {
      const pos = pickupMarker.getLatLng();
      reverseGeocode('pickup', pos.lat, pos.lng);
      updateRoute();
    });

    if (${draggable ? 'true' : 'false'}) {
      map.on('click', (e) => {
        const { lat, lng } = e.latlng;
        if (!dropoffMarker) {
          dropoffMarker = L.marker([lat, lng], { icon: dropoffIcon, draggable: true }).addTo(map);
          bindDropoffEvents(dropoffMarker);
        } else {
          dropoffMarker.setLatLng([lat, lng]);
        }
        reverseGeocode('dropoff', lat, lng);
        updateRoute();
      });
    }
  </script>
</body>
</html>`;
  }, [
    pickup?.latitude,
    pickup?.longitude,
    dropoff?.latitude,
    dropoff?.longitude,
    driver?.latitude,
    driver?.longitude,
    draggable,
    mapPointsJson,
  ]);

  return (
    <View style={[styles.container, { height }]}>
      <WebView
        source={{ html }}
        style={{ flex: 1 }}
        javaScriptEnabled
        domStorageEnabled
        nestedScrollEnabled
        scrollEnabled={false}
        overScrollMode="never"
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

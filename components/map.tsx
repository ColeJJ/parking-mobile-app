import React, {useState, useEffect} from 'react';
import {Platform, StyleSheet, View, Dimensions} from 'react-native';

// Funktion zum dynamischen Laden von Leaflet-Skripten
const loadLeaflet = () => {
  return new Promise<void>((resolve, reject) => {
    if ((window as any).L) {
      resolve();
      return;
    }

    const leafletCss = document.createElement('link');
    leafletCss.rel = 'stylesheet';
    leafletCss.href = 'https://unpkg.com/leaflet@1.7.1/dist/leaflet.css';

    const leafletJs = document.createElement('script');
    leafletJs.src = 'https://unpkg.com/leaflet@1.7.1/dist/leaflet.js';

    leafletJs.onload = () => resolve();
    leafletJs.onerror = reject;

    document.head.appendChild(leafletCss);
    document.head.appendChild(leafletJs);
  });
};

// Web-Komponente
const WebMap: React.FC = () => {
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    const initMap = async () => {
      try {
        await loadLeaflet();

        // Stelle sicher, dass L definiert ist
        const L = (window as any).L;

        // Warte kurz, um sicherzustellen, dass das DOM bereit ist
        await new Promise(resolve => setTimeout(resolve, 100));

        const mapContainer = document.getElementById('map');
        if (mapContainer) {
          const map = L.map('map').setView([52.52, 13.405], 13);

          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
          }).addTo(map);

          setMapLoaded(true);
        }
      } catch (error) {
        console.error('Fehler beim Laden der Karte:', error);
      }
    };

    initMap().then(() => console.log('Cart was loaded')).catch(e => console.error('Error loading map', e));
  }, []);

  return (
      <div
          id="map"
          style={{
            width: '100%',
            height: '100vh',
            position: 'absolute'
          }}
      >
        {!mapLoaded && <div>Karte wird geladen...</div>}
      </div>
  );
};

// Mobile-Komponente
const MobileMap: React.FC = () => {
  const {WebView} = require('react-native-webview');

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="de">
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
          <link rel="stylesheet" href="https://unpkg.com/leaflet@1.7.1/dist/leaflet.css" />
          <title>Map</title>
          <script src="https://unpkg.com/leaflet@1.7.1/dist/leaflet.js"></script>
          <style>
            body, html {
              margin: 0;
              padding: 0;
              height: 100%;
              width: 100%;
            }
            #map {
              height: 100%;
              width: 100%;
              
            /* Custom positioning for zoom controls */
            .leaflet-control-zoom {
              margin-bottom: 50% !important; /* Position from bottom using percentage */
              margin-right: 10% !important;  /* Position from right using percentage */
            }}
          </style>
        </head>
        <body>
          <div id="map"></div>
          <script>
            // Initialize map without zoom controls first
            let map = L.map('map', {
              zoomControl: false  // Disable default zoom controls
            });
            map.setView([52.52, 13.405], 13);

            // Add the tileset
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
              attribution: '© OpenStreetMap contributors'
            }).addTo(map);

            // Add zoom controls in a custom position
            L.control.zoom({
              position: 'bottomright'  // You can use: 'topleft', 'topright', 'bottomleft', 'bottomright'
            }).addTo(map);
          </script>
        </body>
    </html>
  `;

  return (
      <WebView
          source={{html: htmlContent}}
          style={styles.map}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
      />
  );
};

// Universelle Komponente
const OpenStreetMapComponent: React.FC = () => {
  const MapComponent = Platform.select({
    web: WebMap,
    default: MobileMap
  });

  return (
      <View style={styles.container}>
        <MapComponent/>
      </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
  },
});

export default OpenStreetMapComponent;
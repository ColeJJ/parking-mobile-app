import React, {useState, useEffect, useRef} from 'react';
import {Platform, StyleSheet, Dimensions} from 'react-native';
import {GestureHandlerRootView} from "react-native-gesture-handler";
import {BottomSheetComponent, BottomSheetRef} from "@/components/BottomSheet";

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
  const [debugMessages, setDebugMessages] = useState<string[]>([]);
  const [parkingData, setParkingData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedParking, setSelectedParking] = useState<ParkingData | null>(null);
  const bottomSheetRef = useRef<BottomSheetRef>(null);

  const parking_req_url = Platform.OS === 'ios'
      ? 'http://localhost:8010/api/v1/parkings'
      : 'http://10.0.2.2:8010/api/v1/parkings';

  const single_parking_req_url = Platform.OS === 'ios'
      ? 'http://localhost:8010/api/v1/parking/'
      : 'http://10.0.2.2:8010/api/v1/parking/';

  const capacity_req_url = Platform.OS === 'ios'
      ? 'http://localhost:8010/api/v1/parking/'
      : 'http://10.0.2.2:8010/api/v1/parking/';

  const fetchParkingData = async () => {
    try {
      setIsLoading(true);
      console.log('Fetching data from:', parking_req_url);

      const parking_req = await fetch(parking_req_url);
      const parking_resp: ParkingResponse = await parking_req.json();

      console.log('Data fetched successfully:', parking_resp.data.length, 'items');

      for (let i = 0; i < parking_resp.data.length; i++) {
        const parking: ParkingData = parking_resp.data[i];
        const capacity_response = await fetch(capacity_req_url + parking.id + '/capacity');
        const capacity_data: CapacityResponse = await capacity_response.json();

        if (capacity_data.data) {
          console.log('Parking: ', parking.name, 'ID:', parking.id);
          console.log('Capacity:', capacity_data.data.parking_free);
          parking.parking_free = capacity_data.data.parking_free;
        }
      }

      setParkingData(parking_resp.data);
    } catch (err: any) {
      console.error('Error fetching parking data:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSingleParkingData = async (parkingId: string) => {
    try {
      console.log('Fetching fresh data for parking ID:', parkingId);
      const parking_req = await fetch(single_parking_req_url + parkingId);
      const parking_json: SingleParkingResponse = await parking_req.json();
      const parking: ParkingData = parking_json.data;

      if (!parking) {
        console.log('Could not fetch parking when clicking with the id:', parkingId);
        return null;
      }

      const capacity_response = await fetch(capacity_req_url + parkingId + '/capacity');
      const capacity_data: CapacityResponse = await capacity_response.json();

      if (capacity_data.data) {
        console.log('Fresh capacity for', parking.name, ':', capacity_data.data.parking_free);

        parking.parking_free = capacity_data.data.parking_free;
        return parking;
      }

      return parking;
    } catch (err) {
      console.error('Error fetching single parking data:', err);
      return null;
    }
  };

  // init fetch
  useEffect(() => {
    fetchParkingData().then(() => console.log("ParkingData is fetched"));
  }, []);

  const getHtmlContent = () => {
    const mapScript = `
    // Verbesserte Konsole für detailliertere Debugging-Informationen
    (function() {
      const originalConsole = console;
      console = {
        log: function(message) {
          originalConsole.log(message);
          window.ReactNativeWebView.postMessage(JSON.stringify({type: 'log', message: String(message)}));
        },
        error: function(message) {
          originalConsole.error(message);
          window.ReactNativeWebView.postMessage(JSON.stringify({type: 'error', message: String(message)}));
        },
        warn: function(message) {
          originalConsole.warn(message);
          window.ReactNativeWebView.postMessage(JSON.stringify({type: 'warn', message: String(message)}));
        }
      };
    })();

    // Initialisiere Karte
    let map = L.map('map', {
      zoomControl: false
    });
    map.setView([51.9607, 7.6261], 13); // Münster

    // Tileset hinzufügen
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // Zoom-Steuerelemente hinzufügen
    L.control.zoom({
      position: 'bottomright'
    }).addTo(map);

    // Event-Listener für Netzwerkfehler
    window.addEventListener('error', function(e) {
      console.error('Global error:', e.message);
    });

    const initialParkingData = ${JSON.stringify(parkingData)};
    const isLoading = ${isLoading};
    const error = ${error ? `"${error}"` : 'null'};

    if (error) {
      console.error('Error loading parking data:', error);
    } else if (isLoading) {
      console.log('Loading parking data...');
    } else {
      console.log('Creating static markers for', initialParkingData.length, 'parking spots');

      initialParkingData.forEach(parking => {
        const marker = L.marker([parking.address.latitude, parking.address.longitude]).addTo(map);
        
        marker.on('click', function() {
          console.log('Marker clicked, requesting fresh data for parking ID:', parking.id);

          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'refreshParkingAndOpenBottomSheet',
            parkingId: parking.id
          }));
        });
      });

      console.log('All markers created. No more updates will be processed.');
    }`;

    return `
    <!DOCTYPE html>
    <html lang="de">
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
          <meta http-equiv="Content-Security-Policy" content="default-src * 'unsafe-inline' 'unsafe-eval' data: gap:">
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
            }
            .leaflet-control-zoom {
              margin-bottom: 50% !important;
              margin-right: 10% !important;
            }
            .parking-available {
              background-color: green;
              border-radius: 50%;
              width: 10px;
              height: 10px;
              display: inline-block;
            }
            .parking-full {
              background-color: red;
              border-radius: 50%;
              width: 10px;
              height: 10px;
              display: inline-block;
            }
            #debug-panel {
              position: absolute;
              bottom: 10px;
              left: 10px;
              background: rgba(255,255,255,0.8);
              padding: 5px;
              border-radius: 5px;
              font-size: 10px;
              max-height: 100px;
              overflow-y: auto;
              z-index: 1000;
            }
          </style>
        </head>
        <body>
          <div id="map"></div>
          <div id="debug-panel"></div>
          <script>
            ${mapScript}
          </script>
        </body>
    </html>
  `;
  }

  useEffect(() => {
    if (debugMessages.length > 0) {
      console.log('Debug messages:', debugMessages);
    }
  }, [debugMessages]);

  return (
      <GestureHandlerRootView style={styles.container}>
        <WebView
            source={{html: getHtmlContent()}}
            style={styles.map}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            originWhitelist={['*']}
            mixedContentMode="always"
            allowingReadAccessToURL="*"
            startInLoadingState={true}
            onError={(syntheticEvent: any) => {
              const {nativeEvent} = syntheticEvent;
              console.warn('WebView error: ', nativeEvent);
            }}
            onHttpError={(syntheticEvent: any) => {
              const {nativeEvent} = syntheticEvent;
              console.warn('WebView HTTP error: ', nativeEvent.statusCode);
            }}
            onMessage={(event: any) => {
              try {
                const data = JSON.parse(event.nativeEvent.data);

                if (data.type === 'refreshParkingAndOpenBottomSheet') {
                  fetchSingleParkingData(data.parkingId).then(freshParkingData => {
                    if (freshParkingData) {
                      setSelectedParking(freshParkingData);
                      bottomSheetRef.current?.expand();
                    }
                  });
                } else {
                  if (data.type && data.message) {
                    setDebugMessages(prev => [...prev.slice(-9), data.message]);

                    if (data.type === 'log') {
                      console.log('WebView:', data.message);
                    } else if (data.type === 'error') {
                      console.error('WebView Error: ' + data.message);
                    } else if (data.type === 'warn') {
                      console.warn('WebView Warning:', data.message);
                    }
                  }
                }
              } catch (e) {
                console.log('WebView raw message:', event.nativeEvent.data);
              }
            }}
        />

        <BottomSheetComponent
            ref={bottomSheetRef}
            parkingData={selectedParking}
        />
      </GestureHandlerRootView>
  );
};

// Zusätzliche Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  map: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
  },
  debugOverlay: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 10,
    maxHeight: 150,
    borderRadius: 5,
  },
  debugText: {
    color: '#fff',
    fontSize: 10,
  }
});

// Universelle Komponente
const OpenStreetMapComponent: React.FC = () => {
  const MapComponent = Platform.select({
    web: WebMap,
    default: MobileMap
  });

  return (
      <MapComponent/>
  );
};

export default OpenStreetMapComponent;
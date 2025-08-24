import React, {useState, useEffect, useRef} from 'react';
import {Platform, StyleSheet, Dimensions, Alert, View, TextInput, Text, TouchableOpacity, FlatList} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useNavigation} from '@react-navigation/native';
import {setTabBarVisible} from '@/contexts/TabBarController';
import {GestureHandlerRootView} from "react-native-gesture-handler";
import {BottomSheetComponent, BottomSheetRef} from "@/components/BottomSheet";
import AccountIcon from "@/components/AccountIcon";
import * as Location from 'expo-location';

// Routing Service
const getRoute = async (startLat: number, startLng: number, endLat: number, endLng: number): Promise<RouteResponse | null> => {
  try {
    // Koordinaten validieren
    if (!startLat || !startLng || !endLat || !endLng) {
      console.error('Ungültige Koordinaten:', {startLat, startLng, endLat, endLng});
      return null;
    }

    // OSRM API - kostenlos und ohne API-Schlüssel
    const url = `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`;

    console.log('OSRM Routing URL:', url);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OSRM API Error:', response.status, errorText);
    }

    const data = await response.json();
    console.log('OSRM Response:', data);

    // Antwort in OpenRouteService-Format umwandeln
    if (data.routes && data.routes.length > 0) {
      const route = data.routes[0];
      return {
        features: [{
          geometry: {
            coordinates: route.geometry.coordinates
          },
          properties: {
            summary: {
              distance: route.distance,
              duration: route.duration
            }
          }
        }]
      };
    }

    return null;

  } catch (error) {
    console.error('Routing error:', error);
    return null;
  }
};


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
        await new Promise(resolve => setTimeout(resolve, 100));

        const mapContainer = document.getElementById('map');
        if (mapContainer) {
          setMapLoaded(true);
        }
      } catch (error) {
        console.error('Fehler beim Laden der Karte:', error);
      }
    };

    initMap().then(() => console.log('Map was loaded')).catch(e => console.error('Error loading map', e));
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
  const webViewRef = useRef<any>(null);
  const [debugMessages, setDebugMessages] = useState<string[]>([]);
  const [parkingData, setParkingData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedParking, setSelectedParking] = useState<ParkingData | null>(null);
  const [routeInfo, setRouteInfo] = useState<{ distance: number; duration: number } | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number, lng: number } | null>(null);
  const [isRoutingActive, setIsRoutingActive] = useState(false);
  const [locationPermissionGranted, setLocationPermissionGranted] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const bottomSheetRef = useRef<BottomSheetRef>(null);
  const navigation = useNavigation();

  const toggleTabBar = (visible: boolean) => {
    const styleWhenVisible = Platform.select({ios: {position: 'absolute'}, default: {}});
    const styleWhenHidden = {display: 'none'} as const;

    const nav: any = navigation as any;
    const style = visible ? styleWhenVisible : styleWhenHidden;

    // Try applying at multiple navigator levels to cover different nesting setups
    nav.setOptions?.({tabBarStyle: style});
    let cursor = nav.getParent?.();
    for (let i = 0; i < 3 && cursor; i++) {
      cursor.setOptions?.({tabBarStyle: style});
      cursor = cursor.getParent?.();
    }
  };

  const parking_req_url = Platform.OS === 'ios'
      ? 'http://localhost:8080/api/v1/parkings'
      : 'http://10.0.2.2:8080/api/v1/parkings';

  const single_parking_req_url = Platform.OS === 'ios'
      ? 'http://localhost:8080/api/v1/parking/'
      : 'http://10.0.2.2:8080/api/v1/parking/';

  const capacity_req_url = Platform.OS === 'ios'
      ? 'http://localhost:8080/api/v1/parking/'
      : 'http://10.0.2.2:8080/api/v1/parking/';

  // Expo Location GPS-Position-Funktion
  const getCurrentLocation = async (): Promise<void> => {
    try {
      const {status} = await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        Alert.alert('Berechtigung erforderlich', 'GPS-Berechtigung wurde verweigert');
        setLocationPermissionGranted(false);
        return;
      }

      setLocationPermissionGranted(true);

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        timeInterval: 5000,
        distanceInterval: 1,
      });

      setUserLocation({
        lat: location.coords.latitude,
        lng: location.coords.longitude
      });

      console.log('GPS-Position erhalten:', location.coords.latitude, location.coords.longitude);
    } catch (error) {
      console.error('GPS Error:', error);
      Alert.alert('GPS-Fehler', 'Position konnte nicht ermittelt werden');
      setLocationPermissionGranted(false);
    }
  };

  // GPS-Status prüfen mit Expo Location
  const checkGPSStatus = async () => {
    try {
      const locationServicesEnabled = await Location.hasServicesEnabledAsync();
      console.log('Location Services aktiviert:', locationServicesEnabled);

      if (!locationServicesEnabled) {
        Alert.alert('GPS deaktiviert', 'Bitte aktivieren Sie GPS in den Systemeinstellungen');
        return;
      }

      const permission = await Location.getForegroundPermissionsAsync();
      console.log('Location Permission Status:', permission.status);
    } catch (error) {
      console.error('GPS-Status-Check Fehler:', error);
    }
  };

  const startRouting = async (targetParking: ParkingData) => {
    if (!userLocation) {
      await getCurrentLocation();
      if (!userLocation) {
        Alert.alert('GPS-Position erforderlich', 'Bitte aktivieren Sie GPS und erteilen Sie die Berechtigung');
        return;
      }
    }

    console.log('Start Coordinates:', userLocation.lat, userLocation.lng);
    console.log('Target Coordinates:', targetParking.address.latitude, targetParking.address.longitude);

    if (Math.abs(userLocation.lat) > 90 || Math.abs(userLocation.lng) > 180 ||
        Math.abs(targetParking.address.latitude) > 90 || Math.abs(targetParking.address.longitude) > 180) {
      Alert.alert('Fehler', 'Ungültige Koordinaten erkannt');
      return;
    }

    setIsRoutingActive(true);
    console.log('Starte Routing von', userLocation, 'zu', targetParking.address);

    const route = await getRoute(
        userLocation.lat,
        userLocation.lng,
        targetParking.address.latitude,
        targetParking.address.longitude
    );

    if (route && route.features.length > 0) {
      // Route-Koordinaten für Leaflet umkehren (lon,lat -> lat,lon)
      const routeCoordinates = route.features[0].geometry.coordinates.map(coord => [coord[1], coord[0]]);

      const routeInfo = route.features[0].properties.summary;
      console.log(`Route gefunden: ${(routeInfo.distance / 1000).toFixed(1)} km, ${Math.round(routeInfo.duration / 60)} min`);

      const message = JSON.stringify({
        type: 'showRoute',
        route: routeCoordinates,
        userLocation: userLocation,
        targetLocation: {
          lat: targetParking.address.latitude,
          lng: targetParking.address.longitude,
          name: targetParking.name
        },
        targetParkingId: targetParking.id,
        routeInfo: {
          distance: routeInfo.distance,
          duration: routeInfo.duration
        }
      });

      webViewRef.current?.postMessage(message);
      setRouteInfo({distance: routeInfo.distance, duration: routeInfo.duration});
    } else {
      Alert.alert('Routing-Fehler', 'Route konnte nicht berechnet werden');
    }

    setIsRoutingActive(false);
  };

  const clearRoute = () => {
    const message = JSON.stringify({
      type: 'clearRoute'
    });
    webViewRef.current?.postMessage(message);
    setRouteInfo(null);
  };

  useEffect(() => {
    const initGPS = async () => {
      await checkGPSStatus();
      await getCurrentLocation();
    };

    initGPS();
  }, []);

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

  const filteredSuggestions = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [] as any[];
    try {
      return parkingData.filter((p: any) => p?.name?.toLowerCase().includes(q)).slice(0, 6);
    } catch {
      return [] as any[];
    }
  }, [searchQuery, parkingData]);

  const navigateToParking = async (parking: any) => {
    try {
      const p = await fetchSingleParkingData(parking.id);
      if (!p) return;
      setSelectedParking(p);
      bottomSheetRef.current?.expand();
      toggleTabBar(false);
      setTabBarVisible(false);
      const focusMsg = JSON.stringify({
        type: 'focusMarker',
        lat: p.address.latitude,
        lng: p.address.longitude,
        zoom: 17,
      });
      webViewRef.current?.postMessage(focusMsg);
      setShowSuggestions(false);
      setSearchQuery(p.name || '');
    } catch (e) {
      console.error('navigateToParking error', e);
    }
  };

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

    let routeLayer = null;
    let userMarker = null;
    let parkingMarkers = [];
    let previousCenter = null; // will hold L.LatLng
    let previousZoom = null;   // will hold number

    window.addEventListener('message', function(event) {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'showRoute') {
          if (routeLayer) {
            map.removeLayer(routeLayer);
          }

          if (userMarker) {
            map.removeLayer(userMarker);
          }

          userMarker = L.marker([data.userLocation.lat, data.userLocation.lng], {
            icon: L.divIcon({
              html: '<div style="background-color: blue; width: 10px; height: 10px; border-radius: 50%; border: 2px solid white;"></div>',
              className: 'user-location-marker',
              iconSize: [14, 14],
              iconAnchor: [7, 7]
            })
          }).addTo(map);

          // Hide all parking markers except the target
          try {
            parkingMarkers.forEach(m => {
              if (m.__parkingId !== data.targetParkingId) {
                map.removeLayer(m);
              }
            });
          } catch (e) {}

          // Route zeichnen
          routeLayer = L.polyline(data.route, {
            color: 'blue',
            weight: 4,
            opacity: 0.8
          }).addTo(map);

          // Karte an Route anpassen und anschließend vertikal verschieben,
          // sodass der Routenfokus oberhalb des BottomSheets liegt
          const group = new L.featureGroup([routeLayer, userMarker]);
          const bounds = group.getBounds().pad(0.1);
          const centerLatLng = bounds.getCenter();
          map.once('moveend', function() {
            try {
              const point = map.latLngToContainerPoint(centerLatLng);
              const deltaY = Math.round(point.y * 0.25); // oberes Drittel
              if (Math.abs(deltaY) > 2) {
                map.panBy([0, deltaY], {animate: true});
              }
            } catch (e) {
              console.error('Offset pan for route failed:', e);
            }
          });
          map.fitBounds(bounds);

          console.log('Route displayed successfully');
        }

        if (data.type === 'clearRoute') {
          if (routeLayer) {
            map.removeLayer(routeLayer);
            routeLayer = null;
          }
          if (userMarker) {
            map.removeLayer(userMarker);
            userMarker = null;
          }
          // Re-add all parking markers
          try {
            parkingMarkers.forEach(m => {
              if (!map.hasLayer(m)) {
                m.addTo(map);
              }
            });
          } catch (e) {}
          console.log('Route cleared successfully');
        }

        if (data.type === 'focusMarker') {
          const {lat, lng, zoom} = data;
          const targetZoom = typeof zoom === 'number' ? zoom : 16;
          if (typeof lat === 'number' && typeof lng === 'number') {
            // Remember current view before focusing
            try {
              previousCenter = map.getCenter();
              previousZoom = map.getZoom();
            } catch (e) {
              previousCenter = null;
              previousZoom = null;
            }
            // Step 1: center on marker
            map.flyTo([lat, lng], targetZoom, {duration: 0.35});
            // Step 2: after fly, pan the map so the marker lands in the upper third
            map.once('moveend', function() {
              try {
                const point = map.latLngToContainerPoint([lat, lng]);
                const deltaY = Math.round(point.y * 0.33); // upper third of the viewport
                if (Math.abs(deltaY) > 2) {
                  map.panBy([0, deltaY], {animate: true});
                }
              } catch (e) {
                console.error('Offset pan failed:', e);
              }
            });
            console.log('Map focused on marker with top-third placement');
          }
        }

        if (data.type === 'restoreView') {
          try {
            if (previousCenter && typeof previousZoom === 'number') {
              map.flyTo(previousCenter, previousZoom, {duration: 0.35});
            }
          } catch (e) {
            console.error('Failed to restore previous view:', e);
          } finally {
            previousCenter = null;
            previousZoom = null;
          }
        }
      } catch (error) {
        console.error('Error processing message:', error);
      }
    });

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
        // tag the marker with its parking id so we can hide/show later
        // @ts-ignore
        marker.__parkingId = parking.id;
        parkingMarkers.push(marker);

        marker.on('click', function() {
          console.log('Marker clicked, requesting fresh data for parking ID:', parking.id);

          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'markerClick',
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
            .user-location-marker {
              z-index: 1000;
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
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color="#64748B" style={{marginLeft: 16}}/>
            <TextInput
                style={styles.searchInput}
                value={searchQuery}
                onChangeText={(t) => {
                  setSearchQuery(t);
                  setShowSuggestions(true);
                }}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                placeholder="Nach Parkplatz suchen..."
                placeholderTextColor="#94A3B8"
                returnKeyType="search"
                onSubmitEditing={() => {
                  if (filteredSuggestions.length > 0) navigateToParking(filteredSuggestions[0]);
                }}
            />
            {isFocused ? (
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => {
                  setSearchQuery('');
                  setShowSuggestions(false);
                }}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            ) : (
              <>
                <View style={styles.separator} />
                <Ionicons name="mic-outline" size={24} color="#111827" style={{marginRight: 13}}/>
                <AccountIcon style={{marginRight: 16, paddingLeft: -12}}/>
              </>
            )}
          </View>
          {showSuggestions && filteredSuggestions.length > 0 && (
              <View style={styles.suggestions}>
                <FlatList
                    data={filteredSuggestions}
                    keyExtractor={(item: any) => String(item.id)}
                    keyboardShouldPersistTaps="handled"
                    renderItem={({item}) => (
                        <TouchableOpacity style={styles.suggestionItem} onPress={() => navigateToParking(item)}>
                          <Ionicons name="location-outline" size={16} color="#334155" style={{marginRight: 8}}/>
                          <Text style={styles.suggestionText}>{item.name}</Text>
                        </TouchableOpacity>
                    )}
                />
              </View>
          )}
        </View>

        <WebView
            ref={webViewRef}
            source={{html: getHtmlContent()}}
            style={styles.map}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            originWhitelist={['*']}
            mixedContentMode="always"
            allowingReadAccessToURL="*"
            startInLoadingState={true}
            onTouchStart={() => {
              setShowSuggestions(false);
              setIsFocused(false);
            }}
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
                console.log('Received message from WebView:', data);

                if (data.type === 'log' || data.type === 'error' || data.type === 'warn') {
                  setDebugMessages(prev => [...prev.slice(-20), `${data.type.toUpperCase()}: ${data.message}`]);
                } else if (data.type === 'markerClick') {
                  console.log('Marker clicked for parking ID:', data.parkingId);

                  fetchSingleParkingData(data.parkingId).then(parking => {
                    if (parking) {
                      setSelectedParking(parking);
                      bottomSheetRef.current?.expand();
                      toggleTabBar(false);
                      setTabBarVisible(false);
                      const focusMsg = JSON.stringify({
                        type: 'focusMarker',
                        lat: parking.address.latitude,
                        lng: parking.address.longitude,
                        zoom: 17,
                      });
                      webViewRef.current?.postMessage(focusMsg);
                    }
                  }).catch(err => console.error('Error fetching single parking data:', err));
                }
              } catch (e) {
                console.error('Error parsing WebView message:', e);
              }
            }}
        />

        <BottomSheetComponent
            ref={bottomSheetRef}
            parkingData={selectedParking}
            onStartRouting={startRouting}
            onClearRoute={clearRoute}
            isRoutingActive={isRoutingActive}
            userLocation={userLocation}
            onCancel={() => {
              toggleTabBar(true);
              setTabBarVisible(true);
            }}
            onSheetChange={(isOpen: boolean) => {
              toggleTabBar(!isOpen);
              setTabBarVisible(!isOpen);
            }}
            routeInfo={routeInfo}
            onCancelRouting={() => {
              setRouteInfo(null);
              // restore parking detail view and map focus
              if (selectedParking) {
                const focusMsg = JSON.stringify({
                  type: 'focusMarker',
                  lat: selectedParking.address.latitude,
                  lng: selectedParking.address.longitude,
                  zoom: 17,
                });
                webViewRef.current?.postMessage(focusMsg);
              }
              clearRoute();
            }}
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
  searchContainer: {
    position: 'absolute',
    top: 80,
    left: 16,
    right: 16,
    zIndex: 2000,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    height: 50,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 10,
    color: '#0F172A',
    fontSize: 16,
  },
  separator: {
    width: 1,
    height: 24,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 12,
  },
  suggestions: {
    marginTop: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
    maxHeight: 220,
    overflow: 'hidden'
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  suggestionText: {
    color: '#111827',
    fontSize: 14,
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
  },
  cancelButton: {
    padding: 5,
    marginRight: 16,
  },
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

import React, {useCallback, useRef, forwardRef, useImperativeHandle, useMemo, useEffect} from "react";
import BottomSheet, {BottomSheetView} from "@gorhom/bottom-sheet";
import {View, Text, StyleSheet, TouchableOpacity, ActivityIndicator} from "react-native";
import {IconSymbol} from "@/components/ui/IconSymbol";

interface BottomSheetProps {
  parkingData?: ParkingData | null;
  onStartRouting?: (parking: ParkingData) => void;
  onClearRoute?: () => void;
  isRoutingActive?: boolean;
  userLocation?: {lat: number, lng: number} | null;
  onCancel?: () => void;
  onSheetChange?: (isOpen: boolean) => void;
  routeInfo?: { distance: number; duration: number } | null;
  onCancelRouting?: () => void;
}

export interface BottomSheetRef {
  expand: () => void;
  close: () => void;
}

export const BottomSheetComponent = forwardRef<BottomSheetRef, BottomSheetProps>(
    ({parkingData, onStartRouting, onClearRoute, isRoutingActive = false, userLocation, onCancel, onSheetChange, routeInfo, onCancelRouting}, ref) => {
      const bottomSheetRef = useRef<BottomSheet>(null);
      const snapPoints = useMemo(() => ['45%', '55%', '75%', '90%'], []);

      useImperativeHandle(ref, () => ({
        expand: () => {
          bottomSheetRef.current?.snapToIndex(2);
          if (onSheetChange) onSheetChange(true);
        },
        close: () => {
          bottomSheetRef.current?.close();
          if (onSheetChange) onSheetChange(false);
        },
      }));

      const inRoutingMode = !!routeInfo;

      const programmaticCloseRef = useRef<boolean>(false);
      const lastOpenIndexRef = useRef<number>(1);

      const handleSheetChanges = useCallback((index: number) => {
        console.log('handleSheetChanges', index);
        // Prevent full close by pan gesture always
        if (index === -1) {
          if (!programmaticCloseRef.current) {
            bottomSheetRef.current?.snapToIndex(lastOpenIndexRef.current ?? 1);
            return;
          } else {
            programmaticCloseRef.current = false;
            if (onSheetChange) onSheetChange(false);
            return;
          }
        }
        lastOpenIndexRef.current = index;
        if (onSheetChange) onSheetChange(true);
      }, [onSheetChange]);

      const handleCancel = useCallback(() => {
        console.log('Cancel button pressed');
        if (onClearRoute) {
          onClearRoute();
        }
        programmaticCloseRef.current = true;
        bottomSheetRef.current?.close();
        if (onCancel) {
          onCancel();
        }
      }, [onClearRoute, onCancel]);

      const handleStartRouting = useCallback(() => {
        if (parkingData && onStartRouting) {
          onStartRouting(parkingData);
        }
      }, [parkingData, onStartRouting]);

      const parkingStateColor = useMemo((): string => {
        if (!parkingData || !parkingData.parking_free || !parkingData.parking_total || parkingData.state === "Closed") {
          return "red";
        }

        if (parkingData?.parking_free / parkingData?.parking_total >= 0.5) {
          return "green"
        } else if (parkingData?.parking_free / parkingData?.parking_total < 0.5) {
          return 'orange'
        } else {
          return "red";
        }
      }, [parkingData]);

      const parkingStateText = useMemo((): string => {
        if (parkingData && parkingData.state === "Closed") {
          return "Parkplatz geschlossen";
        }

        if (parkingData && parkingData.parking_free === 0) {
          return "Alle Plätze belegt";
        }

        if (!parkingData || !parkingData.parking_free || !parkingData.parking_total) {
          return "Keine Daten verfügbar";
        }

        return `${parkingData.parking_free} von ${parkingData.parking_total} Plätzen frei`;
      }, [parkingData]);

      const parkingTypeText = useMemo((): string => {
        if (!parkingData || !parkingData.parking_type) {
          return "Typ des Parkplatzes unbekannt";
        }

        return parkingData.parking_type === "ParkingGarage" ? "Parkhaus" : "Parkplatz";
      }, [parkingData]);

      const canStartRouting = useMemo(() => {
        return parkingData && userLocation && !isRoutingActive;
      }, [parkingData, userLocation, isRoutingActive]);

      useEffect(() => {
        if (inRoutingMode) {
          bottomSheetRef.current?.snapToIndex(1);
        }
      }, [inRoutingMode]);

      const handleCancelRouting = useCallback(() => {
        if (onCancelRouting) {
          onCancelRouting();
        }
        // Jump to 55% size (index 1 per current snap points)
        bottomSheetRef.current?.snapToIndex(2);
      }, [onCancelRouting]);

      const primaryButtonLabel = useMemo(() => (inRoutingMode ? 'Route starten' : 'Route'), [inRoutingMode]);

      return (
          <View style={styles.bottomSheetContainer}>
            <BottomSheet
                ref={bottomSheetRef}
                onChange={handleSheetChanges}
                snapPoints={snapPoints}
                index={-1}
                enablePanDownToClose={false}
                handleIndicatorStyle={{backgroundColor: '#000'}}
                handleStyle={{backgroundColor: '#fff'}}
                backgroundStyle={{backgroundColor: '#fff'}}
                style={styles.bottomSheet}
            >
              <BottomSheetView style={styles.contentContainer}>
                {parkingData ? (
                    <>
                      {/*Header*/}
                      <View style={styles.headerContainer}>
                        <Text style={styles.title}>{parkingData.name}</Text>
                        {!inRoutingMode && (
                          <TouchableOpacity
                              style={styles.cancelButton}
                              onPress={handleCancel}
                              hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
                          >
                            <Text style={styles.cancelButtonText}>✕</Text>
                          </TouchableOpacity>
                        )}
                      </View>

                      {/*Content*/}
                      {inRoutingMode ? (
                        <>
                          <View style={styles.infoRow}>
                            <View style={styles.iconContainer}>
                              <IconSymbol name="map" color="#000" size={28}/>
                            </View>
                            <Text style={styles.infoText}>
                              Entfernung: {(routeInfo!.distance / 1000).toFixed(1)} km
                            </Text>
                          </View>
                          <View style={styles.infoRow}>
                            <View style={styles.iconContainer}>
                              <IconSymbol name="clock" color="#000" size={28}/>
                            </View>
                            <Text style={styles.infoText}>
                              Fahrzeit: {Math.round(routeInfo!.duration / 60)} min
                            </Text>
                          </View>
                        </>
                      ) : (
                        <>
                          <View style={styles.infoRow}>
                            <View style={styles.iconContainer}>
                              <IconSymbol name="parkingsign.circle.fill" color={parkingStateColor} size={28}/>
                            </View>
                            <Text style={styles.infoText}>
                              {parkingStateText}
                            </Text>
                          </View>
                          <View style={styles.infoRow}>
                            <View style={styles.iconContainer}>
                              <IconSymbol name="building.2" color="black" size={28}/>
                            </View>
                            <Text style={styles.infoText}>
                              {parkingTypeText}
                            </Text>
                          </View>
                          <View style={styles.infoRow}>
                            <View style={styles.iconContainer}>
                              <IconSymbol name="network" color="black" size={28}/>
                            </View>
                            <Text style={styles.infoText}>
                              {parkingData.website ? parkingData.website : "Keine Website verfügbar"}
                            </Text>
                          </View>
                        </>
                      )}

                      {/* Routing-Bereich */}
                      <View style={styles.routingSection}>
                        {!userLocation && (
                            <View style={styles.warningContainer}>
                              <IconSymbol name="location.slash" color="orange" size={20}/>
                              <Text style={styles.warningText}>
                                GPS-Position wird ermittelt...
                              </Text>
                            </View>
                        )}

                        <View style={styles.buttonRow}>
                          {isRoutingActive ? (
                            <TouchableOpacity style={[styles.primaryButton, styles.routeButtonLoading]} disabled>
                              <ActivityIndicator color="white" size="small" style={styles.buttonLoader}/>
                              <Text style={styles.primaryButtonText}>Route wird berechnet...</Text>
                            </TouchableOpacity>
                          ) : (
                            <>
                              <TouchableOpacity
                                  style={[styles.primaryButton, (!canStartRouting && !inRoutingMode) && styles.routeButtonDisabled]}
                                  onPress={handleStartRouting}
                                  disabled={!canStartRouting && !inRoutingMode}
                              >
                                <Text style={styles.primaryButtonText}>{primaryButtonLabel}</Text>
                              </TouchableOpacity>
                              {inRoutingMode && (
                                <TouchableOpacity
                                    style={styles.secondaryButton}
                                    onPress={handleCancelRouting}
                                >
                                  <Text style={styles.secondaryButtonText}>Abbrechen</Text>
                                </TouchableOpacity>
                              )}
                            </>
                          )}
                        </View>
                      </View>
                    </>
                ) : (
                    <Text>Keine Daten verfügbar</Text>
                )}
              </BottomSheetView>
            </BottomSheet>
          </View>
      )
    }
)

const styles = StyleSheet.create({
  bottomSheetContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    pointerEvents: 'box-none',
  },
  bottomSheet: {
    zIndex: 1000,
    elevation: 1000, // Für Android
  },
  contentContainer: {
    padding: 20,
    backgroundColor: '#fff',
    flex: 1,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
    flex: 1, // Nimmt verfügbaren Platz ein
    marginRight: 10,
  },
  cancelButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  cancelButtonText: {
    fontSize: 18,
    color: '#666',
    fontWeight: 'bold',
  },
  text: {
    color: '#000',
    marginBottom: 5,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  iconText: {
    fontSize: 20,
  },
  infoText: {
    flex: 1,
    fontSize: 16,
    color: '#374151',
    lineHeight: 22,
  },
  routingSection: {
    marginTop: 10,
    paddingTop: 10,
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3CD',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  warningText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#92400E',
    flex: 1,
  },
  buttonContainer: {
    gap: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#007AFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    gap: 8,
    flex: 1,
  },
  routeButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  routeButtonLoading: {
    backgroundColor: '#6B7280',
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonLoader: {
    marginRight: 4,
  },
  secondaryButton: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  secondaryButtonText: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default BottomSheetComponent;
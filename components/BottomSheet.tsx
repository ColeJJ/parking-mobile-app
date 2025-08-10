import React, {useCallback, useRef, forwardRef, useImperativeHandle, useMemo} from "react";
import BottomSheet, {BottomSheetView} from "@gorhom/bottom-sheet";
import {View, Text, StyleSheet, TouchableOpacity} from "react-native";
import {IconSymbol} from "@/components/ui/IconSymbol";

interface BottomSheetProps {
  parkingData?: ParkingData | null;
}

export interface BottomSheetRef {
  expand: () => void;
  close: () => void;
}


export const BottomSheetComponent = forwardRef<BottomSheetRef, BottomSheetProps>(
    ({parkingData}, ref) => {
      const bottomSheetRef = useRef<BottomSheet>(null);
      const snapPoints = useMemo(() => ['50%', '75%', '90%'], []);

      useImperativeHandle(ref, () => ({
        expand: () => {
          bottomSheetRef.current?.snapToIndex(1);
        },
        close: () => {
          bottomSheetRef.current?.close();
        },
      }));

      const handleSheetChanges = useCallback((index: number) => {
        console.log('handleSheetChanges', index);
      }, []);

      const handleCancel = useCallback(() => {
        console.log('Cancel button pressed');
        bottomSheetRef.current?.close();
      }, []);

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
        if (parkingData && parkingData.parking_free === 0) {
          return "Alle Plätze belegt";
        }

        if (!parkingData || !parkingData.parking_free || !parkingData.parking_total) {
          return "Keine Daten verfügbar";
        }

        if (parkingData.state === "Closed") {
          return "Parkplatz geschlossen";
        } else {
          return `${parkingData.parking_free} von ${parkingData.parking_total} Plätzen frei`;
        }
      }, [parkingData]);

      const parkingTypeText = useMemo((): string => {
        if (!parkingData || !parkingData.parking_type) {
          return "Typ des Parkplatzes unbekannt";
        }


        return parkingData.parking_type === "ParkingGarage" ? "Parkhaus" : "Parkplatz";
      }, [parkingData]);

      return (
          <View style={styles.bottomSheetContainer}>
            <BottomSheet
                ref={bottomSheetRef}
                onChange={handleSheetChanges}
                snapPoints={snapPoints}
                index={-1}
                enablePanDownToClose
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
                        <TouchableOpacity
                            style={styles.cancelButton}
                            onPress={handleCancel}
                            hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
                        >
                          <Text style={styles.cancelButtonText}>✕</Text>
                        </TouchableOpacity>
                      </View>

                      {/*Content*/}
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
});

export default BottomSheetComponent;

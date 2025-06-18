import {Modal, Pressable, StyleSheet, Text, TouchableOpacity, View} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import React, {useState} from "react";
import {useAuth} from "@/contexts/AuthContext";

const Account: React.FC = () => {
  const [menuVisible, setMenuVisible] = useState(false);
  const {logout} = useAuth();

  const handleLogout = async () => {
    await logout();
    setMenuVisible(false);
  };

  return (
      <View>
        <TouchableOpacity
            onPress={() => setMenuVisible(true)}
            style={styles.avatarContainer}
        >
          <Ionicons name="person-circle" size={36} color="#007AFF"/>
        </TouchableOpacity>

        { /* Popup-Menü */
        }
        <Modal
            transparent={true}
            visible={menuVisible}
            animationType="fade"
            onRequestClose={() => setMenuVisible(false)}
        >
          <Pressable
              style={styles.modalOverlay}
              onPress={() => setMenuVisible(false)}
          >
            <View style={styles.menuContainer}>
              <TouchableOpacity
                  style={styles.menuItem}
                  onPress={handleLogout}
              >
                <Ionicons name="log-out-outline" size={24} color="#007AFF"/>
                <Text style={styles.menuText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Modal>
      </View>
  )
      ;
}

const styles = StyleSheet.create({
  avatarContainer: {
    padding: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  menuContainer: {
    position: 'absolute',
    right: 20,
    top: 70,
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 15,
  },
  menuText: {
    marginLeft: 10,
    fontSize: 16,
  },
})

export default Account;
import {StyleSheet, TouchableOpacity, View, Image} from "react-native";
import React from "react";
import {useRouter} from "expo-router";

const AccountIcon: React.FC = () => {
  const router = useRouter();

  const handleAccountPress = () => {
    router.push("/views/account");
  };

  return (
      <View>
        <TouchableOpacity
            onPress={handleAccountPress}
            style={styles.avatarContainer}
        >
          <Image
            source={{uri: 'https://i.pravatar.cc/150?img=68'}}
            style={styles.avatar}
          />
        </TouchableOpacity>
      </View>
  );
};

const styles = StyleSheet.create({
  avatarContainer: {
    padding: 4,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
});

export default AccountIcon;
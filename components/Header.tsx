// components/AppHeader.tsx
import React from 'react';
import {Text, StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useThemeColor} from "@/hooks/useThemeColor";
import AccountIcon from "@/components/AccountIcon";

const Header: React.FC = () => {
  const backgroundColor = useThemeColor({light: '#fff', dark: '#000'}, 'background');

  return (
      <SafeAreaView style={[styles.safeArea, {backgroundColor}]}>
        <Text style={styles.title}>Account</Text>
        <AccountIcon/>
      </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    width: '100%',
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
    shadowColor: "#000",
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.18,
    shadowRadius: 1.0,
    elevation: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default Header;
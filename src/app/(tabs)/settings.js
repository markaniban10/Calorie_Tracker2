import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, Alert } from "react-native";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "../../lib/supabase";
import { GUEST_MODE_KEY } from "../_layout";

export default function Settings() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      const { data } = await supabase.auth.getSession();
      setIsLoggedIn(!!data?.session);
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(!!session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const openAuthScreen = async (screen) => {
    try {
      // Temporarily leave guest mode to access authentication.
      await AsyncStorage.removeItem(GUEST_MODE_KEY);
      router.push(screen);
    } catch (error) {
      Alert.alert("Error", "Unable to open the account screen.");
    }
  };

  const logout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to log out? Your locally saved data will remain on this device.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            const { error } = await supabase.auth.signOut();

            if (error) {
              Alert.alert("Logout Failed", error.message);
            }
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>GENERAL</Text>

        <Pressable
          style={styles.button}
          onPress={() => router.push("/otherScreen/profile")}
        >
          <View style={styles.iconBox}>
            <Text style={styles.icon}>📋</Text>
          </View>

          <View style={styles.buttonContent}>
            <Text style={styles.buttonTitle}>Set up profile</Text>
            <Text style={styles.description}>Update your personal details</Text>
          </View>

          <Text style={styles.arrow}>›</Text>
        </Pressable>

        <Pressable
          style={styles.button}
          onPress={() => router.push("/otherScreen/contacts")}
        >
          <View style={styles.iconBox}>
            <Text style={styles.icon}>✉️</Text>
          </View>

          <View style={styles.buttonContent}>
            <Text style={styles.buttonTitle}>Contacts</Text>
            <Text style={styles.description}>Get in touch with us</Text>
          </View>

          <Text style={styles.arrow}>›</Text>
        </Pressable>

        <Pressable
          style={styles.button}
          onPress={() => router.push("/otherScreen/about")}
        >
          <View style={styles.iconBox}>
            <Text style={styles.icon}>ℹ️</Text>
          </View>

          <View style={styles.buttonContent}>
            <Text style={styles.buttonTitle}>About</Text>
            <Text style={styles.description}>Learn more about the app</Text>
          </View>

          <Text style={styles.arrow}>›</Text>
        </Pressable>

        <Text style={styles.sectionTitle}>ACCOUNT</Text>

        {isLoggedIn ? (
          <Pressable style={styles.button} onPress={logout}>
            <View style={styles.iconBox}>
              <Text style={styles.icon}>🚪</Text>
            </View>

            <View style={styles.buttonContent}>
              <Text style={styles.logoutTitle}>Logout</Text>
              <Text style={styles.description}>Sign out of your account</Text>
            </View>

            <Text style={styles.arrow}>›</Text>
          </Pressable>
        ) : (
          <>
            <Pressable
              style={styles.button}
              onPress={() => openAuthScreen("/register")}
            >
              <View style={styles.iconBox}>
                <Text style={styles.icon}>👤</Text>
              </View>

              <View style={styles.buttonContent}>
                <Text style={styles.buttonTitle}>Create an Account</Text>
                <Text style={styles.description}>
                  Register and back up your data
                </Text>
              </View>

              <Text style={styles.arrow}>›</Text>
            </Pressable>

            <Pressable
              style={styles.button}
              onPress={() => openAuthScreen("/login")}
            >
              <View style={styles.iconBox}>
                <Text style={styles.icon}>🔑</Text>
              </View>

              <View style={styles.buttonContent}>
                <Text style={styles.buttonTitle}>Login</Text>
                <Text style={styles.description}>
                  Sign in to an existing account
                </Text>
              </View>

              <Text style={styles.arrow}>›</Text>
            </Pressable>
          </>
        )}
      </View>

      <Text style={styles.footer}>CALORIE TRACKER</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#26282B",
    paddingHorizontal: 22,
    paddingTop: 60,
  },
  section: {
    width: "100%",
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#8A8E94",
    letterSpacing: 1.5,
    marginBottom: 12,
    marginTop: 20,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#34373B",
    padding: 15,
    borderRadius: 10,
    marginBottom: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    backgroundColor: "#45494F",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  icon: {
    fontSize: 19,
  },
  buttonContent: {
    flex: 1,
    marginLeft: 13,
  },
  buttonTitle: {
    color: "#F2F2F2",
    fontSize: 15,
    fontWeight: "bold",
  },
  logoutTitle: {
    color: "#FF7777",
    fontSize: 15,
    fontWeight: "bold",
  },
  description: {
    color: "#A5A9AF",
    fontSize: 12,
    marginTop: 4,
  },
  arrow: {
    color: "#A5A9AF",
    fontSize: 25,
  },
  footer: {
    color: "#8A8E94",
    textAlign: "center",
    marginTop: 40,
    fontSize: 12,
    letterSpacing: 2,
  },
});

import { useEffect, useState } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "../lib/supabase";

export const GUEST_MODE_KEY = "@calorie_tracker_guest_mode";

export default function RootLayout() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    const initialize = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;

        setSession(data?.session ?? null);
      } catch (error) {
        console.log("Startup error:", error.message);
      } finally {
        setLoading(false);
      }
    };

    initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);

      if (newSession) {
        AsyncStorage.removeItem(GUEST_MODE_KEY).catch(console.log);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (loading) return;

    let active = true;

    const checkAccess = async () => {
      try {
        const savedGuestMode = await AsyncStorage.getItem(GUEST_MODE_KEY);

        if (!active) return;

        const guestMode = savedGuestMode === "true";
        const currentScreen = segments[0];

        const isAuthScreen =
          currentScreen === "login" || currentScreen === "register";

        if (!session && !guestMode && !isAuthScreen) {
          router.replace("/login");
        } else if (session && isAuthScreen) {
          router.replace("/(tabs)");
        }
      } catch (error) {
        console.log("Access error:", error.message);
        if (active && !session) {
          router.replace("/login");
        }
      }
    };

    checkAccess();

    return () => {
      active = false;
    };
  }, [session, loading, segments, router]);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#8596c2" />
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: "#26282B",
    justifyContent: "center",
    alignItems: "center",
  },
});

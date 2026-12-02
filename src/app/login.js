import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Link, router } from "expo-router";
import { supabase } from "../lib/supabase";
import { migrateGuestDataToAccount } from "../lib/accountMigration";

const GUEST_MODE_KEY = "@calorie_tracker_guest_mode";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const login = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Missing Information", "Enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) throw error;

      const userId = data.user?.id;

      if (userId) {
        try {
          await migrateGuestDataToAccount(userId);
        } catch (migrationError) {
          console.log("Guest migration error:", migrationError.message);

          Alert.alert(
            "Login Successful",
            "You are signed in, but guest data could not be transferred yet. Your guest data has been kept on this device.",
          );
        }
      }

      await AsyncStorage.removeItem(GUEST_MODE_KEY);
      router.replace("/(tabs)");
    } catch (error) {
      Alert.alert("Login Failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  const continueAsGuest = async () => {
    try {
      await AsyncStorage.setItem(GUEST_MODE_KEY, "true");
      router.replace("/(tabs)");
    } catch (error) {
      console.log("Guest mode error:", error);
      Alert.alert("Error", "Unable to start guest mode.");
    }
  };

  const resetPassword = async () => {
    if (!email.trim()) {
      Alert.alert("Email Required", "Enter your email first.");
      return;
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim());

      if (error) throw error;

      Alert.alert("Success", "Password reset instructions have been sent.");
    } catch (error) {
      Alert.alert("Error", error.message);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>CALORIE TRACKER</Text>
      <Text style={styles.subtitle}>Welcome back!</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <Pressable style={styles.button} onPress={login} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.buttonText}>Login</Text>
        )}
      </Pressable>

      <Pressable onPress={resetPassword}>
        <Text style={styles.link}>Forgot Password?</Text>
      </Pressable>

      <Link href="/register" asChild>
        <Pressable>
          <Text style={styles.link}>Create an Account</Text>
        </Pressable>
      </Link>

      <Pressable onPress={continueAsGuest}>
        <Text style={styles.link}>Continue as Guest</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#26282B",
    justifyContent: "center",
    padding: 25,
  },
  title: {
    color: "#F2F2F2",
    fontSize: 27,
    fontWeight: "bold",
    textAlign: "center",
  },
  subtitle: {
    color: "#C9CCD1",
    textAlign: "center",
    marginBottom: 35,
    marginTop: 10,
    fontSize: 16,
  },
  input: {
    backgroundColor: "white",
    padding: 14,
    borderRadius: 7,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: "#1B1C1E",
  },
  button: {
    backgroundColor: "#8596c2",
    padding: 15,
    borderRadius: 7,
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
  link: {
    color: "#C9CCD1",
    textAlign: "center",
    marginTop: 22,
    fontSize: 15,
  },
});

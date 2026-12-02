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
import { Link, router } from "expo-router";
import { supabase } from "../lib/supabase";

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

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (error) {
      Alert.alert("Login Failed", error.message);
      return;
    }

    router.replace("/(tabs)");
  };

  const resetPassword = async () => {
    if (!email.trim()) {
      Alert.alert("Email Required", "Enter your email first.");
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());

    if (error) {
      Alert.alert("Error", error.message);
    } else {
      Alert.alert("Success", "Password reset instructions have been sent.");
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

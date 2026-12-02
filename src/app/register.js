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
import { router, Link } from "expo-router";
import { supabase } from "../lib/supabase";

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const register = async () => {
    if (!email.trim() || !password || !confirmPassword) {
      Alert.alert("Missing Information", "Fill in all fields.");
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Password Error", "Passwords do not match.");
      return;
    }

    if (password.length < 6) {
      Alert.alert("Password Error", "Password must be at least 6 characters.");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (error) {
      Alert.alert("Registration Failed", error.message);
      return;
    }

    if (data.session) {
      router.replace("/(tabs)");
    } else {
      Alert.alert(
        "Account Created",
        "Your account has been created. You can now log in.",
        [{ text: "OK", onPress: () => router.replace("/login") }],
      );
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>CREATE ACCOUNT</Text>
      <Text style={styles.subtitle}>Start tracking your calories</Text>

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

      <TextInput
        style={styles.input}
        placeholder="Confirm Password"
        secureTextEntry
        value={confirmPassword}
        onChangeText={setConfirmPassword}
      />

      <Pressable style={styles.button} onPress={register} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.buttonText}>Register</Text>
        )}
      </Pressable>

      <Link href="/login" asChild>
        <Pressable>
          <Text style={styles.link}>Already have an account? Login</Text>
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
    marginTop: 10,
    marginBottom: 35,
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

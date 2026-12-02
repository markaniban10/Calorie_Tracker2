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
import { migrateGuestDataToAccount } from "../lib/accountMigration";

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

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

      if (error) throw error;

      if (data.session && data.user?.id) {
        try {
          await migrateGuestDataToAccount(data.user.id);
          Alert.alert("Success", "Account created and guest data transferred.");
        } catch (migrationError) {
          console.log("Guest migration error:", migrationError.message);

          Alert.alert(
            "Account Created",
            "Your account was created, but guest data could not be transferred yet. Your guest data has been kept on this device.",
          );
        }

        router.replace("/(tabs)");
      } else {
        Alert.alert(
          "Account Created",
          "Your account has been created. Log in to finish transferring your guest data.",
          [{ text: "OK", onPress: () => router.replace("/login") }],
        );
      }
    } catch (error) {
      Alert.alert("Registration Failed", error.message);
    } finally {
      setLoading(false);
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

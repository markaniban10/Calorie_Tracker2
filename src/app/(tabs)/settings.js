import { View, Text, StyleSheet, Pressable } from "react-native";
import { useRouter } from "expo-router";

export default function Settings() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.subtitle}>
        Manage your account and app preferences.
      </Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>GENERAL</Text>

        <Pressable
          style={styles.button}
          onPress={() => router.push("/otherScreen/accounts")}
        >
          <View style={styles.iconBox}>
            <Text style={styles.icon}>👤</Text>
          </View>
          <View style={styles.buttonContent}>
            <Text style={styles.buttonTitle}>Account</Text>
            <Text style={styles.description}>Manage your account</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </Pressable>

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
      </View>

      <Text style={styles.footer}>CALORIE TRACKER</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F9FA",
    paddingHorizontal: 22,
    paddingTop: 60,
  },
  title: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#222",
  },
  subtitle: {
    fontSize: 14,
    color: "#888",
    marginTop: 6,
    marginBottom: 35,
  },
  section: {
    width: "100%",
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#999",
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 15,
    borderRadius: 14,
    marginBottom: 12,
    elevation: 2,
  },
  iconBox: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: "#FFF4D6",
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    fontSize: 20,
  },
  buttonContent: {
    flex: 1,
    marginLeft: 13,
  },
  buttonTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#222",
  },
  description: {
    fontSize: 12,
    color: "#999",
    marginTop: 4,
  },
  arrow: {
    fontSize: 27,
    color: "#AAA",
    marginLeft: 8,
  },
  footer: {
    textAlign: "center",
    color: "#BBB",
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 2,
    marginTop: 35,
  },
});

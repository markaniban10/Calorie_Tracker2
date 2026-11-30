import { View, Text, StyleSheet, Pressable } from "react-native";
import { useRouter } from "expo-router";

export default function Settings() {
  const router = useRouter();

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
  title: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#F2F2F2",
  },
  subtitle: {
    fontSize: 14,
    color: "#A5A9AF",
    marginTop: 6,
    marginBottom: 35,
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
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#C9CCD1",
    padding: 15,
    borderRadius: 14,
    marginBottom: 12,
    elevation: 2,
    borderWidth: 2,
    borderColor: "#1B1C1E",
  },
  iconBox: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: "#F2F3F5",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#1B1C1E",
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
    color: "#1B1C1E",
  },
  description: {
    fontSize: 12,
    color: "#4A4E54",
    marginTop: 4,
  },
  arrow: {
    fontSize: 27,
    color: "#4A4E54",
    marginLeft: 8,
  },
  footer: {
    textAlign: "center",
    color: "#6B6F76",
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 2,
    marginTop: 35,
  },
});

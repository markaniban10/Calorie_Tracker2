import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Linking,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

export default function Contacts() {
  const router = useRouter();

  // Open the email app
  const sendEmail = async () => {
    try {
      await Linking.openURL("mailto:markaniban54@gmail.com");
    } catch (error) {
      Alert.alert("Error", "Unable to open the email app.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.backButton}>
        <Pressable
          onPress={() => {
            router.push("../settings");
          }}
          style={styles.backPressable}
        >
          <Text style={styles.backText}>Back</Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.cont}
        contentContainerStyle={{ paddingBottom: 30 }}
      >
        <Text style={styles.header}>Contacts</Text>
        <Text style={styles.subtitle}>Get in touch with us.</Text>

        {/* CONTACT DETAILS */}
        <View style={styles.card}>
          <Text style={styles.heading}>Contact Details</Text>

          <Text style={styles.label}>Email</Text>
          <Text style={styles.text}>markaniban54@gmail.com</Text>

          <Text style={styles.label}>Phone</Text>
          <Text style={styles.text}>+63 900 000 0000</Text>

          <Text style={styles.label}>Location</Text>
          <Text style={styles.text}>Calbayog City,Samar, Philippines</Text>
        </View>

        {/* SEND EMAIL */}
        <View style={styles.card}>
          <Text style={styles.heading}>Have a question?</Text>
          <Text style={styles.text}>
            Send us an email and we will get back to you.
          </Text>

          <Pressable onPress={sendEmail} style={styles.emailButton}>
            <Text style={styles.buttonText}>Send Email</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#26282B",
  },
  cont: {
    flex: 1,
    padding: 15,
  },
  backButton: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 5,
  },
  backPressable: {
    backgroundColor: "#3A3D42",
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#6B6F76",
  },
  backText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  button: {
    alignItems: "flex-start",
    padding: 10,
    backgroundColor: "#26282B",
    borderBottomWidth: 1,
    borderBottomColor: "#55595F",
  },
  header: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#F2F2F2",
  },
  subtitle: {
    color: "#A5A9AF",
    marginTop: 5,
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#C9CCD1",
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: "#1B1C1E",
  },
  heading: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#1B1C1E",
  },
  label: {
    fontWeight: "bold",
    marginTop: 10,
    color: "#4A4E54",
  },
  text: {
    marginTop: 4,
    color: "#1B1C1E",
  },
  emailButton: {
    backgroundColor: "#8596c2",
    padding: 12,
    borderRadius: 5,
    alignItems: "center",
    marginTop: 15,
    borderWidth: 1,
    borderColor: "#1B1C1E",
  },
  buttonText: {
    color: "white",
    fontWeight: "bold",
  },
});

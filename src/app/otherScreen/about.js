import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

export default function About() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.button}>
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
        <Text style={styles.header}>About</Text>
        <Text style={styles.subtitle}>Learn more about the app.</Text>

        {/* APP INFO */}
        <View style={styles.card}>
          <Text style={styles.heading}>Calorie Tracker</Text>
          <Text style={styles.text}>
            A simple app that helps you track your daily calories and monitor
            your weight progress.
          </Text>
          <Text style={styles.info}>Version 1.0.0</Text>
        </View>

        {/* FEATURES */}
        <View style={styles.card}>
          <Text style={styles.heading}>Features</Text>
          <Text style={styles.text}>• Set up your personal profile</Text>
          <Text style={styles.text}>• Get your daily calorie goal</Text>
          <Text style={styles.text}>• Log the food you eat each day</Text>
          <Text style={styles.text}>• Track your weight and goal progress</Text>
        </View>

        {/* HOW IT WORKS */}
        <View style={styles.card}>
          <Text style={styles.heading}>How It Works</Text>
          <Text style={styles.text}>
            Your BMR is computed with the Mifflin-St Jeor equation. It is then
            multiplied by your activity level to get your TDEE, and adjusted
            based on your fitness goal.
          </Text>
        </View>

        {/* DISCLAIMER */}
        <View style={styles.card}>
          <Text style={styles.heading}>Note</Text>
          <Text style={styles.text}>
            The values shown are estimates only and are not medical advice.
          </Text>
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
  button: {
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
  cont: {
    flex: 1,
    paddingHorizontal: 16,
  },
  header: {
    fontSize: 27,
    fontWeight: "bold",
    color: "#F2F2F2",
    marginTop: 15,
  },
  subtitle: {
    fontSize: 14,
    color: "#A5A9AF",
    marginTop: 6,
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#C9CCD1",
    padding: 15,
    borderRadius: 14,
    marginBottom: 15,
    elevation: 2,
    borderWidth: 2,
    borderColor: "#1B1C1E",
  },
  heading: {
    fontSize: 19,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#1B1C1E",
  },
  text: {
    marginTop: 4,
    color: "#1B1C1E",
  },
  info: {
    marginTop: 10,
    color: "#4A4E54",
  },
});

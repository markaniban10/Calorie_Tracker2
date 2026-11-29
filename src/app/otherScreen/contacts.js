import { View, Text, StyleSheet, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

export default function Contacts() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.button}>
        <Pressable
          onPress={() => {
            router.push("../settings");
          }}
          style={{ backgroundColor: "dodgerblue", borderRadius: 5 }}
        >
          <Text style={{ fontSize: 20, padding: 5, color: "#fff" }}>Back</Text>
        </Pressable>
      </View>

      <View style={styles.cont}>
        <Text>Contacts</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  cont: {
    flex: 1,
    padding: 10,
  },
  button: {
    alignItems: "flex-start",
    padding: 10,
    backgroundColor: "#eee",
  },
});

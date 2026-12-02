import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
  Alert,
} from "react-native";

import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function Index() {
  const [profile, setProfile] = useState(null);
  const [foodLogs, setFoodLogs] = useState([]);

  // Food input states
  const [foodName, setFoodName] = useState("");
  const [grams, setGrams] = useState("");
  const [calories, setCalories] = useState("");

  // Get today's local date
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(
    today.getMonth() + 1,
  ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  // Load saved data
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const savedProfile = await AsyncStorage.getItem("userProfile");
      const savedLogs = await AsyncStorage.getItem(`foodLogs-${todayKey}`);

      if (savedProfile) {
        setProfile(JSON.parse(savedProfile));
      }

      if (savedLogs) {
        setFoodLogs(JSON.parse(savedLogs));
      }
    } catch (error) {
      console.log("Error loading data:", error);
    }
  };

  // Calculate consumed calories
  const consumedCalories = foodLogs.reduce(
    (total, food) => total + food.calories,
    0,
  );

  // Calculate remaining calories
  const calorieGoal = profile ? profile.calorieGoal : 0;

  const remainingCalories = Math.max(calorieGoal - consumedCalories, 0);

  const exceededCalories = Math.max(consumedCalories - calorieGoal, 0);

  const progress =
    calorieGoal > 0 ? Math.min(consumedCalories / calorieGoal, 1) : 0;

  // Add food
  const addFood = async () => {
    if (!foodName.trim() || !grams || !calories) {
      Alert.alert("Incomplete Information", "Please fill in all fields.");
      return;
    }

    const foodGrams = Number(grams);
    const foodCalories = Number(calories);

    if (
      !Number.isFinite(foodGrams) ||
      !Number.isFinite(foodCalories) ||
      foodGrams <= 0 ||
      foodCalories < 0
    ) {
      Alert.alert("Invalid Information", "Enter valid grams and calories.");
      return;
    }

    const newFood = {
      id: Date.now().toString(),
      name: foodName.trim(),
      grams: foodGrams,
      calories: foodCalories,
    };

    const updatedLogs = [...foodLogs, newFood];

    try {
      await AsyncStorage.setItem(
        `foodLogs-${todayKey}`,
        JSON.stringify(updatedLogs),
      );

      setFoodLogs(updatedLogs);

      // Clear input fields
      setFoodName("");
      setGrams("");
      setCalories("");
    } catch (error) {
      Alert.alert("Error", "Unable to save food entry.");
    }
  };

  // Delete food
  const deleteFood = async (id) => {
    const updatedLogs = foodLogs.filter((food) => food.id !== id);

    try {
      await AsyncStorage.setItem(
        `foodLogs-${todayKey}`,
        JSON.stringify(updatedLogs),
      );

      setFoodLogs(updatedLogs);
    } catch (error) {
      Alert.alert("Error", "Unable to delete food entry.");
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 30 }}
      keyboardShouldPersistTaps="handled"
    >
      {/* CALORIE PROGRESS */}
      {profile ? (
        <View style={styles.card}>
          <Text style={styles.heading}>Daily Calorie Goal</Text>

          <Text style={styles.calories}>{calorieGoal} kcal</Text>
          <Text>Consumed: {consumedCalories} kcal</Text>

          <Text>Remaining: {remainingCalories} kcal</Text>

          {exceededCalories > 0 && (
            <Text style={{ color: "red" }}>
              Exceeded by: {exceededCalories} kcal
            </Text>
          )}

          {/* PROGRESS BAR */}
          <View style={styles.progressBackground}>
            <View
              style={[styles.progressFill, { width: `${progress * 100}%` }]}
            />
          </View>

          <Text style={styles.percentage}>
            {Math.round(progress * 100)}% completed
          </Text>

          <Text style={styles.info}>BMR: {profile.bmr} kcal</Text>

          <Text style={styles.info}>TDEE: {profile.tdee} kcal</Text>

          <Text style={styles.info}>Goal: {profile.fitnessGoal}</Text>
        </View>
      ) : (
        <Text>Please set up your profile first.</Text>
      )}

      {/* LOG CALORIE INTAKES */}

      <View style={styles.card}>
        <Text style={styles.heading}>Log Calorie Intakes</Text>

        <Text>Enter the food you have eaten.</Text>

        {/* FOOD NAME */}
        <TextInput
          placeholder="Food name (e.g. Chicken breast)"
          style={styles.input}
          value={foodName}
          onChangeText={setFoodName}
        />

        {/* grams */}
        <TextInput
          placeholder="Amount in grams (e.g. 100)"
          style={styles.input}
          keyboardType="decimal-pad"
          value={grams}
          onChangeText={setGrams}
        />

        {/* calories */}
        <TextInput
          placeholder="Calories (e.g. 165)"
          style={styles.input}
          keyboardType="decimal-pad"
          value={calories}
          onChangeText={setCalories}
        />

        <Pressable onPress={addFood} style={styles.addButton}>
          <Text style={styles.buttonText}>Add Food</Text>
        </Pressable>
      </View>

      {/* FOOD HISTORY */}
      <View style={styles.card}>
        <Text style={styles.heading}>Today's Food Logs</Text>

        {foodLogs.length === 0 ? (
          <Text style={styles.info}>No food entries yet.</Text>
        ) : (
          foodLogs.map((food) => (
            <View key={food.id} style={styles.foodItem}>
              <View style={{ flex: 1 }}>
                <Text style={styles.foodName}>{food.name}</Text>

                <Text style={styles.info}>{food.grams} grams</Text>

                <Text style={styles.foodCalories}>{food.calories} kcal</Text>
              </View>

              <Pressable
                onPress={() => deleteFood(food.id)}
                style={styles.deleteButton}
              >
                <Text style={styles.buttonText}>Delete</Text>
              </Pressable>
            </View>
          ))
        )}

        <View style={styles.totalContainer}>
          <Text style={styles.heading}>Total Consumed</Text>

          <Text style={styles.calories}>{consumedCalories} kcal</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 15,
    backgroundColor: "#26282B",
    paddingTop: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    color: "#F2F2F2",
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
  calories: {
    fontSize: 30,
    fontWeight: "bold",
    marginVertical: 10,
    color: "#1B1C1E",
  },
  progressBackground: {
    height: 15,
    backgroundColor: "#3A3D42",
    borderRadius: 10,
    marginVertical: 15,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#1B1C1E",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "dodgerblue",
    borderRadius: 10,
  },
  percentage: {
    textAlign: "center",
    fontWeight: "bold",
    color: "#1B1C1E",
  },
  info: {
    marginTop: 5,
    color: "#4A4E54",
  },
  input: {
    borderWidth: 2,
    borderColor: "#1B1C1E",
    backgroundColor: "#FFFFFF",
    borderRadius: 5,
    padding: 10,
    marginVertical: 7,
  },
  addButton: {
    backgroundColor: "#8596c2",
    padding: 12,
    borderRadius: 5,
    alignItems: "center",
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#1B1C1E",
  },
  buttonText: {
    color: "white",
    fontWeight: "bold",
  },
  foodItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F2F3F5",
    padding: 10,
    borderRadius: 5,
    marginVertical: 5,
    borderWidth: 1,
    borderColor: "#1B1C1E",
  },
  foodName: {
    fontSize: 16,
    fontWeight: "bold",
  },
  foodCalories: {
    fontWeight: "bold",
    marginTop: 5,
  },
  deleteButton: {
    backgroundColor: "#C62828",
    padding: 8,
    borderRadius: 5,
  },
  totalContainer: {
    borderTopWidth: 2,
    borderColor: "#1B1C1E",
    marginTop: 15,
    paddingTop: 10,
  },
});

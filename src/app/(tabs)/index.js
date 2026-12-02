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
import { supabase } from "../../lib/supabase";
import {
  getLocalData,
  saveLocalData,
  queueChange,
  createLocalId,
} from "../../lib/offlineStorage";
import { syncUserData } from "../../lib/syncService";

export default function Index() {
  const [profile, setProfile] = useState(null);
  const [foodLogs, setFoodLogs] = useState([]);

  const [foodName, setFoodName] = useState("");
  const [grams, setGrams] = useState("");
  const [calories, setCalories] = useState("");

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(
    today.getMonth() + 1,
  ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const getUserId = async () => {
    const { data } = await supabase.auth.getSession();
    return data?.session?.user?.id || null;
  };

  const formatProfile = (data) => {
    if (!data) return null;

    return {
      gender: data.gender,
      age: data.age,
      height: data.height,
      weight: data.weight,
      activityLevel: data.activity_level ?? data.activityLevel,
      fitnessGoal: data.fitness_goal ?? data.fitnessGoal,
      weightProgress: data.weight_progress ?? data.weightProgress,
      bmr: data.bmr,
      tdee: data.tdee,
      calorieGoal: data.calorie_goal ?? data.calorieGoal,
    };
  };

  const refreshScreen = async (userId) => {
    const localData = await getLocalData(userId);

    setProfile(formatProfile(localData.profile));

    setFoodLogs(
      (localData.foodLogs || [])
        .filter((food) => food.log_date === todayKey)
        .sort(
          (a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0),
        ),
    );
  };

  // LOAD LOCAL DATA AND SYNC ACCOUNT DATA.
  useEffect(() => {
    let mounted = true;
    let channel = null;

    const loadData = async () => {
      try {
        const userId = await getUserId();

        if (!mounted) return;

        await refreshScreen(userId);

        if (!mounted || !userId) return;

        await syncUserData(userId);

        if (mounted) {
          await refreshScreen(userId);
        }
      } catch (error) {
        console.log("Data loading error:", error.message);
      }
    };

    const setupRealtime = async () => {
      try {
        const userId = await getUserId();

        if (!mounted || !userId) return;

        channel = supabase
          .channel("today-screen-changes")
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "food_logs",
              filter: `user_id=eq.${userId}`,
            },
            () => loadData(),
          )
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "profiles",
              filter: `user_id=eq.${userId}`,
            },
            () => loadData(),
          );

        channel.subscribe();
      } catch (error) {
        console.log("Realtime setup error:", error.message);
      }
    };

    loadData();
    setupRealtime();

    return () => {
      mounted = false;

      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [todayKey]);

  // CALCULATE CONSUMED CALORIES.
  const consumedCalories = foodLogs.reduce(
    (total, food) => total + Number(food.calories),
    0,
  );

  const calorieGoal = profile ? Number(profile.calorieGoal) : 0;

  const remainingCalories = Math.max(calorieGoal - consumedCalories, 0);
  const exceededCalories = Math.max(consumedCalories - calorieGoal, 0);

  const progress =
    calorieGoal > 0 ? Math.min(consumedCalories / calorieGoal, 1) : 0;

  // ADD FOOD LOCALLY AND QUEUE IT FOR CLOUD SYNC.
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

    try {
      const userId = await getUserId();
      const localData = await getLocalData(userId);

      const newFood = {
        id: createLocalId(),
        user_id: userId,
        name: foodName.trim(),
        grams: foodGrams,
        calories: foodCalories,
        log_date: todayKey,
        created_at: new Date().toISOString(),
      };

      const updatedFoodLogs = [...(localData.foodLogs || []), newFood];

      await saveLocalData(userId, {
        foodLogs: updatedFoodLogs,
      });

      if (userId) {
        await queueChange(userId, {
          table: "food_logs",
          action: "upsert",
          data: newFood,
        });

        syncUserData(userId).then((result) => {
          if (!result.success) {
            console.log("Food sync pending:", result.reason);
          }
        });
      }

      await refreshScreen(userId);

      setFoodName("");
      setGrams("");
      setCalories("");
    } catch (error) {
      console.log("Add food error:", error.message);
      Alert.alert("Error", "Unable to save this food entry.");
    }
  };

  // DELETE FOOD LOCALLY AND QUEUE THE DELETION.
  const deleteFood = async (id) => {
    try {
      const userId = await getUserId();
      const localData = await getLocalData(userId);

      const updatedFoodLogs = (localData.foodLogs || []).filter(
        (food) => food.id !== id,
      );

      await saveLocalData(userId, {
        foodLogs: updatedFoodLogs,
      });

      if (userId) {
        await queueChange(userId, {
          table: "food_logs",
          action: "delete",
          recordId: id,
        });

        syncUserData(userId).then((result) => {
          if (!result.success) {
            console.log("Delete sync pending:", result.reason);
          }
        });
      }

      await refreshScreen(userId);
    } catch (error) {
      console.log("Delete food error:", error.message);
      Alert.alert("Error", "Unable to delete this food entry.");
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 30 }}
      keyboardShouldPersistTaps="handled"
    >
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
        <Text style={{ color: "#F2F2F2" }}>
          Please set up your profile first.
        </Text>
      )}

      <View style={styles.card}>
        <Text style={styles.heading}>Log Calorie Intakes</Text>

        <Text>Enter the food you have eaten.</Text>

        <TextInput
          placeholder="Food name (e.g. Chicken breast)"
          style={styles.input}
          value={foodName}
          onChangeText={setFoodName}
        />

        <TextInput
          placeholder="Amount in grams (e.g. 100)"
          style={styles.input}
          keyboardType="decimal-pad"
          value={grams}
          onChangeText={setGrams}
        />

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

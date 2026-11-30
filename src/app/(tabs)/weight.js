import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
  Alert,
} from "react-native";

import { useState, useCallback } from "react";
import { useFocusEffect } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Each weight entry is saved under its own key, like "weight-1732950000000"
const WEIGHT_PREFIX = "weight-";
const GOAL_KEY = "goalWeight";

const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// Turns "2026-09-12" into "Sep, 12, 2026"
const formatDate = (dateKey) => {
  const [year, month, day] = dateKey.split("-");
  return `${months[Number(month) - 1]}, ${Number(day)}, ${year}`;
};

export default function Weight() {
  const [profile, setProfile] = useState(null);
  const [weightLogs, setWeightLogs] = useState([]);
  const [goalWeight, setGoalWeight] = useState(null);

  // Input states
  const [weightInput, setWeightInput] = useState("");
  const [goalInput, setGoalInput] = useState("");

  // The id of the entry being edited (null = adding a new one)
  const [editingId, setEditingId] = useState(null);

  // Get today's local date
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(
    today.getMonth() + 1,
  ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  // Reload every time the tab is opened (so profile changes show up)
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, []),
  );

  // ==================================================
  // READ (R): get the profile, goal, and all weight entries
  // ==================================================
  const loadData = async () => {
    try {
      // READ the profile and goal weight
      const savedProfile = await AsyncStorage.getItem("userProfile");
      const savedGoal = await AsyncStorage.getItem(GOAL_KEY);

      // READ every weight entry: find the keys first, then read them all
      const allKeys = await AsyncStorage.getAllKeys();
      const weightKeys = allKeys.filter((key) => key.startsWith(WEIGHT_PREFIX));
      const savedEntries = await AsyncStorage.multiGet(weightKeys);
      const logs = savedEntries.map(([key, value]) => JSON.parse(value));

      setProfile(savedProfile ? JSON.parse(savedProfile) : null);
      setWeightLogs(logs);
      setGoalWeight(savedGoal ? Number(savedGoal) : null);
    } catch (error) {
      console.log("Error loading data:", error);
    }
  };

  // Newest entry first
  const sortedLogs = [...weightLogs].sort(
    (a, b) => Number(b.id) - Number(a.id),
  );

  // Current weight = latest log, or the profile weight if nothing is logged
  const currentWeight =
    sortedLogs.length > 0 ? sortedLogs[0].weight : (profile?.weight ?? null);

  // Starting weight = first log, or the profile weight
  const startWeight =
    sortedLogs.length > 0
      ? sortedLogs[sortedLogs.length - 1].weight
      : (profile?.weight ?? null);

  // Total change since the start
  const change =
    currentWeight !== null && startWeight !== null
      ? currentWeight - startWeight
      : 0;

  // BMI needs the height from the profile
  let bmi = null;
  let bmiCategory = "";

  if (currentWeight !== null && profile?.height) {
    const heightInMeters = profile.height / 100;
    bmi = currentWeight / (heightInMeters * heightInMeters);

    if (bmi < 18.5) bmiCategory = "Underweight";
    else if (bmi < 25) bmiCategory = "Normal";
    else if (bmi < 30) bmiCategory = "Overweight";
    else bmiCategory = "Obese";
  }

  // Distance and progress toward the goal
  const toGoal =
    goalWeight !== null && currentWeight !== null
      ? currentWeight - goalWeight
      : null;

  let progress = 0;

  if (goalWeight !== null && startWeight !== null && currentWeight !== null) {
    const totalNeeded = Math.abs(startWeight - goalWeight);
    const doneSoFar = Math.abs(startWeight - currentWeight);

    if (totalNeeded > 0) {
      // Only count it if moving in the right direction
      const rightDirection =
        (goalWeight < startWeight && currentWeight < startWeight) ||
        (goalWeight > startWeight && currentWeight > startWeight);

      progress = rightDirection ? Math.min(doneSoFar / totalNeeded, 1) : 0;
    } else {
      progress = 1;
    }
  }

  // Runs when the button under "Log Today's Weight" is pressed
  const saveWeight = async () => {
    const newWeight = Number(weightInput);

    if (!weightInput || !Number.isFinite(newWeight) || newWeight <= 0) {
      Alert.alert("Invalid Weight", "Please enter a valid weight in kg.");
      return;
    }

    try {
      if (editingId) {
        // ==================================================
        // UPDATE (U): overwrite the same key with the new weight
        // ==================================================
        const oldLog = weightLogs.find((log) => log.id === editingId);
        const updatedLog = { ...oldLog, weight: newWeight };

        await AsyncStorage.setItem(
          `${WEIGHT_PREFIX}${editingId}`,
          JSON.stringify(updatedLog),
        );

        setWeightLogs(
          weightLogs.map((log) => (log.id === editingId ? updatedLog : log)),
        );
        setEditingId(null);
      } else {
        // ==================================================
        // CREATE (C): save a brand new key for this entry
        // ==================================================
        const newLog = {
          id: Date.now().toString(),
          date: todayKey,
          weight: newWeight,
        };

        await AsyncStorage.setItem(
          `${WEIGHT_PREFIX}${newLog.id}`,
          JSON.stringify(newLog),
        );

        setWeightLogs([...weightLogs, newLog]);
      }

      setWeightInput("");
    } catch (error) {
      Alert.alert("Error", "Unable to save your weight.");
    }
  };

  // Start editing an entry (the Edit button): fills the input, then
  // saveWeight() does the UPDATE
  const startEdit = (log) => {
    setEditingId(log.id);
    setWeightInput(String(log.weight));
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingId(null);
    setWeightInput("");
  };

  // ==================================================
  // DELETE (D): remove one weight entry using removeItem
  // ==================================================
  const deleteWeight = async (id) => {
    try {
      await AsyncStorage.removeItem(`${WEIGHT_PREFIX}${id}`);

      setWeightLogs(weightLogs.filter((log) => log.id !== id));

      // If the deleted entry was being edited, reset the form
      if (editingId === id) {
        cancelEdit();
      }
    } catch (error) {
      Alert.alert("Error", "Unable to delete weight entry.");
    }
  };

  // ==================================================
  // CREATE (C) + UPDATE (U) for the goal weight:
  // setItem creates the key the first time and overwrites it after
  // ==================================================
  const saveGoal = async () => {
    const newGoal = Number(goalInput);

    if (!goalInput || !Number.isFinite(newGoal) || newGoal <= 0) {
      Alert.alert("Invalid Goal", "Please enter a valid goal weight in kg.");
      return;
    }

    try {
      await AsyncStorage.setItem(GOAL_KEY, String(newGoal));
      setGoalWeight(newGoal);
      setGoalInput("");
    } catch (error) {
      Alert.alert("Error", "Unable to save your goal weight.");
    }
  };

  // ==================================================
  // DELETE (D) for the goal weight using removeItem
  // ==================================================
  const deleteGoal = async () => {
    try {
      await AsyncStorage.removeItem(GOAL_KEY);
      setGoalWeight(null);
    } catch (error) {
      Alert.alert("Error", "Unable to remove your goal weight.");
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 30 }}
      keyboardShouldPersistTaps="handled"
    >
      {/* WEIGHT SUMMARY (shows data from READ) */}
      {currentWeight !== null ? (
        <View style={styles.card}>
          <Text style={styles.heading}>Current Weight</Text>

          <Text style={styles.weightText}>{currentWeight} kg</Text>

          <Text>Starting weight: {startWeight} kg</Text>

          <Text>
            Change: {change > 0 ? "+" : ""}
            {change.toFixed(1)} kg
          </Text>

          {bmi !== null && (
            <Text style={styles.info}>
              BMI: {bmi.toFixed(1)} ({bmiCategory})
            </Text>
          )}

          {profile && (
            <Text style={styles.info}>Height: {profile.height} cm</Text>
          )}
        </View>
      ) : (
        <Text style={styles.emptyText}>
          Please set up your profile first, or log your weight below.
        </Text>
      )}

      {/* GOAL PROGRESS */}
      <View style={styles.card}>
        <Text style={styles.heading}>Goal Weight</Text>

        {goalWeight !== null ? (
          <>
            <Text style={styles.weightText}>{goalWeight} kg</Text>

            <Text>
              {toGoal === 0
                ? "You reached your goal!"
                : `${Math.abs(toGoal).toFixed(1)} kg ${
                    toGoal > 0 ? "to lose" : "to gain"
                  }`}
            </Text>

            {/* PROGRESS BAR */}
            <View style={styles.progressBackground}>
              <View
                style={[styles.progressFill, { width: `${progress * 100}%` }]}
              />
            </View>

            <Text style={styles.percentage}>
              {Math.round(progress * 100)}% completed
            </Text>
          </>
        ) : (
          <Text style={styles.info}>No goal weight set yet.</Text>
        )}

        <TextInput
          placeholder="Goal weight (kg)"
          style={styles.input}
          keyboardType="decimal-pad"
          value={goalInput}
          onChangeText={setGoalInput}
        />

        {/* CREATE / UPDATE the goal */}
        <Pressable onPress={saveGoal} style={styles.addButton}>
          <Text style={styles.buttonText}>
            {goalWeight !== null ? "Update Goal" : "Save Goal"}
          </Text>
        </Pressable>

        {/* DELETE the goal */}
        {goalWeight !== null && (
          <Pressable onPress={deleteGoal} style={styles.removeGoalButton}>
            <Text style={styles.buttonText}>Remove Goal</Text>
          </Pressable>
        )}
      </View>

      {/* LOG WEIGHT */}
      <View style={styles.card}>
        <Text style={styles.heading}>
          {editingId ? "Edit Weight" : "Log Today's Weight"}
        </Text>

        <Text>
          {editingId
            ? "Change the weight, then tap Update Weight."
            : `Enter your weight for today (${formatDate(todayKey)}).`}
        </Text>

        <TextInput
          placeholder="Weight in kg (e.g. 65.5)"
          style={styles.input}
          keyboardType="decimal-pad"
          value={weightInput}
          onChangeText={setWeightInput}
        />

        {/* CREATE (Add Weight) or UPDATE (Update Weight) */}
        <Pressable onPress={saveWeight} style={styles.addButton}>
          <Text style={styles.buttonText}>
            {editingId ? "Update Weight" : "Add Weight"}
          </Text>
        </Pressable>

        {editingId && (
          <Pressable onPress={cancelEdit} style={styles.cancelButton}>
            <Text style={styles.buttonText}>Cancel</Text>
          </Pressable>
        )}
      </View>

      {/* WEIGHT HISTORY (shows data from READ) */}
      <View style={styles.card}>
        <Text style={styles.heading}>Weight History</Text>

        {sortedLogs.length === 0 ? (
          <Text style={styles.info}>No weight entries yet.</Text>
        ) : (
          sortedLogs.map((log) => (
            <View key={log.id} style={styles.logItem}>
              <View style={{ flex: 1 }}>
                <Text style={styles.logWeight}>{log.weight} kg</Text>

                <Text style={styles.info}>{formatDate(log.date)}</Text>
              </View>

              {/* UPDATE: loads this entry into the input */}
              <Pressable
                onPress={() => startEdit(log)}
                style={styles.editButton}
              >
                <Text style={styles.buttonText}>Edit</Text>
              </Pressable>

              {/* DELETE: removes this entry */}
              <Pressable
                onPress={() => deleteWeight(log.id)}
                style={styles.deleteButton}
              >
                <Text style={styles.buttonText}>Delete</Text>
              </Pressable>
            </View>
          ))
        )}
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
  emptyText: {
    marginBottom: 15,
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
  weightText: {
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
  removeGoalButton: {
    backgroundColor: "#C62828",
    padding: 12,
    borderRadius: 5,
    alignItems: "center",
    marginTop: 10,
  },
  cancelButton: {
    backgroundColor: "#6B6F76",
    padding: 12,
    borderRadius: 5,
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: {
    color: "white",
    fontWeight: "bold",
  },
  logItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F2F3F5",
    padding: 10,
    borderRadius: 5,
    marginVertical: 5,
    borderWidth: 1,
    borderColor: "#1B1C1E",
  },
  logWeight: {
    fontSize: 16,
    fontWeight: "bold",
  },
  editButton: {
    backgroundColor: "#8596c2",
    padding: 8,
    borderRadius: 5,
    marginRight: 8,
  },
  deleteButton: {
    backgroundColor: "#C62828",
    padding: 8,
    borderRadius: 5,
  },
});

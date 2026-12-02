import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
  Alert,
} from "react-native";

import { useState, useCallback, useEffect } from "react";
import { useFocusEffect } from "expo-router";
import { supabase } from "../../lib/supabase";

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

const getTodayKey = () => {
  const today = new Date();

  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(today.getDate()).padStart(2, "0")}`;
};

const formatDate = (dateKey) => {
  const [year, month, day] = dateKey.split("-");
  return `${months[Number(month) - 1]}, ${Number(day)}, ${year}`;
};

export default function Weight() {
  const [profile, setProfile] = useState(null);
  const [weightLogs, setWeightLogs] = useState([]);
  const [goalWeight, setGoalWeight] = useState(null);

  const [weightInput, setWeightInput] = useState("");
  const [goalInput, setGoalInput] = useState("");
  const [editingId, setEditingId] = useState(null);

  const todayKey = getTodayKey();

  // LOAD DATA FROM SUPABASE
  const loadData = useCallback(async () => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) return;

      const [profileResult, weightResult, goalResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle(),

        supabase
          .from("weight_logs")
          .select("*")
          .eq("user_id", user.id)
          .order("log_date", { ascending: false })
          .order("created_at", { ascending: false }),

        supabase
          .from("weight_goals")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);

      if (profileResult.error) throw profileResult.error;
      if (weightResult.error) throw weightResult.error;
      if (goalResult.error) throw goalResult.error;

      const data = profileResult.data;

      setProfile(
        data
          ? {
              weight: Number(data.weight),
              height: Number(data.height),
            }
          : null,
      );

      setWeightLogs(
        (weightResult.data || []).map((log) => ({
          ...log,
          weight: Number(log.weight),
          date: log.log_date,
        })),
      );

      setGoalWeight(
        goalResult.data ? Number(goalResult.data.goal_weight) : null,
      );
    } catch (error) {
      console.log("Error loading weight data:", error.message);
    }
  }, []);

  // RELOAD WHEN OPENING THE WEIGHT TAB
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  // REALTIME DATABASE SYNC
  useEffect(() => {
    const channel = supabase.channel("weight-screen-changes");

    channel.on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "weight_logs",
      },
      () => loadData(),
    );

    channel.on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "weight_goals",
      },
      () => loadData(),
    );

    channel.on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "profiles",
      },
      () => loadData(),
    );

    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadData]);

  // SORT WEIGHT HISTORY
  const sortedLogs = [...weightLogs].sort((a, b) => {
    const dateComparison = b.date.localeCompare(a.date);

    if (dateComparison !== 0) return dateComparison;

    return String(b.created_at).localeCompare(String(a.created_at));
  });

  // CURRENT AND STARTING WEIGHT
  const currentWeight =
    sortedLogs.length > 0 ? sortedLogs[0].weight : (profile?.weight ?? null);

  const startWeight =
    sortedLogs.length > 0
      ? sortedLogs[sortedLogs.length - 1].weight
      : (profile?.weight ?? null);

  const change =
    currentWeight !== null && startWeight !== null
      ? currentWeight - startWeight
      : 0;

  // BMI CALCULATION
  let bmi = null;
  let bmiCategory = "";

  if (currentWeight !== null && profile?.height > 0) {
    const heightInMeters = profile.height / 100;
    bmi = currentWeight / (heightInMeters * heightInMeters);

    if (bmi < 18.5) bmiCategory = "Underweight";
    else if (bmi < 25) bmiCategory = "Normal";
    else if (bmi < 30) bmiCategory = "Overweight";
    else bmiCategory = "Obese";
  }

  // GOAL PROGRESS
  const toGoal =
    goalWeight !== null && currentWeight !== null
      ? currentWeight - goalWeight
      : null;

  let progress = 0;

  if (goalWeight !== null && startWeight !== null && currentWeight !== null) {
    const totalNeeded = Math.abs(startWeight - goalWeight);
    const doneSoFar = Math.abs(startWeight - currentWeight);

    if (totalNeeded > 0) {
      const rightDirection =
        (goalWeight < startWeight && currentWeight < startWeight) ||
        (goalWeight > startWeight && currentWeight > startWeight);

      progress = rightDirection ? Math.min(doneSoFar / totalNeeded, 1) : 0;
    } else {
      progress = 1;
    }
  }

  // ADD OR UPDATE WEIGHT
  const saveWeight = async () => {
    const newWeight = Number(weightInput);

    if (!weightInput || !Number.isFinite(newWeight) || newWeight <= 0) {
      Alert.alert("Invalid Weight", "Please enter a valid weight in kg.");
      return;
    }

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        Alert.alert("Error", "You must be logged in.");
        return;
      }

      let error;

      if (editingId) {
        const result = await supabase
          .from("weight_logs")
          .update({ weight: newWeight })
          .eq("id", editingId)
          .eq("user_id", user.id);

        error = result.error;
      } else {
        const result = await supabase.from("weight_logs").insert({
          user_id: user.id,
          weight: newWeight,
          log_date: todayKey,
        });

        error = result.error;
      }

      if (error) throw error;

      setWeightInput("");
      setEditingId(null);
      await loadData();
    } catch (error) {
      console.log("Save weight error:", error.message);
      Alert.alert("Error", error.message);
    }
  };

  // EDIT WEIGHT
  const startEdit = (log) => {
    setEditingId(log.id);
    setWeightInput(String(log.weight));
  };

  // CANCEL EDITING
  const cancelEdit = () => {
    setEditingId(null);
    setWeightInput("");
  };

  // DELETE WEIGHT
  const deleteWeight = async (id) => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        Alert.alert("Error", "You must be logged in.");
        return;
      }

      const { error } = await supabase
        .from("weight_logs")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) throw error;

      if (editingId === id) cancelEdit();

      await loadData();
    } catch (error) {
      console.log("Delete weight error:", error.message);
      Alert.alert("Error", error.message);
    }
  };

  // SAVE OR UPDATE GOAL
  const saveGoal = async () => {
    const newGoal = Number(goalInput);

    if (!goalInput || !Number.isFinite(newGoal) || newGoal <= 0) {
      Alert.alert("Invalid Goal", "Please enter a valid goal weight in kg.");
      return;
    }

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        Alert.alert("Error", "You must be logged in.");
        return;
      }

      const { error } = await supabase.from("weight_goals").upsert(
        {
          user_id: user.id,
          goal_weight: newGoal,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );

      if (error) throw error;

      setGoalInput("");
      await loadData();
    } catch (error) {
      console.log("Save goal error:", error.message);
      Alert.alert("Error", error.message);
    }
  };

  // DELETE GOAL
  const deleteGoal = async () => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        Alert.alert("Error", "You must be logged in.");
        return;
      }

      const { error } = await supabase
        .from("weight_goals")
        .delete()
        .eq("user_id", user.id);

      if (error) throw error;

      setGoalWeight(null);
      setGoalInput("");
      await loadData();
    } catch (error) {
      console.log("Delete goal error:", error.message);
      Alert.alert("Error", error.message);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 30 }}
      keyboardShouldPersistTaps="handled"
    >
      {/* WEIGHT SUMMARY */}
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

        <Pressable onPress={saveGoal} style={styles.addButton}>
          <Text style={styles.buttonText}>
            {goalWeight !== null ? "Update Goal" : "Save Goal"}
          </Text>
        </Pressable>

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

      {/* WEIGHT HISTORY */}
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

              <Pressable
                onPress={() => startEdit(log)}
                style={styles.editButton}
              >
                <Text style={styles.buttonText}>Edit</Text>
              </Pressable>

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

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { useState, useCallback } from "react";
import { supabase } from "../../lib/supabase";
import {
  getLocalData,
  saveLocalData,
  queueChange,
} from "../../lib/offlineStorage";
import { syncUserData } from "../../lib/syncService";

export default function Profile() {
  const router = useRouter();

  const [gender, setGender] = useState("");
  const [age, setAge] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [activityLevel, setActivityLevel] = useState("");
  const [fitnessGoal, setFitnessGoal] = useState("");
  const [weightProgress, setWeightProgress] = useState("");

  const getUserId = async () => {
    const { data } = await supabase.auth.getSession();
    return data?.session?.user?.id || null;
  };

  // LOAD PROFILE FROM LOCAL STORAGE.
  const loadProfile = useCallback(async () => {
    try {
      const userId = await getUserId();
      const localData = await getLocalData(userId);
      const data = localData.profile;

      if (data) {
        setGender(data.gender || "");
        setAge(String(data.age || ""));
        setHeight(String(data.height || ""));
        setWeight(String(data.weight || ""));
        setActivityLevel(data.activity_level || "");
        setFitnessGoal(data.fitness_goal || "");
        setWeightProgress(data.weight_progress || "");
      }

      // Account users can sync with Supabase.
      if (userId) {
        await syncUserData(userId);

        const updatedData = await getLocalData(userId);
        const updatedProfile = updatedData.profile;

        if (updatedProfile) {
          setGender(updatedProfile.gender || "");
          setAge(String(updatedProfile.age || ""));
          setHeight(String(updatedProfile.height || ""));
          setWeight(String(updatedProfile.weight || ""));
          setActivityLevel(updatedProfile.activity_level || "");
          setFitnessGoal(updatedProfile.fitness_goal || "");
          setWeightProgress(updatedProfile.weight_progress || "");
        }
      }
    } catch (error) {
      console.log("Profile loading error:", error.message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile]),
  );

  // SAVE PROFILE LOCALLY AND QUEUE CLOUD UPDATE.
  const saveProfile = async () => {
    if (
      !gender ||
      !age ||
      !height ||
      !weight ||
      !activityLevel ||
      !fitnessGoal ||
      !weightProgress
    ) {
      Alert.alert("Incomplete Profile", "Please complete all fields.");
      return;
    }

    const userAge = Number(age);
    const userHeight = Number(height);
    const userWeight = Number(weight);

    if (
      !Number.isFinite(userAge) ||
      !Number.isFinite(userHeight) ||
      !Number.isFinite(userWeight) ||
      userAge < 18 ||
      userHeight <= 0 ||
      userWeight <= 0
    ) {
      Alert.alert(
        "Invalid Information",
        "Please enter valid adult measurements.",
      );
      return;
    }

    // CALCULATE BMR.
    let bmr;

    if (gender === "Male") {
      bmr = 10 * userWeight + 6.25 * userHeight - 5 * userAge + 5;
    } else {
      bmr = 10 * userWeight + 6.25 * userHeight - 5 * userAge - 161;
    }

    // ACTIVITY MULTIPLIER.
    let activityMultiplier = 1.2;

    if (activityLevel === "Lightly Active") activityMultiplier = 1.375;
    if (activityLevel === "Moderately Active") activityMultiplier = 1.55;
    if (activityLevel === "Very Active") activityMultiplier = 1.725;
    if (activityLevel === "Extra Active") activityMultiplier = 1.9;

    const tdee = bmr * activityMultiplier;

    // CALORIE ADJUSTMENT.
    let adjustment = 0;

    if (weightProgress === "Slow") adjustment = 200;
    if (weightProgress === "Moderate") adjustment = 300;
    if (weightProgress === "Fast") adjustment = 500;

    let calorieGoal = tdee;

    if (fitnessGoal === "Deficit") {
      calorieGoal = tdee - adjustment;
    }

    if (fitnessGoal === "Surplus") {
      calorieGoal = tdee + adjustment;
    }

    if (calorieGoal < bmr) {
      Alert.alert(
        "Calorie Target Too Low",
        "This target is below your estimated resting calorie needs. Please choose a slower pace.",
      );
      return;
    }

    try {
      const userId = await getUserId();

      const profileData = {
        user_id: userId,
        gender,
        age: userAge,
        height: userHeight,
        weight: userWeight,
        activity_level: activityLevel,
        fitness_goal: fitnessGoal,
        weight_progress: weightProgress,
        bmr: Math.round(bmr),
        tdee: Math.round(tdee),
        calorie_goal: Math.round(calorieGoal),
        updated_at: new Date().toISOString(),
      };

      // SAVE TO PHONE FIRST.
      await saveLocalData(userId, {
        profile: profileData,
      });

      // QUEUE FOR SUPABASE IF THIS IS AN ACCOUNT.
      if (userId) {
        await queueChange(userId, {
          table: "profiles",
          action: "upsert",
          data: profileData,
        });

        syncUserData(userId).then((result) => {
          if (!result.success) {
            console.log("Profile sync pending:", result.reason);
          }
        });
      }

      Alert.alert("Success", "Your profile has been saved!");

      router.replace("/");
    } catch (error) {
      console.log("Profile saving error:", error.message);
      Alert.alert("Error", "Unable to save your profile.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.backButton}>
        <Pressable
          onPress={() => router.push("../settings")}
          style={styles.backPressable}
        >
          <Text style={styles.backText}>Back</Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.cont}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={styles.header}>Set up your profile</Text>
        <Text style={styles.subtitle}>
          Tell us a little bit about yourself.
        </Text>

        {/* PERSONAL INFORMATION */}
        <View style={styles.parentCard}>
          <View style={styles.childCard}>
            <Text style={styles.title}>Personal Information</Text>
            <Text style={styles.description}>Fill in the fields below.</Text>

            <View>
              <Text style={styles.label}>Gender</Text>

              <Pressable
                onPress={() => setGender("Male")}
                style={[
                  styles.innerButton,
                  gender === "Male" && styles.innerButtonSelected,
                ]}
              >
                <Text style={styles.optionText}>Male</Text>
              </Pressable>

              <Pressable
                onPress={() => setGender("Female")}
                style={[
                  styles.innerButton,
                  gender === "Female" && styles.innerButtonSelected,
                ]}
              >
                <Text style={styles.optionText}>Female</Text>
              </Pressable>

              <Text style={styles.selectedLabel}>
                Gender selected: {gender}
              </Text>
            </View>

            <Text style={styles.label}>Age</Text>
            <TextInput
              placeholder="Age (years)"
              placeholderTextColor="#999"
              style={styles.input}
              keyboardType="number-pad"
              value={age}
              onChangeText={setAge}
            />

            <Text style={styles.label}>Height</Text>
            <TextInput
              placeholder="Height (cm)"
              placeholderTextColor="#999"
              style={styles.input}
              keyboardType="decimal-pad"
              value={height}
              onChangeText={setHeight}
            />

            <Text style={styles.label}>Current Weight</Text>
            <TextInput
              placeholder="Current weight (kg)"
              placeholderTextColor="#999"
              style={styles.input}
              keyboardType="decimal-pad"
              value={weight}
              onChangeText={setWeight}
            />
          </View>
        </View>

        {/* ACTIVITY LEVEL */}
        <View style={styles.parentCard}>
          <View style={styles.childCard}>
            <Text style={styles.title}>Activity Level</Text>
            <Text style={styles.description}>What's your activity level?</Text>

            <Pressable
              onPress={() => setActivityLevel("Sedentary")}
              style={[
                styles.innerButton,
                activityLevel === "Sedentary" && styles.innerButtonSelected,
              ]}
            >
              <Text style={styles.optionText}>Sedentary</Text>
              <Text style={styles.optionDescription}>
                Little or no exercise
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActivityLevel("Lightly Active")}
              style={[
                styles.innerButton,
                activityLevel === "Lightly Active" &&
                  styles.innerButtonSelected,
              ]}
            >
              <Text style={styles.optionText}>Lightly active</Text>
              <Text style={styles.optionDescription}>
                Exercise 1–3 days/week
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActivityLevel("Moderately Active")}
              style={[
                styles.innerButton,
                activityLevel === "Moderately Active" &&
                  styles.innerButtonSelected,
              ]}
            >
              <Text style={styles.optionText}>Moderately active</Text>
              <Text style={styles.optionDescription}>
                Exercise 3–5 days/week
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActivityLevel("Very Active")}
              style={[
                styles.innerButton,
                activityLevel === "Very Active" && styles.innerButtonSelected,
              ]}
            >
              <Text style={styles.optionText}>Very active</Text>
              <Text style={styles.optionDescription}>
                Exercise 6–7 days/week
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActivityLevel("Extra Active")}
              style={[
                styles.innerButton,
                activityLevel === "Extra Active" && styles.innerButtonSelected,
              ]}
            >
              <Text style={styles.optionText}>Extra active</Text>
              <Text style={styles.optionDescription}>
                Very intense exercise or physical labor
              </Text>
            </Pressable>

            <Text style={styles.selectedLabel}>
              Level Selected: {activityLevel}
            </Text>
          </View>
        </View>

        {/* FITNESS GOAL */}
        <View style={styles.parentCard}>
          <View style={styles.childCard}>
            <Text style={styles.title}>Fitness Goal</Text>
            <Text style={styles.description}>What's your goal?</Text>

            <Pressable
              onPress={() => setFitnessGoal("Deficit")}
              style={[
                styles.innerButton,
                fitnessGoal === "Deficit" && styles.innerButtonSelected,
              ]}
            >
              <Text style={styles.optionText}>Calorie deficit</Text>
              <Text style={styles.optionDescription}>Lose weight</Text>
            </Pressable>

            <Pressable
              onPress={() => setFitnessGoal("Maintenance")}
              style={[
                styles.innerButton,
                fitnessGoal === "Maintenance" && styles.innerButtonSelected,
              ]}
            >
              <Text style={styles.optionText}>Maintenance calories</Text>
              <Text style={styles.optionDescription}>Maintain weight</Text>
            </Pressable>

            <Pressable
              onPress={() => setFitnessGoal("Surplus")}
              style={[
                styles.innerButton,
                fitnessGoal === "Surplus" && styles.innerButtonSelected,
              ]}
            >
              <Text style={styles.optionText}>Calorie surplus</Text>
              <Text style={styles.optionDescription}>Gain weight</Text>
            </Pressable>

            <Text style={styles.selectedLabel}>
              Goal Selected: {fitnessGoal}
            </Text>
          </View>
        </View>

        {/* WEEKLY WEIGHT PROGRESS */}
        <View style={styles.parentCard}>
          <View style={styles.childCard}>
            <Text style={styles.title}>Desired Weekly Weight Progress</Text>
            <Text style={styles.description}>What pace do you want?</Text>

            <Pressable
              onPress={() => setWeightProgress("Slow")}
              style={[
                styles.innerButton,
                weightProgress === "Slow" && styles.innerButtonSelected,
              ]}
            >
              <Text style={styles.optionText}>Slow</Text>
            </Pressable>

            <Pressable
              onPress={() => setWeightProgress("Moderate")}
              style={[
                styles.innerButton,
                weightProgress === "Moderate" && styles.innerButtonSelected,
              ]}
            >
              <Text style={styles.optionText}>Moderate</Text>
            </Pressable>

            <Pressable
              onPress={() => setWeightProgress("Fast")}
              style={[
                styles.innerButton,
                weightProgress === "Fast" && styles.innerButtonSelected,
              ]}
            >
              <Text style={styles.optionText}>Fast</Text>
            </Pressable>

            <Text style={styles.selectedLabel}>
              Progress Selected: {weightProgress}
            </Text>
          </View>
        </View>

        <Pressable onPress={saveProfile} style={styles.saveButton}>
          <Text style={styles.saveText}>Save Profile</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#26282B",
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
  cont: {
    flex: 1,
    paddingHorizontal: 16,
  },
  scrollContent: {
    paddingBottom: 30,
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
  parentCard: {
    backgroundColor: "#C9CCD1",
    padding: 10,
    borderRadius: 14,
    marginVertical: 9,
    elevation: 2,
    borderWidth: 2,
    borderColor: "#1B1C1E",
  },
  childCard: {
    backgroundColor: "#C9CCD1",
    padding: 10,
    borderRadius: 12,
  },
  title: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#1B1C1E",
    marginBottom: 5,
  },
  description: {
    fontSize: 13,
    color: "#4A4E54",
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1B1C1E",
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#1B1C1E",
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 15,
    color: "#222222",
    marginBottom: 5,
  },
  innerButton: {
    backgroundColor: "#8596c2",
    borderWidth: 1,
    borderColor: "#1B1C1E",
    padding: 13,
    marginVertical: 5,
    borderRadius: 10,
    elevation: 3,
  },
  innerButtonSelected: {
    backgroundColor: "#DCEBFF",
    borderColor: "dodgerblue",
    borderWidth: 2,
  },
  optionText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1B1C1E",
  },
  optionDescription: {
    fontSize: 13,
    color: "#4A4E54",
    marginTop: 4,
  },
  selectedLabel: {
    fontSize: 12,
    color: "#0B5ED7",
    fontWeight: "600",
    marginTop: 9,
  },
  saveButton: {
    backgroundColor: "#3A3D42",
    padding: 16,
    borderRadius: 11,
    marginVertical: 15,
    alignItems: "center",
    elevation: 2,
    borderWidth: 1,
    borderColor: "#6B6F76",
  },
  saveText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
  },
});

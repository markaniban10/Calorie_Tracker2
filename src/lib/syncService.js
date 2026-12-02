import * as Network from "expo-network";
import { supabase } from "./supabase";
import {
  getLocalData,
  saveLocalData,
  getPendingChanges,
  removePendingChange,
} from "./offlineStorage";

// Check internet connection.
export const isOnline = async () => {
  try {
    const network = await Network.getNetworkStateAsync();

    return (
      network.isConnected === true && network.isInternetReachable !== false
    );
  } catch (error) {
    return false;
  }
};

// Upload one pending change.
const uploadChange = async (userId, change) => {
  const { table, action, data, recordId } = change;

  if (
    (table === "profiles" || table === "weight_goals") &&
    action === "upsert"
  ) {
    const conflictColumn = table === "profiles" ? "user_id" : "user_id";

    const { error } = await supabase
      .from(table)
      .upsert(data, { onConflict: conflictColumn });

    if (error) throw error;
    return;
  }

  if (
    (table === "food_logs" || table === "weight_logs") &&
    action === "upsert"
  ) {
    const { error } = await supabase
      .from(table)
      .upsert(data, { onConflict: "id" });

    if (error) throw error;
    return;
  }

  if (
    (table === "food_logs" || table === "weight_logs") &&
    action === "delete"
  ) {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq("id", recordId)
      .eq("user_id", userId);

    if (error) throw error;
    return;
  }

  if (table === "weight_goals" && action === "delete") {
    const { error } = await supabase
      .from("weight_goals")
      .delete()
      .eq("user_id", userId);

    if (error) throw error;
    return;
  }

  throw new Error(`Unsupported sync change: ${table} / ${action}`);
};

// Merge cloud and local records using their IDs.
const mergeRecords = (cloudRecords = [], localRecords = []) => {
  const records = new Map();

  cloudRecords.forEach((item) => {
    records.set(item.id, item);
  });

  localRecords.forEach((item) => {
    records.set(item.id, item);
  });

  return Array.from(records.values());
};

// Synchronize account data with Supabase.
export const syncUserData = async (userId) => {
  if (!userId) {
    return { success: false, reason: "No signed-in user" };
  }

  if (!(await isOnline())) {
    return { success: false, reason: "No internet connection" };
  }

  try {
    // Verify the current account.
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    const currentUserId = sessionData?.session?.user?.id;

    if (currentUserId !== userId) {
      return { success: false, reason: "User session mismatch" };
    }

    // Upload queued changes first.
    const pendingChanges = await getPendingChanges(userId);

    for (const change of pendingChanges) {
      await uploadChange(userId, change);

      // Remove a change only after a successful upload.
      await removePendingChange(userId, change.id);
    }

    // Download the latest cloud data.
    const [profileResult, foodResult, weightResult, goalResult] =
      await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle(),

        supabase.from("food_logs").select("*").eq("user_id", userId),

        supabase.from("weight_logs").select("*").eq("user_id", userId),

        supabase
          .from("weight_goals")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle(),
      ]);

    if (profileResult.error) throw profileResult.error;
    if (foodResult.error) throw foodResult.error;
    if (weightResult.error) throw weightResult.error;
    if (goalResult.error) throw goalResult.error;

    // Read local data again in case it changed during synchronization.
    const localData = await getLocalData(userId);
    const remainingChanges = await getPendingChanges(userId);

    // Preserve any local records that still have pending uploads.
    const pendingFoodIds = new Set(
      remainingChanges
        .filter(
          (item) => item.table === "food_logs" && item.action === "upsert",
        )
        .map((item) => item.data?.id),
    );

    const pendingWeightIds = new Set(
      remainingChanges
        .filter(
          (item) => item.table === "weight_logs" && item.action === "upsert",
        )
        .map((item) => item.data?.id),
    );

    const localFoodLogs = (localData.foodLogs || []).filter((item) =>
      pendingFoodIds.has(item.id),
    );

    const localWeightLogs = (localData.weightLogs || []).filter((item) =>
      pendingWeightIds.has(item.id),
    );

    const pendingProfile = remainingChanges.find(
      (item) => item.table === "profiles" && item.action === "upsert",
    );

    const pendingGoalDelete = remainingChanges.some(
      (item) => item.table === "weight_goals" && item.action === "delete",
    );

    const pendingGoalUpsert = remainingChanges.find(
      (item) => item.table === "weight_goals" && item.action === "upsert",
    );

    const mergedFoodLogs = mergeRecords(foodResult.data || [], localFoodLogs);

    const mergedWeightLogs = mergeRecords(
      weightResult.data || [],
      localWeightLogs,
    );

    await saveLocalData(userId, {
      profile: pendingProfile?.data || profileResult.data || localData.profile,

      foodLogs: mergedFoodLogs,
      weightLogs: mergedWeightLogs,

      goalWeight: pendingGoalDelete
        ? null
        : (pendingGoalUpsert?.data?.goal_weight ??
          goalResult.data?.goal_weight ??
          localData.goalWeight),
    });

    return { success: true };
  } catch (error) {
    console.log("Sync error:", error.message);

    return {
      success: false,
      reason: error.message,
    };
  }
};

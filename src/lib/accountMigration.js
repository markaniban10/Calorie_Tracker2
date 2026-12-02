import { supabase } from "./supabase";
import { getLocalData, saveLocalData, clearLocalData } from "./offlineStorage";

export const migrateGuestDataToAccount = async (userId) => {
  if (!userId) {
    throw new Error("No account ID found.");
  }

  // Read both guest data and existing account data.
  const guestData = await getLocalData(null);
  const accountData = await getLocalData(userId);

  // Check whether the account already has cloud profile and goal data.
  const [profileResult, goalResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle(),

    supabase
      .from("weight_goals")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  if (profileResult.error) throw profileResult.error;
  if (goalResult.error) throw goalResult.error;

  // Merge guest logs with account logs using their IDs.
  const foodMap = new Map(
    (accountData.foodLogs || []).map((item) => [item.id, item]),
  );

  const weightMap = new Map(
    (accountData.weightLogs || []).map((item) => [item.id, item]),
  );

  const newChanges = [];

  (guestData.foodLogs || []).forEach((item) => {
    if (!item.id || foodMap.has(item.id)) return;

    const migratedItem = {
      ...item,
      user_id: userId,
    };

    foodMap.set(migratedItem.id, migratedItem);

    newChanges.push({
      table: "food_logs",
      action: "upsert",
      data: migratedItem,
    });
  });

  (guestData.weightLogs || []).forEach((item) => {
    if (!item.id || weightMap.has(item.id)) return;

    const migratedItem = {
      ...item,
      user_id: userId,
    };

    weightMap.set(migratedItem.id, migratedItem);

    newChanges.push({
      table: "weight_logs",
      action: "upsert",
      data: migratedItem,
    });
  });

  // Only migrate the guest profile if the account has no profile.
  let finalProfile = accountData.profile;

  if (!finalProfile && !profileResult.data && guestData.profile) {
    finalProfile = {
      ...guestData.profile,
      user_id: userId,
    };

    newChanges.push({
      table: "profiles",
      action: "upsert",
      data: finalProfile,
    });
  }

  // Only migrate the guest goal if the account has no goal.
  let finalGoal = accountData.goalWeight;

  if (finalGoal == null && !goalResult.data && guestData.goalWeight != null) {
    finalGoal = guestData.goalWeight;

    newChanges.push({
      table: "weight_goals",
      action: "upsert",
      data: {
        user_id: userId,
        goal_weight: guestData.goalWeight,
      },
    });
  }

  // Save migrated records and pending uploads under the account.
  await saveLocalData(userId, {
    profile: finalProfile,
    foodLogs: Array.from(foodMap.values()),
    weightLogs: Array.from(weightMap.values()),
    goalWeight: finalGoal,
    pendingChanges: [...(accountData.pendingChanges || []), ...newChanges],
  });

  // Clear guest storage only after the account copy is safely saved.
  await clearLocalData(null);

  return {
    foodLogs: newChanges.filter((item) => item.table === "food_logs").length,
    weightLogs: newChanges.filter((item) => item.table === "weight_logs")
      .length,
  };
};

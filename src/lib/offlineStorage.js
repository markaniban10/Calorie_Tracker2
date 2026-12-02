import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_PREFIX = "@calorie_tracker_";

const emptyData = {
  profile: null,
  foodLogs: [],
  weightLogs: [],
  goalWeight: null,
  pendingChanges: [],
};

// Generate UUIDs for new records created offline.
export const createLocalId = () => {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);

    const value = char === "x" ? random : (random & 0x3) | 0x8;

    return value.toString(16);
  });
};

// Each account gets its own local storage.
const getStorageKey = (userId) => {
  return `${STORAGE_PREFIX}${userId || "guest"}`;
};

// LOAD LOCAL DATA
export const getLocalData = async (userId = null) => {
  try {
    const savedData = await AsyncStorage.getItem(getStorageKey(userId));

    if (!savedData) return { ...emptyData };

    return {
      ...emptyData,
      ...JSON.parse(savedData),
    };
  } catch (error) {
    console.log("Local data loading error:", error.message);
    return { ...emptyData };
  }
};

// SAVE LOCAL DATA
export const saveLocalData = async (userId = null, updates = {}) => {
  try {
    const currentData = await getLocalData(userId);

    const updatedData = {
      ...currentData,
      ...updates,
    };

    await AsyncStorage.setItem(
      getStorageKey(userId),
      JSON.stringify(updatedData),
    );

    return updatedData;
  } catch (error) {
    console.log("Local data saving error:", error.message);
    throw error;
  }
};

// ADD A CHANGE TO THE SYNC QUEUE
export const queueChange = async (userId, change) => {
  const currentData = await getLocalData(userId);

  const newChange = {
    id: createLocalId(),
    ...change,
    created_at: new Date().toISOString(),
  };

  const updatedQueue = [...currentData.pendingChanges, newChange];

  await saveLocalData(userId, {
    pendingChanges: updatedQueue,
  });

  return newChange;
};

// GET CHANGES WAITING TO BE UPLOADED
export const getPendingChanges = async (userId) => {
  const currentData = await getLocalData(userId);

  return currentData.pendingChanges;
};

// REMOVE A SUCCESSFULLY SYNCED CHANGE
export const removePendingChange = async (userId, changeId) => {
  const currentData = await getLocalData(userId);

  const updatedQueue = currentData.pendingChanges.filter(
    (change) => change.id !== changeId,
  );

  await saveLocalData(userId, {
    pendingChanges: updatedQueue,
  });
};

// CLEAR LOCAL DATA
export const clearLocalData = async (userId) => {
  await AsyncStorage.removeItem(getStorageKey(userId));
};

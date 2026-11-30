import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Background } from "expo-router/build/react-navigation/index.js";

export default function ScreenLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: "#eee" },
        headerTitleAlign: "center",
        headerTitleStyle: { fontWeight: "700", fontSize: 25 },
        tabBarActiveTintColor: "black",
      }}
    >
      {/*Today*/}
      <Tabs.Screen
        name="index"
        options={{
          title: "Today",
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={focused ? "calendar" : "calendar-outline"}
              size={size}
              color={color}
            />
          ),
        }}
      />
      {/*Weight*/}
      <Tabs.Screen
        name="weight"
        options={{
          title: "Weight",
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={focused ? "scale" : "scale-outline"}
              size={size}
              color={color}
            />
          ),
        }}
      />

      {/*Settings*/}
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={focused ? "settings" : "settings-outline"}
              size={size}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}

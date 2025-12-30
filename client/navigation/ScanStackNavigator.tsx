import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import ScanScreen from "@/screens/ScanScreen";
import AddProductScreen from "@/screens/AddProductScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type ScanStackParamList = {
  Scan: undefined;
  AddProduct: { scannedData?: { name: string; brand?: string; category?: string; imageUri?: string } };
};

const Stack = createNativeStackNavigator<ScanStackParamList>();

export default function ScanStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Scan"
        component={ScanScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="AddProduct"
        component={AddProductScreen}
        options={{
          headerTitle: "Add Product",
          presentation: "modal",
        }}
      />
    </Stack.Navigator>
  );
}

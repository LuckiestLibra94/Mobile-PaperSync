import React, { useState } from "react";
import { View, StyleSheet, Pressable, Alert, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { TextInput } from "@/components/TextInput";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { HomeStackParamList } from "@/navigation/HomeStackNavigator";
import { API } from "@/lib/api";

type AddProductRouteProp = RouteProp<HomeStackParamList, "AddProduct">;

const CATEGORIES = [
  "Cleaning Supplies",
  "Personal Care",
  "Food & Beverage",
  "Health & Wellness",
  "Baby Products",
  "Pet Supplies",
  "Office Supplies",
  "Other",
];

export default function AddProductScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<AddProductRouteProp>();
  const queryClient = useQueryClient();

  const scannedData = route.params?.scannedData;

  const [name, setName] = useState(scannedData?.name || "");
  const [brand, setBrand] = useState(scannedData?.brand || "");
  const [category, setCategory] = useState(scannedData?.category || "");
  const [notes, setNotes] = useState("");
  const [showCategories, setShowCategories] = useState(false);

  const createProductMutation = useMutation({
    mutationFn: async (productData: any) => {
      const response = await API.products.findOrCreate(productData);
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || "Failed to create product");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user-products"] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    },
    onError: (error: any) => {
      Alert.alert("Error", error.message || "Failed to add product");
    },
  });

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert("Error", "Please enter a product name");
      return;
    }

    createProductMutation.mutate({
      name: name.trim(),
      brand: brand.trim() || null,
      category: category || null,
      notes: notes.trim() || null,
      imageUrl: scannedData?.imageUri || null,
      currentStock: 100,
      totalAmount: 100,
    });
  };

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: insets.bottom + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
    >
      {scannedData?.imageUri ? (
        <View style={[styles.imageContainer, { backgroundColor: theme.backgroundDefault }]}>
          <Image
            source={{ uri: scannedData.imageUri }}
            style={styles.productImage}
            contentFit="cover"
          />
        </View>
      ) : (
        <View style={[styles.imagePlaceholder, { backgroundColor: theme.backgroundDefault }]}>
          <Feather name="camera" size={48} color={theme.textSecondary} />
          <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: Spacing.sm }}>
            No image captured
          </ThemedText>
        </View>
      )}

      <View style={styles.form}>
        <TextInput
          label="Product Name"
          value={name}
          onChangeText={setName}
          placeholder="Enter product name"
        />

        <TextInput
          label="Brand (optional)"
          value={brand}
          onChangeText={setBrand}
          placeholder="Enter brand name"
        />

        <View>
          <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
            Category
          </ThemedText>
          <Pressable
            style={[styles.categorySelector, { backgroundColor: theme.backgroundDefault, borderColor: theme.border }]}
            onPress={() => setShowCategories(!showCategories)}
          >
            <ThemedText type="body" style={!category ? { color: theme.textSecondary } : undefined}>
              {category || "Select a category"}
            </ThemedText>
            <Feather name={showCategories ? "chevron-up" : "chevron-down"} size={20} color={theme.textSecondary} />
          </Pressable>

          {showCategories ? (
            <View style={[styles.categoryList, { backgroundColor: theme.backgroundDefault, borderColor: theme.border }]}>
              {CATEGORIES.map((cat) => (
                <Pressable
                  key={cat}
                  style={[
                    styles.categoryItem,
                    category === cat && { backgroundColor: theme.accentLight },
                  ]}
                  onPress={() => {
                    setCategory(cat);
                    setShowCategories(false);
                  }}
                >
                  <ThemedText type="body" style={category === cat ? { color: theme.accent } : undefined}>
                    {cat}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        <TextInput
          label="Notes (optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="Add any notes about this product"
          multiline
          numberOfLines={3}
          style={styles.notesInput}
        />
      </View>

      <Button
        onPress={handleSave}
        disabled={createProductMutation.isPending}
        style={styles.saveButton}
      >
        {createProductMutation.isPending ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          "Add Product"
        )}
      </Button>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  imageContainer: {
    width: "100%",
    height: 200,
    borderRadius: BorderRadius.md,
    overflow: "hidden",
    marginBottom: Spacing.xl,
  },
  productImage: {
    width: "100%",
    height: "100%",
  },
  imagePlaceholder: {
    width: "100%",
    height: 200,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xl,
  },
  form: {
    gap: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  label: {
    marginBottom: Spacing.xs,
    fontWeight: "500",
  },
  categorySelector: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
  },
  categoryList: {
    marginTop: Spacing.xs,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    overflow: "hidden",
  },
  categoryItem: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  notesInput: {
    height: 80,
    textAlignVertical: "top",
    paddingTop: Spacing.md,
  },
  saveButton: {
    marginTop: "auto",
  },
});

import { ScreenHeader } from "@/shared/ui/ScreenHeader";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Markdown from "react-native-markdown-display";
import { SafeAreaView } from "react-native-safe-area-context";

export default function TermsScreen() {
  const [content, setContent] = useState("Loading terms of service...");

  useEffect(() => {
    fetch(
      "https://raw.githubusercontent.com/som2077/docs-terms-of-service.md/refs/heads/main/README.md",
    )
      .then((res) => res.text())
      .then((text) => setContent(text))
      .catch((err) => {
        console.error(err);
        setContent("Failed to load terms of service.");
      });
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <ScreenHeader title="Terms of Service" />

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Markdown
            style={{
              body: { fontFamily: "BricolageGrotesque_400Regular", fontSize: 15, color: "#8B98A5", lineHeight: 24 },
              heading1: { fontFamily: "BricolageGrotesque_700Bold",
                fontSize: 22,
                fontWeight: "bold",
                color: "#FFFFFF",
                marginBottom: 8,
              },
              heading2: { fontFamily: "BricolageGrotesque_700Bold",
                fontSize: 18,
                fontWeight: "bold",
                color: "#E7E9EA",
                marginTop: 16,
                marginBottom: 8,
              },
              strong: { fontWeight: "bold", color: "#E7E9EA" },
              listItem: { marginVertical: 4 },
            }}
          >
            {content}
          </Markdown>
          <View style={{ height: 40 }} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  safeArea: { flex: 1 },
  scrollContent: { padding: 16 },
  dateText: {
    fontSize: 14,
    color: "#71767B",
    marginBottom: 20,
    fontWeight: "500",
  },
  heading: {
    fontSize: 18,
    fontWeight: "700",
    color: "#E7E9EA",
    marginTop: 24,
    marginBottom: 8,
  },
  paragraph: { fontSize: 15, lineHeight: 24, color: "#8B98A5" },
  bold: { fontWeight: "bold" },
});

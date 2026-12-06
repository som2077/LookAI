import {
  IconAlertTriangle,
  IconRefresh,
  IconServer,
} from "@tabler/icons-react-native";
import { ResizeMode, Video } from "expo-av";
import { StatusBar } from "expo-status-bar";
import React, { Component, ReactNode, useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { create } from "zustand";

// ─── Zustand Error Store ──────────────────────────────────────────────────────

interface ErrorState {
  isOffline: boolean;
  isServerError: boolean;
  hasCrash: boolean;
  crashMessage: string;
  setOffline: (offline: boolean) => void;
  setServerError: (serverError: boolean) => void;
  setCrash: (crash: boolean, message?: string) => void;
  resetAll: () => void;
}

export const useErrorStore = create<ErrorState>((set) => ({
  isOffline: false,
  isServerError: false,
  hasCrash: false,
  crashMessage: "",
  setOffline: (offline) => set({ isOffline: offline }),
  setServerError: (serverError) => set({ isServerError: serverError }),
  setCrash: (crash, message = "") =>
    set({ hasCrash: crash, crashMessage: message }),
  resetAll: () =>
    set({
      isOffline: false,
      isServerError: false,
      hasCrash: false,
      crashMessage: "",
    }),
}));

// ─── ErrorStateView Overlays ───────────────────────────────────────────────────

export function ErrorStateView({ onRetry }: { onRetry: () => Promise<void> }) {
  const isOffline = useErrorStore((state) => state.isOffline);
  const isServerError = useErrorStore((state) => state.isServerError);
  const [retrying, setRetrying] = useState(false);

  const handleRetry = useCallback(async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      await onRetry();
    } catch (err) {
      console.warn("Retry failed", err);
    } finally {
      setRetrying(false);
    }
  }, [onRetry, retrying]);

  if (!isOffline && !isServerError) return null;

  return (
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "#000000",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 99999,
        paddingHorizontal: 24,
      }}
    >
      <StatusBar style="light" />

      <View
        style={{
          width: "100%",
          // backgroundColor: "#FFFFFF",
          // borderRadius: 28,
          // borderWidth: 1,
          // borderColor: "#E2E2EA",
          padding: 24,
          alignItems: "center",
          // shadowColor: "#000",
          // shadowOpacity: 0.03,
          // shadowRadius: 10,
          // shadowOffset: { width: 0, height: 4 },
          // elevation: 3,
        }}
      >
        {/* Rounded Icon Box */}
        {isOffline ? (
          <Video
            source={require("../../../assets/network.webm")}
            style={{ width: 140, height: 140, marginBottom: 20 }}
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay
            isLooping
            isMuted
          />
        ) : (
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: "rgba(244, 33, 46, 0.14)",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 20,
            }}
          >
            <IconServer size={28} color="#F4212E" />
          </View>
        )}

        {/* Text descriptions */}
        <Text
          style={{
            fontSize: 18,
            fontWeight: "800",
            color: "#E7E9EA",
            textAlign: "center",
          }}
        >
          {isOffline ? "Connection Lost" : "Service Unavailable"}
        </Text>

        <Text
          style={{
            fontSize: 12,
            color: "#71767B",
            textAlign: "center",
            marginTop: 8,
            lineHeight: 18,
            fontWeight: "500",
            paddingHorizontal: 12,
            marginBottom: 24,
          }}
        >
          {isOffline
            ? "It looks like you're offline. Please check your internet connection and try again."
            : "Our servers are currently experiencing issues or undergoing maintenance. We will be back online shortly."}
        </Text>

        {/* Action Button */}
        <Pressable
          onPress={handleRetry}
          disabled={retrying}
          style={({ pressed }) => ({
            width: "100%",
            height: 48,
            borderRadius: 14,
            backgroundColor: "#EFF3F4",
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "row",
            gap: 8,
            opacity: pressed || retrying ? 0.9 : 1,
          })}
        >
          {retrying ? (
            <ActivityIndicator size="small" color="#0F1419" />
          ) : (
            <>
              <IconRefresh size={16} color="#0F1419" />
              <Text
                style={{ fontSize: 13, fontWeight: "700", color: "#0F1419" }}
              >
                {isOffline ? "Retry Connection" : "Check Server Status"}
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

// ─── React Error Boundary ─────────────────────────────────────────────────────

interface BoundaryProps {
  children: ReactNode;
  /**
   * Optional screen name label for contextual error logging.
   */
  screen?: string;
}

interface BoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  public state: BoundaryState = {
    hasError: false,
    errorMessage: "",
  };

  public static getDerivedStateFromError(error: Error): BoundaryState {
    return { hasError: true, errorMessage: error.message };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    const screenTag = this.props.screen ?? "AppErrorBoundary";
    console.error(
      `Uncaught runtime error in ${screenTag}:`,
      error,
      errorInfo,
    );
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: "" });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <View
          style={{
            flex: 1,
            backgroundColor: "#000000",
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 24,
          }}
        >
          <StatusBar style="light" />

          <View
            style={{
              width: "100%",
              backgroundColor: "#16181C",
              borderRadius: 28,
              borderWidth: 1,
              borderColor: "#2F3336",
              padding: 24,
              alignItems: "center",
              shadowColor: "#000",
              shadowOpacity: 0.45,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 8 },
              elevation: 8,
            }}
          >
            {/* Warning icon badge */}
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: "rgba(245, 158, 11, 0.16)",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 20,
              }}
            >
              <IconAlertTriangle size={28} color="#F59E0B" />
            </View>

            {/* Error header details */}
            <Text
              style={{
                fontSize: 18,
                fontWeight: "800",
                color: "#E7E9EA",
                textAlign: "center",
              }}
            >
              App Error Occurred
            </Text>

            <Text
              style={{
                fontSize: 12,
                color: "#71767B",
                textAlign: "center",
                marginTop: 8,
                fontWeight: "500",
              }}
            >
              We&apos;re sorry, an unexpected error occurred. Our team has been notified.
            </Text>

            {/* Error Message Trace Box (Only visible in DEV) */}
            {__DEV__ && (
              <View
                style={{
                  width: "100%",
                  backgroundColor: "#0D0E11",
                  borderWidth: 1,
                  borderColor: "#2F3336",
                  borderRadius: 14,
                  padding: 12,
                  marginTop: 16,
                  marginBottom: 24,
                  maxHeight: 140,
                }}
              >
                <ScrollView showsVerticalScrollIndicator={true}>
                  <Text
                    style={{
                      fontSize: 10,
                      fontFamily: "monospace",
                      color: "#F4212E",
                      lineHeight: 14,
                    }}
                  >
                    {this.state.errorMessage || "Unknown rendering breakdown"}
                  </Text>
                </ScrollView>
              </View>
            )}

            {/* Reset / Reload Button */}
            <Pressable
              onPress={this.handleReset}
              style={({ pressed }) => ({
                width: "100%",
                height: 48,
                borderRadius: 14,
                marginTop: __DEV__ ? 0 : 24,
                backgroundColor: "#EFF3F4",
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.9 : 1,
              })}
            >
              <Text
                style={{ fontSize: 13, fontWeight: "700", color: "#0F1419" }}
              >
                Restart App View
              </Text>
            </Pressable>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

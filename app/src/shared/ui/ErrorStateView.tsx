import { FONTS } from "@/shared/constants/fonts";
import { COLORS } from "@/shared/theme/tokens";
import {
  IconAlertTriangle,
  IconRefresh,
  IconServer,
  IconWifiOff,
} from "@tabler/icons-react-native";
import { StatusBar } from "expo-status-bar";
import React, { Component, ReactNode, useCallback, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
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
    <View style={styles.overlay}>
      <StatusBar style="light" />

      <View style={styles.content}>
        <View
          style={[
            styles.iconCircle,
            isOffline ? styles.iconCircleOffline : styles.iconCircleServer,
          ]}
        >
          {isOffline ? (
            <IconWifiOff
              size={28}
              color={COLORS.textPrimary}
              strokeWidth={1.8}
            />
          ) : (
            <IconServer size={28} color={COLORS.danger} strokeWidth={1.8} />
          )}
        </View>

        <Text style={styles.title}>
          {isOffline ? "Connection Lost" : "Service Unavailable"}
        </Text>

        <Text style={styles.subtitle}>
          {isOffline
            ? "You appear to be offline. Check your internet connection and try again."
            : "Our servers are temporarily unavailable. Please try again in a moment."}
        </Text>

        <TouchableOpacity
          onPress={handleRetry}
          disabled={retrying}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={
            isOffline ? "Retry Connection" : "Check Server Status"
          }
          style={[styles.retryButton, retrying ? styles.retryButtonBusy : null]}
        >
          {retrying ? (
            <ActivityIndicator size="small" color={COLORS.ctaWhiteText} />
          ) : (
            <>
              <IconRefresh
                size={16}
                color={COLORS.ctaWhiteText}
                strokeWidth={2.2}
              />
              <Text style={styles.retryButtonText}>
                {isOffline ? "Retry Connection" : "Check Server Status"}
              </Text>
            </>
          )}
        </TouchableOpacity>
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
            <TouchableOpacity
              onPress={this.handleReset}
              activeOpacity={0.85}
              style={[
                styles.boundaryButton,
                { marginTop: __DEV__ ? 0 : 24 },
              ]}
            >
              <Text style={styles.retryButtonText}>Restart App View</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.bgCanvas,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 99999,
    paddingHorizontal: 32,
  },
  content: {
    width: "100%",
    maxWidth: 320,
    alignItems: "center",
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    borderWidth: 1,
  },
  iconCircleOffline: {
    backgroundColor: COLORS.bgElevated,
    borderColor: COLORS.borderGlass,
  },
  iconCircleServer: {
    backgroundColor: COLORS.dangerBg,
    borderColor: "rgba(244, 33, 46, 0.25)",
  },
  title: {
    fontSize: 20,
    fontFamily: FONTS.bold,
    color: COLORS.textPure,
    textAlign: "center",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 24,
  },
  retryButton: {
    height: 46,
    minWidth: 200,
    paddingHorizontal: 24,
    borderRadius: 999,
    backgroundColor: COLORS.ctaWhite,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  retryButtonBusy: {
    opacity: 0.75,
  },
  retryButtonText: {
    fontSize: 14,
    fontFamily: FONTS.bold,
    color: COLORS.ctaWhiteText,
  },
  boundaryButton: {
    width: "100%",
    height: 48,
    borderRadius: 999,
    backgroundColor: COLORS.ctaWhite,
    alignItems: "center",
    justifyContent: "center",
  },
});

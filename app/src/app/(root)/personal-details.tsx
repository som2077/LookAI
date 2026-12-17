import { useOnboardingState } from "@/features/onboarding/model/onboarding-store";
import { useUserProfile } from "@/features/profile/api/useProfile";
import { ScreenHeader } from "@/shared/ui/ScreenHeader";
import {
  IconBleach,
  IconBodyScan,
  IconCalendarMonth,
  IconCameraPlus,
  IconChevronRight,
  IconGenderBigender,
  IconRulerMeasure2,
  IconUserCheck,
} from "@tabler/icons-react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useMemo } from "react";
import {
  Text as RNText,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ─── Types ────────────────────────────────────────────────────────────────────

interface DetailRowConfig {
  key: string;
  title: string;
  subtitle?: string;
  valueText?: string;
  icon: React.ReactNode;
  editable: boolean;
}

interface DetailSectionConfig {
  id: string;
  title: string;
  rows: DetailRowConfig[];
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function PersonalDetailsScreen() {
  const router = useRouter();

  const onboardingState = useOnboardingState();
  const { data: profile } = useUserProfile();

  // Source of truth is user_profiles in Supabase; the local store is a
  // fallback (and the live draft during onboarding edits).
  const nickname = profile?.nickname || onboardingState.nickname || "";
  const age = profile?.age ?? onboardingState.age;
  const height = profile?.height ?? onboardingState.height;
  const gender = profile?.gender || onboardingState.gender || "";
  const bodyType = profile?.body_type || onboardingState.bodyType || "";
  const stylePreferences = profile?.style_preferences?.length
    ? profile.style_preferences
    : onboardingState.stylePreferences;

  const sections = useMemo<DetailSectionConfig[]>(
    () => [
      {
        id: "basic",
        title: "Basic info",
        rows: [
          {
            key: "name",
            title: "Nickname",
            valueText: nickname || "Add nickname",
            icon: <IconUserCheck size={23} color="#FFFFFF" strokeWidth={1.7} />,
            editable: true,
          },
          {
            key: "dob",
            title: "Age",
            valueText: age ? age.toString() : "Add age",
            icon: (
              <IconCalendarMonth size={23} color="#FFFFFF" strokeWidth={1.7} />
            ),
            editable: true,
          },
          {
            key: "gender",
            title: "Gender",
            valueText: gender || "Select",
            icon: (
              <IconGenderBigender size={23} color="#FFFFFF" strokeWidth={1.7} />
            ),
            editable: true,
          },
        ],
      },
      {
        id: "body",
        title: "Body & measurements",
        rows: [
          {
            key: "height",
            title: "Height",
            valueText: height ? `${height} cm` : "Add height",
            icon: (
              <IconRulerMeasure2 size={23} color="#FFFFFF" strokeWidth={1.7} />
            ),
            editable: true,
          },
          {
            key: "bodyType",
            title: "Body type",
            valueText: bodyType
              ? bodyType.charAt(0).toUpperCase() + bodyType.slice(1)
              : "Tap to add",
            icon: <IconBodyScan size={23} color="#FFFFFF" strokeWidth={1.7} />,
            editable: true,
          },
        ],
      },
      {
        id: "style",
        title: "Style & photos",
        rows: [
          {
            key: "style",
            title: "Your style",
            valueText: stylePreferences?.length
              ? stylePreferences.join(", ")
              : "Tap to choose",
            icon: <IconBleach size={23} color="#FFFFFF" strokeWidth={1.7} />,
            editable: true,
          },
          {
            key: "fullLengthPic",
            title: "Full length pic",
            subtitle: "Used for virtual try-on & fit checks",
            valueText: "View / upload",
            icon: (
              <IconCameraPlus size={23} color="#FFFFFF" strokeWidth={1.7} />
            ),
            editable: true,
          },
        ],
      },
    ],
    [nickname, age, gender, height, bodyType, stylePreferences],
  );

  // ── Field Edit ─────────────────────────────────────────────────────────────

  const openEdit = (row: DetailRowConfig) => {
    if (!row.editable) return;
    let route = "";
    switch (row.key) {
      case "name":
      case "username":
        route = "/(root)/onboarding/nickname";
        break;
      case "dob":
        route = "/(root)/onboarding/age";
        break;
      case "height":
        route = "/(root)/onboarding/height";
        break;
      case "gender":
        route = "/(root)/onboarding/gender";
        break;
      case "bodyType":
        route = "/(root)/onboarding/body-type";
        break;
      case "style":
        route = "/(root)/onboarding/style-preference";
        break;
      case "fullLengthPic":
        route = "/(root)/onboarding/full-length-pics";
        break;
      default:
        return;
    }
    router.push(`${route}?fromProfile=true` as any);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#000000" }}>
      <StatusBar style="light" />

      {/* Header */}
      <ScreenHeader title="Personal details" />

      <ScrollView
        style={{ flex: 1, backgroundColor: "#000000" }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: 4,
          paddingBottom: 32,
        }}
      >
        {sections.map((section, idx) => (
          <View key={section.id}>
            {idx > 0 ? <View style={styles.sectionDivider} /> : null}

            <RNText style={styles.sectionTitle}>{section.title}</RNText>

            {section.rows.map((row) => (
              <TouchableOpacity
                key={row.key}
                onPress={() => openEdit(row)}
                activeOpacity={row.editable ? 0.65 : 1}
                disabled={!row.editable}
                style={styles.row}
              >
                <View style={styles.iconWrap}>{row.icon}</View>

                <View style={styles.textWrap}>
                  <RNText style={styles.rowTitle} numberOfLines={1}>
                    {row.title}
                  </RNText>
                  {row.subtitle ? (
                    <RNText style={styles.rowSubtitle}>
                      {row.subtitle}
                    </RNText>
                  ) : null}
                </View>

                <View style={styles.rightWrap}>
                  {row.valueText ? (
                    <RNText
                      style={styles.valueText}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {row.valueText}
                    </RNText>
                  ) : null}
                  {row.editable ? (
                    <IconChevronRight
                      size={19}
                      color="#9CA3AF"
                      strokeWidth={1.8}
                    />
                  ) : null}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ))}

        {/* Footer Note */}
        <View style={styles.footer}>
          <RNText style={styles.footerText}>
            Tap any field to edit your personal information.
          </RNText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  sectionDivider: {
    height: 5,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "#9CA3AF",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
  },
  row: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  iconWrap: {
    width: 28,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  textWrap: {
    flex: 1,
    paddingRight: 10,
  },
  rowTitle: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: "#FFFFFF",
  },
  rowSubtitle: {
    fontSize: 12.5,
    lineHeight: 17,
    fontFamily: "Inter_400Regular",
    color: "#9CA3AF",
    marginTop: 2,
  },
  rightWrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 6,
    maxWidth: "46%",
  },
  valueText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "#9CA3AF",
    flexShrink: 1,
    textAlign: "right",
  },
  footer: {
    alignItems: "center",
    marginTop: 16,
    paddingTop: 20,
    paddingBottom: 12,
    paddingHorizontal: 32,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
  },
  footerText: {
    fontSize: 12.5,
    fontFamily: "Inter_400Regular",
    color: "#71767B",
    textAlign: "center",
    lineHeight: 18,
  },
});

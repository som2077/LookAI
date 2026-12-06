import {
  CalendarPlan,
  useCalendarPlanStore,
} from "@/features/calendar/model/calendar-plan-store";
import { LOTTIE_CALENDAR_URL } from "@/shared/constants/assets";
import { getOccasionIcon } from "@/shared/constants/occasions";
import { formatTimeShort } from "@/shared/utils/date";
import {
  IconClock,
  IconDots,
  IconEdit,
  IconTag,
  IconTrash,
} from "@tabler/icons-react-native";
import { Image as ExpoImage } from "expo-image";
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

export function CalendarPlanBanner({
  onEdit,
  onRemove,
  title,
  plan,
}: {
  onEdit?: () => void;
  onRemove?: () => void;
  title?: string;
  plan: CalendarPlan;
}) {
  const [isPlanDropdownVisible, setIsPlanDropdownVisible] = useState(false);
  const setPlannedOutfit = useCalendarPlanStore((s) => s.setPlannedOutfit);

  return (
    <View
      style={{
        paddingHorizontal: 10,
        marginTop: title ? 20 : 0,
        marginBottom: 9,
      }}
    >
      {title && (
        <Text
          style={{
            fontSize: 19,
            fontWeight: "700",
            color: "#E7E9EA",
            marginBottom: 10,
            marginLeft: 25,
          }}
        >
          {title}
        </Text>
      )}
      <View style={{ paddingHorizontal: title ? 10 : 0 }}>
        <View
          style={{
            backgroundColor: "rgba(22, 24, 28, 0.78)",
            borderWidth: 1,
            borderColor: "rgba(255, 255, 255, 0.12)",
            borderRadius: 24,
            padding: 16,
            flexDirection: "row",
            position: "relative",
          }}
        >
          {/* Left Big Circle */}
          <View
            style={{
              marginRight: 16,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <View
              style={{
                width: 70,
                height: 70,
                borderRadius: 35,
                backgroundColor: "rgba(255, 255, 255, 0.08)",
                borderWidth: 1,
                borderColor: "rgba(255, 255, 255, 0.10)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {getOccasionIcon(
                plan.occasion?.split(",")[0].trim() || "Occasion",
                "#E7E9EA",
                32,
              ) || <IconTag size={32} color="#E7E9EA" />}
            </View>
          </View>

          {/* Content Column */}
          <View style={{ flex: 1, paddingRight: 4 }}>
            {/* Row 1: Title + Pill + Dots */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 7,
              }}
            >
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "500",
                  color: "#E7E9EA",
                  flex: 1,
                  marginRight: 8,
                }}
              >
                {plan.caption || "Hangout with friends..."}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <View
                  style={{
                    backgroundColor: "rgba(255, 255, 255, 0.10)",
                    borderWidth: 1,
                    borderColor: "rgba(255, 255, 255, 0.12)",
                    borderRadius: 12,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    marginRight: 8,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: "#E7E9EA",
                    }}
                  >
                    {plan.createdAt
                      ? formatTimeShort(new Date(plan.createdAt))
                      : "12:42 PM"}
                  </Text>
                </View>
                <View style={{ position: "relative", zIndex: 50 }}>
                  <TouchableOpacity
                    onPress={() =>
                      setIsPlanDropdownVisible(!isPlanDropdownVisible)
                    }
                  >
                    <IconDots size={20} color="#E7E9EA" />
                  </TouchableOpacity>
                  {isPlanDropdownVisible && (
                    <View
                      style={{
                        position: "absolute",
                        top: 25,
                        right: 0,
                        backgroundColor: "#16181C",
                        borderWidth: 1,
                        borderColor: "#2F3336",
                        borderRadius: 12,
                        padding: 8,
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 6 },
                        shadowOpacity: 0.45,
                        shadowRadius: 12,
                        elevation: 8,
                        zIndex: 50,
                        width: 130,
                      }}
                    >
                      {onEdit && (
                        <>
                          <TouchableOpacity
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              paddingVertical: 8,
                              paddingHorizontal: 8,
                            }}
                            onPress={() => {
                              setIsPlanDropdownVisible(false);
                              onEdit();
                            }}
                          >
                            <IconEdit size={18} color="#E7E9EA" />
                            <Text
                              style={{
                                marginLeft: 8,
                                fontSize: 14,
                                color: "#E7E9EA",
                                fontWeight: "500",
                              }}
                            >
                              Edit
                            </Text>
                          </TouchableOpacity>
                          <View
                            style={{
                              height: 1,
                              backgroundColor: "#2F3336",
                              marginVertical: 2,
                            }}
                          />
                        </>
                      )}
                      <TouchableOpacity
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          paddingVertical: 8,
                          paddingHorizontal: 8,
                        }}
                        onPress={() => {
                          setIsPlanDropdownVisible(false);
                          if (onRemove) {
                            onRemove();
                          } else {
                            setPlannedOutfit(null);
                          }
                        }}
                      >
                        <IconTrash size={18} color="#EF4444" />
                        <Text
                          style={{
                            marginLeft: 8,
                            fontSize: 14,
                            color: "#EF4444",
                            fontWeight: "500",
                          }}
                        >
                          Remove
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            </View>

            {/* Row 2: Occasion */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 5,
              }}
            >
              <IconTag size={16} color="#E7E9EA" />
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "600",
                  color: "#E7E9EA",
                  marginLeft: 6,
                }}
              >
                {plan.occasion || "Occasion"}
              </Text>
            </View>

            {/* Row 3: Date/Time + Cluster */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <ExpoImage
                  source={{
                    uri: LOTTIE_CALENDAR_URL,
                  }}
                  style={{ width: 15, height: 15 }}
                  contentFit="contain"
                />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "500",
                    color: "#71767B",
                    marginLeft: 4,
                    marginRight: 12,
                  }}
                >
                  {new Date(plan.time).toLocaleDateString("en-GB")}
                </Text>

                <IconClock size={16} color="#71767B" />
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "500",
                    color: "#E7E9EA",
                    marginLeft: 4,
                  }}
                >
                  {plan.time ? formatTimeShort(new Date(plan.time)) : "3:00 AM"}
                </Text>
              </View>

              {/* Cluster */}
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                {plan.images && plan.images.length > 0 ? (
                  plan.images.slice(0, 5).map((uri: string, index: number) => (
                    <ExpoImage
                      key={index}
                      source={{ uri }}
                      contentFit="cover"
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        borderWidth: 2,
                        borderColor: "#16181C",
                        marginLeft: index === 0 ? 0 : -15,
                        zIndex: 10 - index,
                        backgroundColor: "#202327",
                      }}
                    />
                  ))
                ) : (
                  <View style={{ flexDirection: "row" }}>
                    {[1, 2, 3, 4, 5].map((_, index) => (
                      <View
                        key={index}
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          borderWidth: 2,
                          borderColor: "#16181C",
                          marginLeft: index === 0 ? 0 : -12,
                          zIndex: 10 - index,
                          backgroundColor: "#202327",
                        }}
                      />
                    ))}
                  </View>
                )}
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

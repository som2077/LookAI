import * as ImagePicker from "expo-image-picker";
import { Alert } from "react-native";

const IMAGE_MARKER_REGEX = /\n?\[image:(https?:\/\/[^\]]+|file:\/\/[^\]]+|content:\/\/[^\]]+)\]\s*$/;

/** Encodes an optional uploaded image URL inside `post_comments.content`. */
export function formatCommentWithImage(
  text: string,
  imageUrl?: string | null,
): string {
  const cleanText = text.trim();
  if (!imageUrl) return cleanText;
  return cleanText ? `${cleanText}\n[image:${imageUrl}]` : `[image:${imageUrl}]`;
}

/** Extracts text and optional image URL from a comment's `content` string. */
export function parseCommentWithImage(rawContent: string): {
  text: string;
  imageUrl: string | null;
} {
  if (!rawContent) return { text: "", imageUrl: null };
  const match = rawContent.match(IMAGE_MARKER_REGEX);
  if (!match) return { text: rawContent, imageUrl: null };
  const imageUrl = match[1];
  const text = rawContent.replace(IMAGE_MARKER_REGEX, "").trim();
  return { text, imageUrl };
}

/** Picks an image from the device photo library. Returns the URI or null. */
export async function pickImageFromLibrary(): Promise<string | null> {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.9,
    });
    if (!result.canceled && result.assets?.length > 0) {
      return result.assets[0].uri;
    }
  } catch (error) {
    console.log("Image picker error:", error);
  }
  return null;
}

/** Captures a photo using the device camera after checking permissions. */
export async function takePhotoWithCamera(): Promise<string | null> {
  try {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        "Camera permission needed",
        "Allow camera access in Settings to snap a photo.",
      );
      return null;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.9,
    });
    if (!result.canceled && result.assets?.length > 0) {
      return result.assets[0].uri;
    }
  } catch (error) {
    console.log("Camera error:", error);
  }
  return null;
}

# Privacy Policy for LookAI

**Last Updated:** December 6, 2026

## 1. Introduction
Welcome to LookAI ("we", "our", or "us"). We are committed to protecting your personal information and your right to privacy. This Privacy Policy governs the manner in which LookAI collects, uses, maintains, and discloses information collected from users (each, a "User") of the LookAI mobile application (the "App").

By accessing or using the App, you agree to this Privacy Policy. If you do not agree with our policies and practices, please do not use the App.

## 2. Information We Collect
We collect information that identifies, relates to, describes, or could reasonably be linked, directly or indirectly, with a particular consumer or device ("Personal Information"). We collect the following categories of information:

### A. Information You Provide to Us
- **Account Information:** We use passwordless authentication powered by Supabase Auth (Google OAuth and Email OTP). When you register, we collect your email address and authentication/session identifiers.
- **Profile Information:** We collect information you voluntarily provide to build your profile, such as your display name, username, age, height, gender, body type, style preferences, full-length photos, and aesthetic choices.
- **User Content:** We collect images of your clothing ("Wardrobe Images") and care labels that you upload or capture using your device’s camera. We also collect any text, comments, reactions, or photos you post to the LookAI community feed or enter in AI stylist chats.

### B. Information Collected Automatically
- **Location Data:** With your permission, we collect coarse and/or fine location data from your device to fetch accurate, hyper-local weather forecasts (via Open-Meteo). This is essential for providing weather-appropriate outfit recommendations.
- **Calendar Data (Optional):** With your permission, we read upcoming device calendar events locally to suggest occasion-appropriate outfits.
- **Device & Push Notification Information:** We collect device and notification token data (such as your Firebase Cloud Messaging `fcm_token`) when push notifications are enabled.
- **Usage Data:** We collect product interaction events and AI feature usage counts (via Mixpanel and our `ai_usage_events` logs) such as screens viewed, features used, and Style Score/streak progression.
- **Purchase History:** If you subscribe to Premium Services, we process subscription status and transaction entitlements (via RevenueCat, Apple App Store, and Google Play), without storing your credit card information.

## 3. How We Use Your Information
We use the information we collect for the following business and commercial purposes:
- **Service Provision:** To create and manage your account, digitize your wardrobe, generate AI-powered outfit recommendations, and calculate your Comfort Score based on real-time weather.
- **AI Processing:** To analyze your Wardrobe Images, care labels, fit checks, virtual try-on requests, and stylist chat prompts using third-party AI and image-processing models.
- **Community Features:** To operate the community feed, allow you to share posts, and interact with other users.
- **Personalization:** To tailor the App experience to your specific body type, weather, and style preferences.
- **Analytics & Improvement:** To understand how users interact with the App, monitor AI feature usage, troubleshoot issues, and develop new features.
- **Communication:** To send you push notifications and local reminders regarding your planned outfits, streaks, and social activity (which you can opt out of at any time).
- **Security & Compliance:** To enforce rate limits, prevent abuse, enforce our Terms of Use, and comply with legal obligations.

## 4. Third-Party Service Providers
We rely on trusted third-party providers to operate LookAI. We share data with them strictly for the purposes outlined below:
- **Supabase:** For user authentication (Supabase Auth), database hosting (PostgreSQL), file storage, realtime updates, and serverless Edge Functions.
- **Cloudinary:** For cloud storage, optimization, and CDN delivery of your Wardrobe Images, care labels, community posts, and profile pictures.
- **AI & Image Processing APIs (OpenAI, fal.ai, remove.bg):** To perform clothing vision analysis, care label OCR, fit checks, AI stylist chat, background removal, and virtual try-ons. *Note: Images and prompts are transmitted to these services solely for request fulfillment.*
- **Open-Meteo:** For weather forecasting and geocoding (using geographic coordinates or city names).
- **Upstash Redis:** For per-user Edge Function rate limiting.
- **Mixpanel:** For product analytics and usage telemetry.
- **Firebase Cloud Messaging (Google):** For delivering push notifications.
- **RevenueCat, Apple & Google:** For processing in-app purchases and managing subscription entitlements.

## 5. Data Retention and Deletion
We retain your Personal Information only for as long as is necessary for the purposes set out in this Privacy Policy.
- **Active Accounts:** We keep your profile data, wardrobe images, and community posts as long as your account is active.
- **Account Deletion:** You can delete your account at any time inside the App settings. Account deletion removes your remote media (Cloudinary & Supabase Storage), database records, local device storage, and permanently deletes your authentication account.

## 6. Security of Your Information
We implement administrative, technical, and physical security measures to protect your Personal Information, including PostgreSQL Row-Level Security (RLS) policies in Supabase, JWT verification on Edge Functions, HTTPS/TLS encryption in transit, and local device secure storage for sensitive profile data.

## 7. Your Privacy Rights (GDPR & CCPA)
Depending on your location, you may have the following rights regarding your data:
- **Right to Access:** You can request a copy of the Personal Information we hold about you.
- **Right to Rectification:** You can correct inaccurate or incomplete data via your profile settings.
- **Right to Erasure ("Right to be Forgotten"):** You can delete your account and associated data directly in the App or by contacting us.
- **Right to Restrict/Object:** You can object to our processing of your data for specific purposes.
- **Right to Data Portability:** You can request your data in a structured, commonly used, and machine-readable format.
To exercise these rights, please contact us using the information provided below.

## 8. Children's Privacy
The App is not intended for use by children under the age of 13 (or 16 in certain European jurisdictions). We do not knowingly collect personal information from children. If we become aware that we have collected personal data from a child without parental consent, we will take steps to remove that information and terminate the account.

## 9. Changes to This Privacy Policy
We may update this Privacy Policy from time to time to reflect changes in our practices or for other operational, legal, or regulatory reasons. We will notify you of any material changes by updating the "Last Updated" date and, if necessary, providing a prominent notice within the App. Your continued use of the App following the posting of changes constitutes your acceptance of such changes.

## 10. Contact Us
If you have questions, comments, or concerns about this Privacy Policy or our data practices, please contact us at:
**Email:** support@lookai.com

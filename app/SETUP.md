# Cloth Scan Feature - Setup Guide

This guide covers the setup for the backend Cloth Scanning architecture using Supabase Edge Functions, OpenAI Vision, remove.bg, and Cloudinary.

## 1. Environment Variables & Secrets

You will need accounts and API keys for the following services:

### a. remove.bg

Used for background removal on scanned clothing items.

- Create an account at [remove.bg](https://www.remove.bg/).
- Get your API Key from the dashboard (supports comma-separated keys in `REMOVEBG_API_KEYS` for key rotation).

### b. Cloudinary

Used for storing original and background-removed images with eager CDN transforms (`160×160` thumbnails and `512px` cards).

- Create an account at [Cloudinary](https://cloudinary.com/).
- Get your `cloud_name`, `api_key`, and `api_secret`.
- Your `CLOUDINARY_URL` format: `cloudinary://<api_key>:<api_secret>@<cloud_name>`.

### c. OpenAI

Used for AI vision classification (`gpt-4o-mini` / `gpt-4o`), care label OCR, and fit checks.

- Get your `OPENAI_API_KEY` from the [OpenAI Platform](https://platform.openai.com/).

### d. Supabase

Used for Auth, PostgreSQL database, Storage buckets, and Edge Functions.

- Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `app/.env`.

---

## 2. Deploying the Edge Functions

Set the required server-side secrets in your Supabase project:

```bash
supabase secrets set \
  OPENAI_API_KEY=sk-your_openai_key \
  REMOVEBG_API_KEY=your_removebg_key \
  CLOUDINARY_URL=cloudinary://your_api_key:your_api_secret@your_cloud_name \
  CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Then deploy the scanning and upload Edge Functions:

```bash
supabase functions deploy analyze-cloth-item cloth-label-scan openai-proxy remove-bg cloudinary-signature
```

---

## 3. Database Setup

Push migrations via the Supabase CLI to create `wardrobe_items`, `saved_labels`, `fit_check_analyses`, `ai_usage_events`, and indexes:

```bash
supabase db push
```

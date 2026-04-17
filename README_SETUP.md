# VisionAI: Real-Time Bilingual Object Detection System

## 🚀 Overview
VisionAI is a full-stack AI system that detects objects in real-time, providing detailed specifications and descriptions in both **English** and **Bangla**.

## 🛠 Tech Stack
- **Frontend**: React, Tailwind CSS, Framer Motion
- **AI Engine**: TensorFlow.js (COCO-SSD), Gemini 3 Flash (Object Details)
- **Backend**: Node.js, Express
- **Bilingual**: i18next
- **Database**: Firebase Firestore (Metadata & History)

## 📦 Setup Instructions

### 1. Local Development (Web)
1. Install dependencies:
   ```bash
   npm install
   ```
2. Set your Gemini API Key in `.env`:
   ```bash
   GEMINI_API_KEY=your_key_here
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```

### 2. Desktop Software (Electron)
1. Install Electron:
   ```bash
   npm install electron --save-dev
   ```
2. Start the desktop app (ensure the dev server is running first):
   ```bash
   npx electron electron-main.cjs
   ```

### 3. Production Build
```bash
npm run build
```

## 🔹 Features
- **Bilingual Support**: Toggle between EN/BN instantly.
- **Deep Info**: Fetch lifespan, category, and dimensions for detected objects via Gemini.
- **Privacy**: Real-time detection runs locally in the browser (TensorFlow.js).
- **History**: Historical detection logs synced to the cloud.

## 🇧🇩 বাংলা সহায়তা (Bangla Support)
এই সিস্টেমটি সম্পূর্ণ বাংলা ভাষা সমর্থন করে। আপনি ড্যাশবোর্ডের ডান পাশে থাকা 'Toggle Language' বাটনে ক্লিক করে ভাষা পরিবর্তন করতে পারেন।

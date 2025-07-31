# Environment Variables Setup Guide

## Required Environment Variables

Your AI Life Manager application requires the following environment variables to function properly. Copy the `.env` file to `.env.local` and fill in your actual values.

### 1. Google Gemini AI API Key

**Variable:** `GEMINI_API_KEY`

**How to get it:**
1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the generated API key
5. Paste it as the value for `GEMINI_API_KEY` in your `.env.local` file

**Used for:** AI-powered features including:
- Chat with AI assistant
- Clothing item description generation
- Outfit suggestions
- Financial account analysis

### 2. Firebase Configuration

**Variables:** 
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

**How to get them:**
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or select an existing one
3. Click on "Project Settings" (gear icon)
4. Scroll down to "Your apps" section
5. Click "Add app" and select the web icon (`</>`)
6. Register your app with a nickname (e.g., "AI Life Manager")
7. In the Firebase SDK snippet, you'll see a configuration object with all the values you need

**Used for:**
- User authentication (Google Sign-in)
- Data storage (expenses, tasks, wardrobe items, accounts)
- Real-time data synchronization

### 3. Firebase Services Setup

In addition to the configuration, you need to enable the following Firebase services:

#### Authentication
1. In Firebase Console, go to "Authentication"
2. Click "Get started"
3. Go to "Sign-in method" tab
4. Enable "Google" provider
5. Add your domain to authorized domains

#### Firestore Database
1. Go to "Firestore Database"
2. Click "Create database"
3. Choose "Start in test mode" (for development)
4. Select a location for your database

## Example .env.local File

```env
# AI Life Manager Environment Variables

# ===== GOOGLE GEMINI AI API =====
GEMINI_API_KEY=AIzaSyD...your_actual_api_key_here

# ===== FIREBASE CONFIGURATION =====
VITE_FIREBASE_API_KEY=AIzaSyC...your_firebase_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef123456789

# ===== DEVELOPMENT SETTINGS =====
NODE_ENV=development
```

## Security Notes

- Never commit your `.env.local` file to version control
- Keep your API keys secure and don't share them publicly
- Use Firebase security rules to protect your database in production
- Consider using different Firebase projects for development and production

## Troubleshooting

- If you get "API Key not configured" errors, check that `GEMINI_API_KEY` is set correctly
- If Firebase authentication fails, verify all Firebase variables are set and authentication is enabled
- If you see CORS errors, make sure your domain is added to Firebase authorized domains
- Restart your development server after changing environment variables

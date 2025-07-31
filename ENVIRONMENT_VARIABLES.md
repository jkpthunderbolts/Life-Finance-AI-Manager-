# Environment Variables Reference for AI Life Manager

## Overview
Your AI Life Manager application requires these environment variables to function completely. All sensitive values should be stored in `.env.local` (which is already gitignored).

## Current Status ✅
Your environment variables are now correctly configured in `.env.local`. Here's what each variable does:

## Required Environment Variables

### 1. Google Gemini AI API
```bash
GEMINI_API_KEY=AIzaSyCILPZ_LPVPOdba2kJw0ycpK7OoVGbga80
```
**Purpose:** Powers all AI features including:
- Chat assistant in the Planner tab
- Automatic clothing item description generation  
- Outfit recommendations based on occasion and your wardrobe
- Financial account analysis and insights

**Status:** ✅ Configured
**How to get:** Visit [Google AI Studio](https://aistudio.google.com/app/apikey)

### 2. Firebase Configuration (Authentication & Database)
```bash
VITE_FIREBASE_API_KEY=AIzaSyDEzWggE0XesCrIAlp7Ww0Rv0Ja6zGYpbw
VITE_FIREBASE_AUTH_DOMAIN=shree-e88a1.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=shree-e88a1
VITE_FIREBASE_STORAGE_BUCKET=shree-e88a1.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=472756653727
VITE_FIREBASE_APP_ID=1:472756653727:web:417541eeb4d0c1479c9caa
```

**Purpose:** Enables:
- Google Sign-in authentication
- Secure data storage for all user data
- Real-time synchronization across devices
- User-specific data isolation

**Status:** ✅ Configured
**Project:** shree-e88a1

### 3. Development Settings
```bash
NODE_ENV=development
```
**Purpose:** Sets the application to development mode
**Status:** ✅ Configured

## Firebase Services That Must Be Enabled

To ensure your application works completely, make sure these Firebase services are enabled in your [Firebase Console](https://console.firebase.google.com/project/shree-e88a1):

### 1. Authentication ✅ (Required for Login)
- Go to Authentication → Sign-in method
- Enable "Google" provider
- Add your domain (localhost:5174 for development) to authorized domains

### 2. Firestore Database ✅ (Required for Data Storage)
- Go to Firestore Database → Create database
- Start in "test mode" for development
- Choose your preferred region

### 3. Security Rules (Recommended)
Your Firestore should have these security rules:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only access their own data
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## Application Features and Their Dependencies

| Feature | Environment Variables Used | Firebase Services |
|---------|---------------------------|-------------------|
| **User Login** | All `VITE_FIREBASE_*` | Authentication |
| **Account Management** | All `VITE_FIREBASE_*` | Firestore |
| **Expense Tracking** | All `VITE_FIREBASE_*` | Firestore |
| **Task Management** | All `VITE_FIREBASE_*` | Firestore |
| **Wardrobe Management** | All `VITE_FIREBASE_*` + `GEMINI_API_KEY` | Firestore + Gemini |
| **AI Chat Assistant** | `GEMINI_API_KEY` | Gemini API |
| **Financial Analysis** | `GEMINI_API_KEY` | Gemini API |
| **Outfit Recommendations** | `GEMINI_API_KEY` | Gemini API |

## Troubleshooting

### If login still doesn't work:
1. Check Firebase Console → Authentication → Sign-in method → Google is enabled
2. Verify your domain is in authorized domains
3. Clear browser cache and cookies
4. Check browser console for specific error messages

### If AI features don't work:
1. Verify `GEMINI_API_KEY` is correct
2. Check API key has proper permissions in Google AI Studio
3. Monitor API usage/quotas

### If data doesn't save:
1. Check Firestore Database is created
2. Verify security rules allow user access
3. Check browser network tab for failed requests

## Security Notes
- Never commit `.env.local` to version control ✅ (already in .gitignore)
- Use different Firebase projects for development/production
- Monitor API usage to avoid unexpected charges
- Regularly rotate API keys

## Next Steps
1. Test the login functionality at http://localhost:5174/
2. If login works, test creating an account in the Accounts tab
3. Add some expenses to test the full flow
4. Try the AI chat in the Planner tab

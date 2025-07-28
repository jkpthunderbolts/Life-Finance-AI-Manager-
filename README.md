# AI Life Manager 🤖💰

A comprehensive AI-powered personal management application built with React, TypeScript, Firebase, and Google Gemini AI.

## ✨ Features

- **💰 Financial Management**: Expense tracking, budget management, and income monitoring
- **📊 Analytics**: AI-powered insights and spending analysis
- **✅ Task Management**: Organize and track your daily tasks
- **👗 Wardrobe Management**: Digital wardrobe with AI-powered outfit suggestions
- **📅 Planning**: AI assistant for meal planning and daily scheduling
- **🔐 User Authentication**: Secure Firebase authentication
- **📱 PWA Support**: Installable as a mobile app
- **🌙 Modern UI**: Dark theme with responsive design

## 🚀 Live Demo

**Production URL**: https://shree-e88a1.web.app

## 🏗️ Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS
- **Backend**: Firebase (Firestore, Authentication)
- **AI**: Google Gemini API
- **Charts**: Recharts
- **Build**: Vite
- **Deployment**: Firebase Hosting
- **CI/CD**: GitHub Actions

## 🔧 Local Development

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Firebase account
- Google Gemini API key

### Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ai-life-manager
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   ```bash
   cp .env.example .env.local
   ```
   
   Then edit `.env.local` with your actual API keys:
   ```env
   VITE_GEMINI_API_KEY=your_gemini_api_key
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

4. **Run locally**
   ```bash
   npm run dev
   ```

## 🚀 Deployment

### Firebase Hosting (Recommended)

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Deploy to Firebase**
   ```bash
   npm run deploy
   ```

### Alternative Deployment Options
- **Netlify**: Use `netlify.toml` configuration
- **Vercel**: Connect repository for automatic deployment

## 📋 Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run deploy       # Deploy to Firebase
```

## 🏗️ Project Structure

```
ai-life-manager/
├── components/           # React components
│   ├── Analysis.tsx     # Financial analysis with budget/income
│   ├── Dashboard.tsx    # Main dashboard
│   ├── Tasks.tsx        # Task management
│   ├── Wardrobe.tsx     # Wardrobe management
│   └── ...
├── services/            # API services
│   ├── firebase.ts      # Firebase configuration
│   ├── geminiService.ts # Gemini AI integration
│   └── storageService.ts
├── public/              # Static assets
├── dist/                # Production build
└── docs/                # Documentation
```

## 🔐 Security & Privacy

- All API keys are environment-based (never committed)
- Firebase Security Rules protect user data
- User data is isolated per authenticated user
- HTTPS enforced in production

## 📱 PWA Features

- Installable on mobile devices
- Offline support with service worker
- Native app-like experience
- Custom app icons and splash screens

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes
4. Commit: `git commit -m 'Add feature'`
5. Push: `git push origin feature-name`
6. Submit a pull request

## 📄 Documentation

- **Production Guide**: [PRODUCTION_GUIDE.md](PRODUCTION_GUIDE.md)
- **Deployment Summary**: [PRODUCTION_DEPLOYMENT.md](PRODUCTION_DEPLOYMENT.md)

## 🐛 Issues & Support

If you encounter any issues or need support:
1. Check the [production deployment guide](PRODUCTION_DEPLOYMENT.md)
2. Verify your environment variables are set correctly
3. Check Firebase Console for any service issues

## 📊 Performance

- Bundle size: ~1.5MB gzipped
- First load: < 3s on 3G
- PWA score: 100/100
- Lighthouse performance: 90+

## 🔄 Updates & Maintenance

- Automatic deployment via GitHub Actions
- Firebase hosting with global CDN
- Monitor via Firebase Console
- Regular dependency updates

---

**Made with ❤️ using React, Firebase, and AI**

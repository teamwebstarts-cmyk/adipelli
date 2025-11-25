# Mobile Owner App

Owner mobile application built with React Native (Expo) and TypeScript for the Adipelli platform.

## 🏗️ Project Structure

```
apps/mobile-owner/
├── app/                          # Expo Router pages
│   ├── _layout.tsx              # Root layout
│   ├── index.tsx                # Entry point (redirects to onboarding)
│   ├── onboarding.tsx           # Onboarding screen
│   ├── auth/                    # Authentication flow
│   │   ├── _layout.tsx
│   │   ├── login.tsx
│   │   ├── signup.tsx
│   │   ├── forgot.tsx
│   │   ├── otp.tsx
│   │   └── success.tsx
│   ├── store-setup.tsx          # Store setup wizard (4 steps)
│   ├── store-verification.tsx   # Store verification status
│   └── (main)/                  # Main app after auth
│       └── (tabs)/              # Bottom tab navigation
│           ├── _layout.tsx      # Tab bar configuration
│           ├── home.tsx         # Dashboard
│           ├── inventory.tsx    # Product inventory
│           ├── cart.tsx         # Shopping cart
│           ├── notifications.tsx # Alerts & notifications
│           └── settings.tsx     # App settings
│
├── src/
│   ├── components/
│   │   └── icons/               # Custom icon components
│   │       └── CustomIcons.tsx
│   ├── constants/
│   │   ├── colors.ts            # App color palette
│   │   └── theme.ts             # Theme configuration
│   ├── screens/
│   │   ├── Onboarding/
│   │   │   └── OnboardingScreen.tsx
│   │   ├── Auth/
│   │   │   ├── styles.ts        # Shared auth styles
│   │   │   ├── LoginScreen.tsx
│   │   │   ├── SignUpScreen.tsx
│   │   │   ├── ForgotPasswordScreen.tsx
│   │   │   ├── OTPScreen.tsx
│   │   │   └── SuccessScreen.tsx
│   │   ├── StoreSetup/
│   │   │   └── StoreSetupScreen.tsx
│   │   ├── StoreVerification/
│   │   │   └── StoreVerificationScreen.tsx
│   │   ├── Dashboard/
│   │   │   └── DashboardScreen.tsx
│   │   ├── Inventory/
│   │   │   └── InventoryScreen.tsx
│   │   ├── Cart/
│   │   │   └── CartScreen.tsx
│   │   ├── Notifications/
│   │   │   └── NotificationsScreen.tsx
│   │   └── Settings/
│   │       └── SettingsScreen.tsx
│   └── types/
│       ├── index.ts             # Common types
│       └── navigation.ts        # Navigation types
│
├── assets/                      # Images, fonts, etc.
├── package.json
└── tsconfig.json
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)

### Installation

```bash
cd apps/mobile-owner
npm install
```

### Running the App

```bash
# Start development server
npm start

# Run on iOS
npm run ios

# Run on Android
npm run android

# Run on Web
npm run web
```

## 📱 App Flow

### 1. Onboarding (First Time Users)
- **Route**: `/onboarding`
- 3 slides introducing key features
- Skip option or navigate through slides
- "Get Started" button on final slide → Login

### 2. Authentication Flow
- **Login**: `/auth/login`
- **Sign Up**: `/auth/signup` → OTP verification
- **Forgot Password**: `/auth/forgot` → OTP verification
- **OTP Verification**: `/auth/otp`
- **Success**: `/auth/success`

### 3. Store Setup (New Store Owners)
- **Route**: `/store-setup`
- **Step 1**: Store Information (name, category, description)
- **Step 2**: Location Details (address, coordinates)
- **Step 3**: Document Upload (photos, GST, license)
- **Step 4**: Review & Submit

### 4. Store Verification
- **Route**: `/store-verification`
- View verification status (Pending/Approved/Rejected)
- Timeline of verification process
- Resubmit documents if rejected

### 5. Main App (Bottom Tabs)
- **Home**: `/main/tabs/home` - Dashboard with inventory overview
- **Inventory**: `/main/tabs/inventory` - Product management
- **Cart**: `/main/tabs/cart` - Shopping cart system
- **Notifications**: `/main/tabs/notifications` - Alerts & updates
- **Settings**: `/main/tabs/settings` - App settings

## 🎨 Design System

### Colors
- **Primary**: `#7C3AED` (Purple)
- **Primary Dark**: `#6D28D9`
- **Secondary**: `#F3E8FF`
- **Success**: `#10B981`
- **Warning**: `#F59E0B`
- **Error**: `#EF4444`

### Typography
- **Headers**: 700 weight, varied sizes (24-32px)
- **Body**: 400-600 weight, 14-16px
- **Captions**: 12-14px

## 🔧 Key Technologies

- **React Native**: 0.81.5
- **Expo**: ~54.0
- **Expo Router**: ~6.0 (File-based routing)
- **TypeScript**: ~5.9
- **React**: 19.1.0
- **@expo/vector-icons**: Icon library

## 📂 Navigation Structure

Using **Expo Router** for file-based routing:

- Stack navigation for auth flows
- Tab navigation for main app
- Nested navigation for complex features

## 🔐 Authentication Flow Logic

```
1. User opens app → index.tsx
2. Check if logged in:
   - No → /onboarding → /auth/login
   - Yes → Check if store setup complete:
     - No → /store-setup → /store-verification
     - Yes → Check if verified:
       - Pending → /store-verification
       - Approved → /(main)/(tabs)/home
       - Rejected → /store-verification
```

## 🚧 Future Enhancements

- [ ] Add actual API integration
- [ ] Implement state management (Redux/Zustand)
- [ ] Add persistent storage (AsyncStorage)
- [ ] Implement proper authentication with tokens
- [ ] Add push notifications
- [ ] Add analytics tracking
- [ ] Complete Product Management screens
- [ ] Complete Cart functionality
- [ ] Add offline support
- [ ] Add internationalization (i18n)

## 📝 Notes

- All screens are in TypeScript
- Uses Expo Router for navigation
- Custom icons for branding
- Responsive design for various screen sizes
- Follows React Native best practices

## 🤝 Contributing

Follow the existing code structure and TypeScript conventions when adding new features.

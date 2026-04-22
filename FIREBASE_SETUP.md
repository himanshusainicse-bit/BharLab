# Firebase Google Authentication Setup Guide

BharLab mein Google Login enable karne ke liye yeh steps follow karein:

## Step 1: Firebase Project Banao

1. **Firebase Console** kholo: https://console.firebase.google.com/
2. **"Add project"** pe click karo
3. Project naam do: `BharLab` (ya koi bhi naam)
4. Google Analytics optional hai — skip kar sakte ho
5. **"Create project"** pe click karo

## Step 2: Web App Register Karo

1. Firebase project dashboard mein jao
2. **"Add app"** pe click karo → **Web icon** (`</>`) select karo
3. App nickname do: `BharLab Web`
4. **"Register app"** pe click karo
5. Firebase config object copy karo (yeh dikhega):

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "bharlab-xxxxx.firebaseapp.com",
  projectId: "bharlab-xxxxx",
  storageBucket: "bharlab-xxxxx.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:xxxxxxxxxxxxx"
};
```

6. Is config ko **`firebase-config.js`** file mein paste karo (placeholder values replace karo)

## Step 3: Google Sign-In Enable Karo

1. Firebase Console mein **"Authentication"** section mein jao
2. **"Get started"** pe click karo (agar pehli baar hai)
3. **"Sign-in method"** tab pe jao
4. **"Google"** provider pe click karo
5. **"Enable"** toggle ON karo
6. Support email select karo (apna email)
7. **"Save"** pe click karo

## Step 4: Authorized Domains Add Karo

1. Authentication → Settings → **"Authorized domains"** mein jao
2. Agar local testing kar rahe ho, `localhost` already authorized hoga
3. Agar live deploy kar rahe ho, apna domain add karo (e.g., `bharlab.com`)

## Step 5: Test Karo

1. `login.html` ya `signup.html` kholo browser mein
2. **"Continue with Google"** button pe click karo
3. Google account select karo
4. Login successful hone par homepage pe redirect hoga

## Troubleshooting

### Error: "Firebase SDK not loaded"
- Check karo ki `login.html` aur `signup.html` mein Firebase CDN scripts properly load ho rahe hain
- Browser console check karo for errors

### Error: "This domain is not authorized"
- Firebase Console → Authentication → Settings → Authorized domains mein apna domain add karo

### Error: "API key not valid"
- `firebase-config.js` mein sahi config paste kiya hai ya nahi check karo
- Firebase Console → Project Settings se config dobara copy karo

## Security Notes

- **API Key public hai** — yeh normal hai, Firebase security rules se protect hota hai
- Production mein Firebase Security Rules properly configure karo
- `.env` file use karo agar sensitive data hai (optional for Firebase web)

## Support

Koi problem ho toh:
- Firebase docs: https://firebase.google.com/docs/auth/web/google-signin
- BharLab support: support@bharlab.in

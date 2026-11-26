# LOLA LIVE TV — Setup (Hinglish)

## Project mein kya hai
- `public/index.html` — public streaming page; branding `LOLA LIVE TV` aur Telegram `https://t.me/lolalivetv`.
- `public/admin.html` — admin login aur stream manager.
- `public/admin.js` — add/edit/delete language streams.
- `public/firebase-config.js` — Firebase Web App config yahan paste karna hai.
- `firestore.rules` — public ko sirf enabled stream read karne deta hai; verified admin hi add/edit/delete kar sakta hai.
- `public/app.js` — language buttons aur iframe stream player.

## Step 1 — Firebase project (free start)
1. https://console.firebase.google.com/ par Google account se project banao.
2. Project ke andar Web App add karo. Is starter ZIP mein tumhare Firebase config values already set hain (project `lola-live-tv-a3c60`).
3. Authentication → Sign-in method mein **Email/Password** enable karo.
4. Authentication → Users mein apna admin user add karo. Public sign-up page is project mein nahi hai.
5. Admin email verify karo. Admin panel verified email maangta hai.
6. Firestore Database create karo.

## Step 2 — Firestore security rules
1. `firestore.rules` mein admin email already set hai: `hawkgamingbrasil@gmail.com`.
2. Firebase Console → Firestore Database → Rules mein poori updated rules file paste karke Publish karo.
3. Rules ko `allow read, write: if true` mat banana. Aisa karne se koi bhi stream sources change kar sakta hai.

## Step 3 — Local test / deploy
1. Node.js install ho, phir terminal mein:
   `npm install -g firebase-tools`
2. Project folder ke andar:
   `firebase login`
3. `.firebaserc.example` ko copy karke `.firebaserc` naam do aur `YOUR_FIREBASE_PROJECT_ID` replace karo.
4. Deploy:
   `firebase deploy --only hosting,firestore:rules`
5. Website public hosting URL par milegi. Admin panel `/admin.html` par khulega.

## Step 4 — Stream languages manage karna
1. `/admin.html` kholo aur verified admin email/password se login karo.
2. Language name (jaise Hindi), code (hi), HTTPS iframe/source URL, display order bharo.
3. Add stream dabao. Existing stream edit/delete bhi kar sakte ho.
4. `Show this language` untick karoge to woh public page par nahi dikhega.
5. Original English sample source `https://streamxcricket.pages.dev/eng` sirf initial fallback hai. Firebase connect hone ke baad admin panel se source manage hoga.

## Step 5 — Monetag ads
- Purana `al5sm.com/tag.min.js` script hata diya gaya hai.
- `index.html` mein `monetag-top`, `monetag-below-player`, `monetag-bottom` naam ke teen empty placement slots hain.
- Monetag dashboard se jo exact ad code/tag mile, use uske supported placement ke hisaab se in slots mein lagana hai. Abhi Monetag code intentionally add nahi hai kyunki tumne apna generated code share nahi kiya.
- Ads ko player ke upar overlay, fake play button, ya accidental click zones mein mat lagana. Monetag code bhejne par exact slot aur format match karke integrate kiya ja sakta hai.

## Free-tier aur stream-source notes
- Firebase Spark plan no-cost se start hota hai, lekin Firestore/Hosting ki quota limits hain. Limit cross hone par kuch services billing cycle ke baaki hissa ke liye pause ho sakti hain. Yeh unlimited free hosting nahi hai.
- Video bandwidth is page ke Firebase database se nahi guzarti; iframe external stream provider se load hota hai. External source ka uptime, ads, privacy aur bandwidth us provider par depend karega.
- Sirf aise stream URLs use karo jinhe stream/embed/distribute karne ki permission tumhare paas ho. Yeh starter project stream rights provide nahi karta.
- Firebase Web config browser mein visible hota hai; security Firestore rules se aati hai. Password ya service-account private key kabhi HTML/JS mein mat rakhna.

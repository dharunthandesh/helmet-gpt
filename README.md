# HELMET GPT — Demo Controller (Static Web)

Lightweight static web controller that plays three pre-generated **Piper TTS (`en_US-lessac-medium`)** audio responses directly in the browser. Ready for one-click deployment on **Vercel**.

## Scenarios

1. **Destination selection**
   - Rider: *"Hey Helmet, navigate to Ashok Nagar."*
   - Speaker: *"Navigating to Ashok Nagar. Shall I start navigation?"* (`audio/scenario_1.wav`)
2. **Navigation confirmation**
   - Rider: *"Yes, start navigation."*
   - Speaker: *"Navigation started. Continue straight."* (`audio/scenario_2.wav`)
3. **Distance and ETA** *(scripted demo values — not live GPS)*
   - Rider: *"How far is my destination and when will I reach there?"*
   - Speaker: *"Ashok Nagar is 3.8 kilometres away, and you will reach there in 12 minutes."* (`audio/scenario_3.wav`)

## Deploy on Vercel

1. Import this repository (`dharunthandesh/helmet-gpt`) in Vercel.
2. **Framework Preset:** `Other`
3. **Build Command:** *(leave empty)*
4. **Output Directory:** `.` (default)
5. Click **Deploy**.

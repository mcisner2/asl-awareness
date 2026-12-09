# ASL Awareness Project

Marcos Cisneros and Elijah Jones

A web app that helps people learn American Sign Language (ASL) and about Deaf culture. Users can browse signs, take quizzes (including AI-built ones), track their progress and practice with others over video meet-ups.

**Live site:** https://sign-nd.vercel.app

## Built with

- **Frontend:** React, React Router and Vite, hosted on Vercel
- **Backend:** Parse on Back4App, with Node Cloud Code
- **AI:** a language model called from Cloud Code (Groq, Grok or Gemini)
- **Video calls:** Jitsi Meet

## Project layout

- `src/Shared/Components/`: one folder per feature (Signs, Quiz, Progress, Meetups and so on)
- `cloud/`: server code for AI quizzes, meet-ups and connections
- `public/`: sign photos, videos and logos
- `scripts/`: tests and helper scripts

## Run it locally

1. Install Node 22 or 24, then run `npm install`.
2. Copy `.env.example` to `.env.local` and add the Back4App App ID and JavaScript key.
3. Run `npm run dev` and open http://localhost:5173.

The backend is deployed separately: upload everything in `cloud/` to Back4App Cloud Code. For AI quizzes, set `LLM_PROVIDER` and that provider's API key (for example `GROQ_API_KEY`) in Back4App's environment variables. Never commit keys.

## How to test each user story

Test on the live site or locally. Most stories need an account: choose **Login / Register**. The connection story needs two accounts, so use a normal window and a private window.

### 1. Browse ASL signs
1. Open **Signs**.
2. Search for a letter and change the sort order.
3. **Expected:** matching signs show, and J and Z play as videos.

### 2. Read ASL history
1. Open **History**.
2. **Expected:** a list of history events appears.

### 3. Create an account and manage a profile
1. Register, then open **Profile**.
2. Edit your name and save, then log out.
3. **Expected:** your change is kept, and logged-out visitors are sent to the login page from private pages.

### 4. Take quizzes with animated signs
1. Open **Quiz** and choose **ASL Starter Quiz**.
2. Answer the questions and submit.
3. **Expected:** you see a score and any signs to review. Back on the dashboard, **Previous attempts** lists the result.

### 5. Build a quiz with AI
1. On **Quiz**, type a request such as "5 questions on letters A-F with signs".
2. **Expected:** the new quiz is added to your list and can be taken.

### 6. Track progress and practice weak signs
1. On **Signs**, mark a few signs as learned.
2. Take a quiz and miss some on purpose.
3. Open **Progress**, then choose **Practice these signs**.
4. **Expected:** your numbers update, and the practice quiz includes the signs you missed.

### 7. Schedule and join video meet-ups
1. Open **Meet-ups** and schedule one at least 5 minutes ahead.
2. **Expected:** it appears under upcoming meet-ups, and other users see it within about 15 seconds. The video link shows 15 minutes before the start.

### 8. Connect with other members
1. With two accounts, open the same meet-up. The second user chooses **Who is going**, then **I'm going**.
2. One user chooses **Connect** next to the other's name.
3. The other user opens **Profile** and chooses **Accept**.
4. **Expected:** both users see the connection, without reloading, within about 15 seconds.

### 9. Deploy to Vercel (developer)
1. Push or merge to `main`.
2. **Expected:** Vercel builds automatically, and the live site updates when the deployment shows **Ready**.

## Automated tests

```
node --test scripts/*.test.mjs src/Shared/Components/*/*.test.js
npm run lint
npm run build
```

## More information

- [CHANGELOG.md](CHANGELOG.md): release history
- [MODERATION.md](MODERATION.md): how meet-up reports are handled
- [public/signs/CREDITS.md](public/signs/CREDITS.md): sign photo credits

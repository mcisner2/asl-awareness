# ASL Awareness Project

Marcos Cisneros and Elijah Jones

A website for learning American Sign Language (ASL) and about Deaf culture. You can look up signs, take quizzes, track your progress and set up video meet-ups.

Live site: https://sign-nd.vercel.app

## Tools we used

- React and Vite, hosted on Vercel
- Parse on Back4App for the database and server code
- Groq, Grok or Gemini for AI quizzes
- Jitsi Meet for video calls

## Folders

- `src/Shared/Components/` has one folder for each part of the site
- `cloud/` has the server code
- `public/` has the sign photos, videos and logos
- `scripts/` has helper scripts

## Running it

1. Install Node 22 or 24 and run `npm install`.
2. Copy `.env.example` to `.env.local` and add the Back4App App ID and JavaScript key.
3. Run `npm run dev` and open http://localhost:5173.

The server code is uploaded separately. Upload everything in `cloud/` to Back4App Cloud Code. For AI quizzes, add `LLM_PROVIDER` and the API key (for example `GROQ_API_KEY`) to the environment variables in Back4App.

## Testing the user stories

Most of these need an account, which you can make under Login / Register.

### 1. Look up signs
1. Go to Signs.
2. Search for a letter and change the sort order.
3. The matching signs show up. J and Z play as videos.

### 2. Read ASL history
1. Go to History.
2. A list of events shows up.

### 3. Make an account and edit your profile
1. Register and go to Profile.
2. Change your name, save, and log out.
3. The new name is saved, and private pages now send you to the login page.

### 4. Take a quiz with signs
1. Go to Quiz and pick the ASL Starter Quiz.
2. Answer the questions and submit.
3. You get a score and a list of signs to review. The attempt also shows under Previous attempts.

### 5. Make a quiz with AI
1. On the Quiz page, type something like "5 questions on letters A-F with signs".
2. The new quiz shows up in your list.

### 6. Check progress and practice
1. On Signs, mark a few signs as learned.
2. Take a quiz and get some wrong on purpose.
3. Go to Progress and click Practice these signs.
4. The practice quiz includes the signs you missed.

### 7. Schedule a meet-up
1. Go to Meet-ups and schedule one at least 5 minutes from now.
2. It shows up in the list, and other users see it within about 15 seconds. The video link appears 15 minutes before it starts.

### 8. Connect with someone
You need two accounts for this, so use a normal window and a private window.
1. On the second account, open the meet-up, click Who is going, then I'm going.
2. On one account, click Connect next to the other person's name.
3. On the other account, go to Profile and click Accept.
4. Both accounts show the connection.

### 9. Deploy
1. Push or merge to `main`.
2. Vercel builds the site on its own.

## Other files

- [CHANGELOG.md](CHANGELOG.md)
- [MODERATION.md](MODERATION.md), for handling meet-up reports
- [public/signs/CREDITS.md](public/signs/CREDITS.md), for photo credits

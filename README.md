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

Some of these need an account, which you can make under Login / Register.

### Marcos

#### 1. Deploy to Vercel
1. Push or merge to `main`.
2. Vercel builds the site on its own and updates the live site.

#### 2. Make a quiz with AI
1. Go to Quiz and type something like "5 questions on letters A-F with signs".
2. The new quiz shows up in your list, and you can take it.

#### 3. Save quiz progress and attempts
1. Go to Quiz, take the ASL Starter Quiz and get some wrong on purpose.
2. Open Previous attempts under that quiz to see your score.
3. Go to Progress to see the updated numbers, then click Practice these signs.
4. The practice quiz includes the signs you missed.

### Elijah

#### 1. History page
1. Go to History.
2. A list of ASL history events shows up.

#### 2. Interface
1. Open the home page and click through the pages in the navigation bar.
2. The pages share the same navy and gold style.

#### 3. Jitsi video meet-ups
1. Go to Meet-ups and schedule one at least 5 minutes from now.
2. It shows up in the list, and other users see it within about 15 seconds.
3. From 15 minutes before it starts, click Join the video call. It opens in Jitsi.

## Other files

- [CHANGELOG.md](CHANGELOG.md)
- [MODERATION.md](MODERATION.md), for handling meet-up reports
- [public/signs/CREDITS.md](public/signs/CREDITS.md), for photo credits

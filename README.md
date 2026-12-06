# ASL Awareness Project

Marcos Cisneros and Elijah Jones

## Description

The ASL Awareness Project is a React and Vite web application designed to promote awareness and education about American Sign Language (ASL). The application includes an ASL sign browser, an ASL history timeline, awareness resources, educational content, and Parse-backed data models.

ASL sign images are displayed as 28×28 grayscale images rendered dynamically on an HTML canvas. Sign data is loaded asynchronously from a Parse (Back4App) backend and presented through a searchable, sortable interface. For the purpose of feature 5, we have added authentication and protected routes, which are proved to be working through our home page and user creation, login, and log out process

# How to test 

With the npm run dev command, you can navigate our Feature 5 work and test authentication wiht our login / register component. This will redirect you to two buttons that allow you to either login or create an account. We tested that this connects to Elijah's Back4App and actually creates a user in the database. 

Once you create an account, you automatically log into your account. You get the user component available to you to see info about your user account and also are displayed with the options to either redirect to the home page or log out of your account. We test the authenitication process where a user should be able to see their user profile vs when they log out and they don't have access to it anymore. 






# Feature 6: animated sign quizzes and AI quiz builder

- `/quiz` plays the built-in quiz plus sign questions that use the animated library in `src/Shared/Components/Signs/Library/`.
- The "Build a quiz with AI" widget (login required) calls the `generateQuiz` Cloud Code function in `cloud/`.
- To deploy the backend: upload the files in `cloud/` to Back4App > Cloud Functions and set the LLM variables under Server Settings > Environment Variables: `LLM_PROVIDER` (`grok`, `groq` or `gemini`) plus that provider's key (`XAI_API_KEY`, `GROQ_API_KEY` or `GEMINI_API_KEY`). Optionally `LLM_MODEL` (or `GEMINI_MODEL`) to force a model. Keys must never be committed or exposed to the browser.
- Tests: `node scripts/validate-quiz.test.mjs`, `node scripts/llm-adapter.test.mjs`, `node scripts/learner-context.test.mjs`, and `node --test src/Shared/Components/*/*.test.js`.
- To re-record a motion sign (J, Z): `scripts/make-clip.sh path/to/video.mov j` (needs `brew install ffmpeg`).


# Live updates (Parse Live Query)

Meet-ups, "who is going", and connection requests update for everyone without a refresh.

- **How it works:** the browser listens with Live Query (`src/Shared/useLiveRefresh.js`). Meet-ups are listened to directly. Connections and RSVPs are private, so after a change the server (`cloud/live.js`) leaves a tiny `LiveEvent` row that only the affected person can read (no names or private data), and their page reloads through the normal Cloud Code functions. Blocking is silent on purpose.
- **Without setup it still works:** pages re-check every 15 seconds. The Meet-ups page says "Live" when instant updates are on.
- **To turn instant updates on:**
  1. Back4App > Server Settings > **Web Hosting and Live Query**: activate Web Hosting (pick a subdomain), activate **Live Query**, and select the classes **Meetup** and **LiveEvent**. (Create an empty `LiveEvent` class first so it appears in the list.)
  2. `LiveEvent` class permissions: Authenticated users get **Find** and **Get** only, nothing else.
  3. Add `VITE_PARSE_LIVE_QUERY_URL=wss://<your-subdomain>.b4a.io` to `.env.local` and to Vercel's Environment Variables, then redeploy.
  4. Upload `cloud/live.js` with the rest of `cloud/` (`connections.js` requires it).

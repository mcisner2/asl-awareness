# Changelog

## [Unreleased] - Sprint 1 (Marcos)
### Added
- Live updates: Meet-ups, attendee lists and connection requests/acceptances update for everyone instantly via Parse Live Query (`useLiveRefresh`, `cloud/live.js`), with a 15-second refresh as the fallback
- My Account merged into Profile (one tab: welcome, log out, details, learned signs, connections); `/home` and `/user` redirect to `/profile`
- Fixed "Practice these signs" doing nothing after finishing a practice quiz (the quiz now restarts with the newest weak signs)
- Signs page: loads instantly from the bundled sign data (the database copy refreshes it in the background), fixed-size tiles so marking a sign learned or hiding captions never shifts the layout, and spacing in the filter row
- Sign library (`signLibrary.json`, A-Z) with real photos in `public/signs/` (from Wikimedia Commons, CC BY-SA 3.0, credited in `public/signs/CREDITS.md` and on the quiz pages); J and Z show the starting handshape photo with an animated motion path drawn over it. `AnimatedSign` has a pause control and honors reduced-motion
- Login-only quiz dashboard at `/quiz` listing the starter quiz and the user's saved quizzes; each opens at `/quiz/:quizId`
- `sign-to-letter` and `letter-to-sign` question types, with scoring on submit
- AI quiz builder panel on the dashboard calling the Cloud Code function `generateQuiz` (Gemini); validated quizzes are saved privately to the user's account and added to their list
- Refreshed styling: nav brand, cards, buttons, quiz and chat components
- Feedback loop on the quiz dashboard: a "Recommended for you" card (weak signs with photos and one-click practice), a "Signs to review" box after each quiz, and an AI builder that tailors quizzes to the signs the user misses or has not learned (`cloud/learnerContext.js`, sign IDs only)
- Profile page: compact "Signs you've learned" section listing learned and not-yet-learned signs
- "Previous attempts" dropdown on each quiz card (date, score, best); each submitted attempt is saved to a private `QuizResult` class
- ASL Directory (Signs page) now includes J and Z as motion clips, with search, sort and "Mark as learned" like the other letters
- Browser tab icon (the two hands from the logo) replacing the default Vite icon
- Site logo in the navigation (links home; inverted on the light theme)
- LLM provider switch (`cloud/llm.js`, `cloud/openaiCompat.js`): Grok (xAI) or Groq, alongside Gemini, chosen with `LLM_PROVIDER`
- Faster sign media: J/Z clips re-encoded (790 KB to 175 KB), clips load and play only when on screen, lazy photos, cache headers for `/signs/` in `vercel.json`
- `cloud/` folder (Back4App Cloud Code) and `cloud/quiz.md`, the quiz spec fed to the LLM
- `scripts/validate-quiz.test.mjs` for the quiz validator

## [0.3.0] - 2026-11-06
### Added
- Parse auth service (`authService.jsx`): `createUser`, `loginUser`, `checkUser`, `logoutUser`, and `getCurrentUser`
- Authentication module: menu page, register page, login page, and a shared auth form
- Protected route component, a `/home` gateway page, and a `/user` protected page with a log out button
- Routes for `/auth`, `/auth/register`, `/auth/login`, `/home`, and `/user`
- Navigation shows "My Account" only when a user is logged in

### Changed
- Moved the Signs, History, and authentication code under `src/Shared/Components`
- Removed the unused user and progress model files; authentication now goes through `authService.jsx`


## [0.2.0] - 2026-10-16
### Added
- React Router with Signs and History routes
- Parse models for Sign and User
- Component tree and data model diagrams
### Changed
- Converted HTM/Preact components to React JSX
- Vite config cleanup

# ASL Awareness Project: Plan and Outcome

Marcos Cisneros and Elijah Jones

This records what we finished in release 0.4.0. The two core goals, an **AI quiz builder** and **quizzes with a sign library**, were both completed.

## 1. User and developer stories finished

| Story | Status |
|---|---|
| User builds quizzes via AI (React chat panel, Node Cloud Code, language model API) | Done |
| User takes quizzes using a library of sign photos and videos (`quiz.md` guides the AI) | Done |
| User takes a starter quiz and sees the score | Done |
| Quiz attempts are saved and shown as previous attempts | Done |
| Progress is stored per user, with practice quizzes for weak signs | Done |
| User creates an account and manages a profile | Done |
| User browses the ASL sign directory and history | Done |
| User schedules video meet-ups, with reporting and moderation | Done |
| Members RSVP to meet-ups and connect with each other | Done |
| Developer deploys the site to Vercel from `main` | Done |

## 2. Not finished

- Awareness page of ASL resources.
- Category filter and expanded facts on the History page.
- Word signs (the library covers the letters A to Z).
- Instant updates with Parse Live Query: the code supports it, but we did not enable it, so pages refresh every 15 seconds.
- Keeping `develop` up to date for Vercel preview deploys.

## 3. Decisions

| Decision | Choice | Why |
|---|---|---|
| Frontend host | Vercel | Deploys automatically from GitHub |
| Backend | Back4App with Node Cloud Code | Keeps API keys off the browser and knows who is logged in |
| AI model | Switchable: Groq, Grok or Gemini | Gemini calls kept failing on the free plan |
| Sign media | Wikimedia Commons photos (CC BY-SA 3.0), with our own J and Z videos | Open license, and we found no suitable motion footage |
| Live updates | Refresh every 15 seconds | Live Query required validating a payment card |
| Video calls | Jitsi Meet | Free and needs only a link |

## 4. Architecture

```
React (Vercel)
  |-- Parse SDK -----------> Back4App database
  |-- Parse.Cloud.run() ---> Cloud Code (Node) ---> language model API
  |-- link ----------------> Jitsi Meet
```

For AI quizzes, Cloud Code requires login, limits requests per user, and validates every quiz so it cannot use signs outside the library.

## 5. Data (Parse classes)

| Class | Holds |
|---|---|
| `Sign` | Letter and pixel data |
| `Quiz` | A user's saved quizzes |
| `QuizResult` | Score for each attempt |
| `Progress` | Learned signs, per-sign results and study days |
| `Meetup`, `MeetupReport` | Scheduled meet-ups and reports |
| `MeetupRsvp`, `Connection`, `ContactNote` | Attendance and member connections (server access only) |
| `LiveEvent` | Private "something changed" signals |

Quizzes, attempts and progress are readable only by their owner.

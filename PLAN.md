# Project Plan

Marcos Cisneros and Elijah Jones

## User stories

- Make quizzes with AI
- Take quizzes that use sign photos and videos
- Take a starter quiz and see the score
- See past quiz attempts
- Track progress and practice weak signs
- Make an account and edit a profile
- Browse signs and ASL history
- Schedule video meet-ups and report bad ones
- RSVP to meet-ups and connect with other people
- Deploy to Vercel from `main`

## Choices we made

- Vercel for hosting, since it deploys from GitHub.
- Back4App Cloud Code for the server, so API keys stay out of the browser.
- The AI model can be switched between Groq, Grok and Gemini. Gemini kept failing on the free plan.
- Sign photos come from Wikimedia Commons (CC BY-SA 3.0). We filmed J and Z ourselves.
- Pages refresh every 15 seconds. Live Query needed a payment card.
- Jitsi Meet for video calls because it is free.

## How it fits together

```
React (Vercel)
  |-- Parse SDK -----------> Back4App database
  |-- Parse.Cloud.run() ---> Cloud Code ---> AI model
  |-- link ----------------> Jitsi Meet
```

## Database classes

- `Sign`: letters and pixel data
- `Quiz`: saved quizzes
- `QuizResult`: scores for each attempt
- `Progress`: learned signs and quiz results
- `Meetup` and `MeetupReport`: meet-ups and reports
- `MeetupRsvp`, `Connection` and `ContactNote`: who is going and who is connected
- `LiveEvent`: used to signal updates

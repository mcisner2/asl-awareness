# Meet-up moderation

Meet-ups let logged-in users find each other for video practice. We cannot
verify who anyone is, so this page says who watches for problems and what they
do. Fill in the names, then keep this file in the repo.

- **Moderator:** Elijah Jones
- **Backup:** Marcos Cisneros
- *(Confirm these two names with each other and with the instructor.)*

## What happens automatically (Cloud Code, `cloud/meetups.js`)

- The server sets the host, the display name (first name and last initial), and
  the video room. The browser cannot change them.
- Titles and descriptions are checked, and links are rejected. Video links are
  only ever `https://meet.jit.si/ASLAwareness-<random>`, made by the app.
- One person can schedule at most 5 meet-ups a day.
- Reports can only be created, never edited, and only the Back4App dashboard can
  read them.
- A meet-up reported by 2 different people is hidden from the list until a
  moderator looks at it. (One person reporting twice does not count twice.)
- The Join link only shows from 15 minutes before the start until the end.

## What a person has to do

Check for reports **before every demo and once a day** while meet-ups are live.

1. In Back4App, open **Database -> Browser -> MeetupReport**. Newest first. Each
   row shows the meet-up, who reported it, and the reason.
2. Open the reported row in **Meetup** (use the `meetup` pointer).
3. Decide, and write one line in the log below:
   - **Not a problem:** set `hidden` to `false` if it was auto-hidden. Delete
     nothing.
   - **A problem:** delete the `Meetup` row. The reports can stay.
   - **Repeat or serious problem:** also delete that host's other `Meetup` rows,
     and, if needed, the user in **_User**. Deleting a user is permanent.
4. If a report mentions a threat, harassment, anything involving a minor, or
   feels unsafe: do not investigate or reply. Delete the meet-up, then tell the
   instructor (or campus staff, if your school has a reporting office) the same
   day.

## Limits to be honest about

- Nobody is verified, and the site never labels anyone an expert or as Deaf.
- Anyone who has the video link can join the call. The host can use the call's
  own controls to remove people.
- Jitsi Meet is a third-party service with its own terms and privacy policy.
- Auto-hiding can be abused by two fake accounts. If it happens, unhide the
  meet-up and delete the accounts.

## Log

| Date | Meet-up | Reports | Decision | By |
|---|---|---|---|---|
| | | | | |
// cloud/live.js
// Tiny "something changed" signals that make the app update live.
//
// The browser listens with Parse LiveQuery (see src/Shared/useLiveRefresh.js).
// Meet-ups can be listened to directly. Connections and RSVPs cannot: those
// classes are private on purpose (no browser access). So after a change, the
// server leaves a LiveEvent row that ONLY the affected person can read, and
// their page reloads through the normal, rule-checked Cloud Code functions.
//
// A LiveEvent never contains names or any private data, just who it is for and
// a short type, so it is safe even if someone looks at it.
//
// LiveEvent columns: toUserId (String), type (String), meetupId (String)
// Back4App: add LiveEvent (and Meetup) to the Live Query classes, and give
// Authenticated users Find/Get only on LiveEvent (no Create/Update/Delete).

const MASTER = { useMasterKey: true };
const HOUR = 60 * 60 * 1000;
const CLEANUP_EVERY = 10 * 60 * 1000;

let lastCleanup = 0;

// old signals are useless after a few minutes; remove them now and then
function cleanup() {
  if (Date.now() - lastCleanup < CLEANUP_EVERY) return;
  lastCleanup = Date.now();
  const query = new Parse.Query("LiveEvent");
  query.lessThan("createdAt", new Date(Date.now() - HOUR));
  query.limit(100);
  query
    .find(MASTER)
    .then((rows) => (rows.length ? Parse.Object.destroyAll(rows, MASTER) : null))
    .catch(() => {}); // cleaning up must never break a request
}

// Tell one person "something changed for you". Never throws: a failed signal
// must not fail the action that caused it (the page still refreshes on a timer).
async function notify(userId, type, meetupId = "") {
  if (!userId) return;
  try {
    const row = new Parse.Object("LiveEvent");
    row.set("toUserId", String(userId));
    row.set("type", String(type));
    if (meetupId) row.set("meetupId", String(meetupId));
    const acl = new Parse.ACL(); // starts with no access for anyone
    acl.setPublicReadAccess(false);
    acl.setReadAccess(String(userId), true); // only the recipient can see it
    row.setACL(acl);
    await row.save(null, MASTER);
    cleanup();
  } catch (err) {
    console.warn("live notify failed:", err.message);
  }
}

// Everyone looking at the meet-ups list gets a LiveQuery "update" for this
// meet-up when its liveTick changes, so their attendee lists reload.
async function touchMeetup(meetup) {
  try {
    meetup.set("liveTick", Date.now());
    await meetup.save(null, MASTER); // the Meetup save rule lets trusted code through
  } catch (err) {
    console.warn("live touch failed:", err.message);
  }
}

module.exports = { notify, touchMeetup };

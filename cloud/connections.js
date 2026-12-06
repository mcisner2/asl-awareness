// cloud/connections.js
// Cloud Code for "I'm going" and member-to-member connections.
// Load it from cloud/main.js with:   require("./connections.js");
//
// Everything here runs with the master key and the classes below have NO
// browser access (class permissions all off, empty ACLs), so the browser can
// only do what these functions allow. The rules live in connectionRules.js.
//
// Classes (all private):
//   MeetupRsvp:  meetupId (String), userId (String), name (String)
//   Connection:  fromId, toId, pairKey, status ("pending" | "accepted" |
//                "blocked"), blockedBy (all String)
//   ContactNote: userId (String), note (String)

const rules = require("./connectionRules");
const { notify, touchMeetup } = require("./live");

const MASTER = { useMasterKey: true };
const DAY = 24 * 60 * 60000;
const MAX_ATTENDEES = 30;

const fail = (code, message) => new Parse.Error(code, message);
const bad = (message) => fail(Parse.Error.VALIDATION_ERROR, message);

function requireUser(request) {
  if (!request.user) throw fail(Parse.Error.INVALID_SESSION_TOKEN, "You must be logged in.");
  return request.user;
}

function privateRow(className, values) {
  const row = new Parse.Object(className);
  Object.entries(values).forEach(([key, value]) => row.set(key, value));
  row.setACL(new Parse.ACL()); // empty: only the master key can read it
  return row;
}

async function getMeetup(meetupId) {
  const meetup = await new Parse.Query("Meetup").get(String(meetupId || ""), MASTER).catch(() => null);
  if (!meetup || meetup.get("hidden")) throw bad("That meet-up was not found.");
  return meetup;
}

const findPair = (a, b) => {
  const query = new Parse.Query("Connection");
  query.equalTo("pairKey", rules.pairKey(a, b));
  return query.first(MASTER);
};

const plainRow = (row) =>
  row && {
    fromId: row.get("fromId"),
    toId: row.get("toId"),
    status: row.get("status"),
    blockedBy: row.get("blockedBy") || "",
  };

// ids of every meet-up this person hosts or is going to
async function meetupIdsFor(userId) {
  const going = new Parse.Query("MeetupRsvp");
  going.equalTo("userId", userId);
  going.limit(200);
  const hosting = new Parse.Query("Meetup");
  hosting.equalTo("host", Parse.User.createWithoutData(userId));
  hosting.limit(200);
  const [rsvps, hosted] = await Promise.all([going.find(MASTER), hosting.find(MASTER)]);
  return new Set([...rsvps.map((r) => r.get("meetupId")), ...hosted.map((m) => m.id)]);
}

async function sharesMeetup(a, b) {
  const [mine, theirs] = await Promise.all([meetupIdsFor(a), meetupIdsFor(b)]);
  return [...mine].some((id) => theirs.has(id));
}

async function namesFor(ids) {
  const names = new Map();
  const unique = [...new Set(ids)];
  if (!unique.length) return names;
  const query = new Parse.Query(Parse.User);
  query.containedIn("objectId", unique);
  query.select("firstName", "lastName");
  query.limit(200);
  (await query.find(MASTER)).forEach((u) =>
    names.set(u.id, rules.displayName(u.get("firstName"), u.get("lastName")))
  );
  return names;
}

// ---------- "I'm going" ----------
Parse.Cloud.define("setRsvp", async (request) => {
  const user = requireUser(request);
  const meetup = await getMeetup(request.params.meetupId);
  const going = request.params.going === true;

  const query = new Parse.Query("MeetupRsvp");
  query.equalTo("meetupId", meetup.id);
  query.equalTo("userId", user.id);
  const existing = await query.first(MASTER);

  if (!going) {
    if (existing) {
      await existing.destroy(MASTER);
      await touchMeetup(meetup); // live: everyone's attendee list updates
    }
    return { going: false };
  }
  if (existing || meetup.get("host")?.id === user.id) return { going: true };

  const endsAt = meetup.get("startsAt").getTime() + meetup.get("durationMin") * 60000;
  if (endsAt < Date.now()) throw bad("This meet-up has already ended.");

  const count = new Parse.Query("MeetupRsvp");
  count.equalTo("meetupId", meetup.id);
  if ((await count.count(MASTER)) >= MAX_ATTENDEES) throw bad("This meet-up is full.");

  await privateRow("MeetupRsvp", {
    meetupId: meetup.id,
    userId: user.id,
    name: rules.displayName(user.get("firstName"), user.get("lastName")),
  }).save(null, MASTER);
  await touchMeetup(meetup); // live: everyone's attendee list updates
  return { going: true };
});

// who is going, and how each person relates to the caller
Parse.Cloud.define("listAttendees", async (request) => {
  const user = requireUser(request);
  const meetup = await getMeetup(request.params.meetupId);

  const query = new Parse.Query("MeetupRsvp");
  query.equalTo("meetupId", meetup.id);
  query.limit(100);
  const rsvps = await query.find(MASTER);

  const hostId = meetup.get("host")?.id;
  const people = new Map();
  if (hostId) people.set(hostId, { name: meetup.get("hostName") || "A member", isHost: true });
  rsvps.forEach((r) => {
    if (!people.has(r.get("userId"))) people.set(r.get("userId"), { name: r.get("name") || "A member", isHost: false });
  });
  const going = people.has(user.id);
  people.delete(user.id);

  const ids = [...people.keys()];
  const byOther = new Map();
  if (ids.length) {
    const links = new Parse.Query("Connection");
    links.containedIn("pairKey", ids.map((id) => rules.pairKey(user.id, id)));
    (await links.find(MASTER)).forEach((r) => {
      const other = r.get("fromId") === user.id ? r.get("toId") : r.get("fromId");
      byOther.set(other, plainRow(r));
    });
  }

  const attendees = [];
  for (const id of ids) {
    const connection = rules.visibleStatus(byOther.get(id), user.id);
    if (connection === null) continue; // blocked either way: hidden
    attendees.push({ userId: id, name: people.get(id).name, isHost: people.get(id).isHost, connection });
  }
  return { going, attendees };
});

// ---------- connections ----------
Parse.Cloud.define("sendConnectionRequest", async (request) => {
  const user = requireUser(request);
  const toId = String(request.params.toUserId || "");

  const recent = new Parse.Query("Connection");
  recent.equalTo("fromId", user.id);
  recent.greaterThan("createdAt", new Date(Date.now() - DAY));

  const [existing, requestsToday, shared] = await Promise.all([
    findPair(user.id, toId),
    recent.count(MASTER),
    toId && toId !== user.id ? sharesMeetup(user.id, toId) : false,
  ]);
  const problem = rules.checkNewRequest({
    fromId: user.id,
    toId,
    existing: plainRow(existing),
    requestsToday,
    sharesMeetup: shared,
  });
  if (problem) throw bad(problem);

  await privateRow("Connection", {
    fromId: user.id,
    toId,
    pairKey: rules.pairKey(user.id, toId),
    status: "pending",
    blockedBy: "",
  }).save(null, MASTER);
  await notify(toId, "connection"); // live: it shows up for them right away
  return { ok: true };
});

Parse.Cloud.define("respondToConnection", async (request) => {
  const user = requireUser(request);
  const action = String(request.params.action || "");
  const row = await new Parse.Query("Connection")
    .get(String(request.params.connectionId || ""), MASTER)
    .catch(() => null);

  const problem = rules.checkAction({ row: plainRow(row), userId: user.id, action });
  if (problem) throw bad(problem);

  const otherId = row.get("fromId") === user.id ? row.get("toId") : row.get("fromId");
  if (action === "accept") {
    row.set("status", "accepted");
    await row.save(null, MASTER);
  } else {
    await row.destroy(MASTER); // decline, cancel, remove, unblock
  }
  // live: the other person's page updates. Unblocking stays silent, and so does
  // blocking (see blockUser), so nobody learns they were blocked.
  if (action !== "unblock") await notify(otherId, "connection");
  return { ok: true };
});

Parse.Cloud.define("blockUser", async (request) => {
  const user = requireUser(request);
  const toId = String(request.params.userId || "");
  const existing = await findPair(user.id, toId);
  if (existing && existing.get("status") === "blocked") return { ok: true };

  const shared = existing || !toId || toId === user.id ? false : await sharesMeetup(user.id, toId);
  const problem = rules.checkBlock({ fromId: user.id, toId, existing: plainRow(existing), sharesMeetup: shared });
  if (problem) throw bad(problem);

  if (existing) {
    existing.set("status", "blocked");
    existing.set("blockedBy", user.id);
    await existing.save(null, MASTER);
  } else {
    await privateRow("Connection", {
      fromId: user.id,
      toId,
      pairKey: rules.pairKey(user.id, toId),
      status: "blocked",
      blockedBy: user.id,
    }).save(null, MASTER);
  }
  return { ok: true };
});

Parse.Cloud.define("listConnections", async (request) => {
  const user = requireUser(request);
  const asFrom = new Parse.Query("Connection");
  asFrom.equalTo("fromId", user.id);
  const asTo = new Parse.Query("Connection");
  asTo.equalTo("toId", user.id);
  const rows = await Parse.Query.or(asFrom, asTo).limit(200).find(MASTER);

  const otherId = (r) => (r.get("fromId") === user.id ? r.get("toId") : r.get("fromId"));
  const names = await namesFor(rows.map(otherId));

  // a connection's note is shown only to the person they connected with
  const notes = new Map();
  const connectedIds = rows.filter((r) => r.get("status") === "accepted").map(otherId);
  if (connectedIds.length) {
    const query = new Parse.Query("ContactNote");
    query.containedIn("userId", connectedIds);
    (await query.find(MASTER)).forEach((n) => notes.set(n.get("userId"), n.get("note") || ""));
  }

  const out = { connected: [], incoming: [], outgoing: [], blocked: [] };
  for (const r of rows) {
    const id = otherId(r);
    const person = { id: r.id, userId: id, name: names.get(id) || "A member" };
    const status = r.get("status");
    if (status === "accepted") out.connected.push({ ...person, note: notes.get(id) || "" });
    else if (status === "pending") (r.get("fromId") === user.id ? out.outgoing : out.incoming).push(person);
    else if (status === "blocked" && r.get("blockedBy") === user.id) out.blocked.push(person);
  }
  return out;
});

// ---------- the optional contact note ----------
Parse.Cloud.define("getContactNote", async (request) => {
  const user = requireUser(request);
  const query = new Parse.Query("ContactNote");
  query.equalTo("userId", user.id);
  const row = await query.first(MASTER);
  return { note: row ? row.get("note") || "" : "" };
});

Parse.Cloud.define("setContactNote", async (request) => {
  const user = requireUser(request);
  const note = rules.cleanNote(request.params.note);
  const query = new Parse.Query("ContactNote");
  query.equalTo("userId", user.id);
  const existing = await query.first(MASTER);
  if (existing) {
    existing.set("note", note);
    await existing.save(null, MASTER);
  } else {
    await privateRow("ContactNote", { userId: user.id, note }).save(null, MASTER);
  }
  return { note };
});
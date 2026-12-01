// cloud/meetups.js
// Server-side rules for the meet-up feature (Back4App Cloud Code).
//
// The browser can be modified by anyone, so the rules that protect people live
// here, where they cannot be skipped:
//   - the host, host name, and room name are set by the server, never trusted
//   - titles, times, lengths, and levels are validated, and links are rejected
//   - each person can schedule at most MAX_MEETUPS_PER_DAY meet-ups a day
//   - reports can only be created (never edited), and only the master key
//     (the Back4App dashboard) can read them
//   - a meet-up is hidden automatically after reports from HIDE_AFTER_REPORTS
//     different people, until a moderator looks at it
//
// Keep the rules in sync with src/Shared/Components/Meetups/meetupRules.js.
// Load this file from cloud/main.js with:   require("./meetups.js");
// Cloud Code is shared by every environment on this Back4App app, so deploy it
// together with Marcos.

const crypto = require("crypto");

const LEVELS = ["Beginner practice", "Practice (any level)", "Conversation", "Culture discussion"];
const DURATIONS = [30, 45, 60, 90];
const ROOM_PATTERN = /^ASLAwareness-[0-9a-f]{24}$/;
const LINK_PATTERN = /https?:\/\/|www\./i;
const MAX_MEETUPS_PER_DAY = 5;
const HIDE_AFTER_REPORTS = 2;
const MINUTE = 60000;
const DAY = 24 * 60 * MINUTE;

const fail = (code, message) => new Parse.Error(code, message);

// first name and last initial only; the username is an email address, never used
function hostLabel(first, last) {
  const f = (first || "").trim();
  const l = (last || "").trim();
  if (!f) return "A member";
  return l ? `${f} ${l[0].toUpperCase()}.` : f;
}

function newRoomName() {
  return "ASLAwareness-" + crypto.randomBytes(12).toString("hex");
}

// returns the first problem found, or null
function firstProblem(meetup, { checkStart }) {
  const title = (meetup.get("title") || "").trim();
  const description = meetup.get("description") || "";
  const startsAt = meetup.get("startsAt");

  if (title.length < 3 || title.length > 80) return "Give the meet-up a title of 3 to 80 characters.";
  if (description.length > 300) return "Keep the description under 300 characters.";
  if (LINK_PATTERN.test(title) || LINK_PATTERN.test(description)) {
    return "Please leave links out. The video link is created for you.";
  }
  if (!(startsAt instanceof Date) || Number.isNaN(startsAt.getTime())) return "Choose a start date and time.";
  if (checkStart) {
    const now = Date.now();
    if (startsAt.getTime() < now + 5 * MINUTE) return "Start at least 5 minutes from now.";
    if (startsAt.getTime() > now + 60 * DAY) return "Meet-ups can be scheduled up to 60 days ahead.";
  }
  if (!DURATIONS.includes(meetup.get("durationMin"))) return "Choose a duration.";
  if (!LEVELS.includes(meetup.get("level"))) return "Choose a level.";
  return null;
}

// ---------- Meetup ----------
Parse.Cloud.beforeSave("Meetup", async (request) => {
  if (request.master) return; // the dashboard and trusted code are not restricted

  const user = request.user;
  if (!user) throw fail(Parse.Error.INVALID_SESSION_TOKEN, "You must be logged in.");
  const meetup = request.object;
  const isNew = !meetup.existed();

  const problem = firstProblem(meetup, { checkStart: isNew });
  if (problem) throw fail(Parse.Error.VALIDATION_ERROR, problem);

  if (!isNew) {
    // an existing meet-up: these fields can never be changed from the browser
    for (const field of ["host", "hostName", "roomName", "hidden"]) {
      if (meetup.dirty(field)) throw fail(Parse.Error.OPERATION_FORBIDDEN, `You cannot change ${field}.`);
    }
    return;
  }

  // a new meet-up: slow down anyone scheduling too many
  const recent = new Parse.Query("Meetup");
  recent.equalTo("host", user);
  recent.greaterThan("createdAt", new Date(Date.now() - DAY));
  const count = await recent.count({ useMasterKey: true });
  if (count >= MAX_MEETUPS_PER_DAY) {
    throw fail(Parse.Error.VALIDATION_ERROR, `You can schedule up to ${MAX_MEETUPS_PER_DAY} meet-ups a day.`);
  }

  // the server decides who the host is, what they are called, and the room
  meetup.set("host", user);
  meetup.set("hostName", hostLabel(user.get("firstName"), user.get("lastName")));
  if (!ROOM_PATTERN.test(meetup.get("roomName") || "")) meetup.set("roomName", newRoomName());
  meetup.set("hidden", false);

  // logged-in users can read it; only the host can change or delete it
  const acl = new Parse.ACL();
  acl.setPublicReadAccess(true);
  acl.setWriteAccess(user, true);
  meetup.setACL(acl);
});

// ---------- MeetupReport ----------
Parse.Cloud.beforeSave("MeetupReport", async (request) => {
  if (request.master) return;

  const user = request.user;
  if (!user) throw fail(Parse.Error.INVALID_SESSION_TOKEN, "You must be logged in.");
  const report = request.object;

  if (report.existed()) throw fail(Parse.Error.OPERATION_FORBIDDEN, "Reports cannot be edited.");
  if (!report.get("meetup")) throw fail(Parse.Error.VALIDATION_ERROR, "A report needs a meet-up.");

  report.set("reporter", user); // never trust a reporter sent by the browser
  report.set("reason", String(report.get("reason") || "").slice(0, 300));
  report.setACL(new Parse.ACL()); // empty: only the master key can read it
});

// Hide a meet-up once enough different people have reported it. A moderator
// reviews it in the dashboard and either deletes it or sets hidden back to false.
Parse.Cloud.afterSave("MeetupReport", async (request) => {
  const meetupRef = request.object.get("meetup");
  if (!meetupRef) return;

  const reports = new Parse.Query("MeetupReport");
  reports.equalTo("meetup", meetupRef);
  const rows = await reports.find({ useMasterKey: true });
  const reporters = new Set(rows.map((r) => r.get("reporter") && r.get("reporter").id).filter(Boolean));
  if (reporters.size < HIDE_AFTER_REPORTS) return;

  const meetup = await meetupRef.fetch({ useMasterKey: true });
  if (!meetup.get("hidden")) {
    meetup.set("hidden", true);
    await meetup.save(null, { useMasterKey: true });
  }
});
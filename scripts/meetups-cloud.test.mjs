// Tests the Cloud Code with a small stand-in for Parse (no server needed).
// Run from the project root:  node --test   (or: node --test scripts/meetups-cloud.test.mjs)
// This file lives in scripts/ on purpose: cloud/ is uploaded to Back4App as CommonJS.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const code = fs.readFileSync(new URL("../cloud/meetups.js", import.meta.url), "utf8");
const nodeRequire = createRequire(import.meta.url);
const MIN = 60000;

// ---- a tiny stand-in for the parts of Parse the file uses ----
function setup(world = {}) {
  const handlers = {};
  class ParseError extends Error {
    constructor(code, message) { super(message); this.code = code; }
  }
  Object.assign(ParseError, { VALIDATION_ERROR: 142, OPERATION_FORBIDDEN: 119, INVALID_SESSION_TOKEN: 209 });
  class ACL {
    constructor() { this.publicRead = false; this.write = []; }
    setPublicReadAccess(v) { this.publicRead = v; }
    setWriteAccess(u, v) { if (v) this.write.push(u.id); }
  }
  class Query {
    constructor(name) { this.name = name; }
    equalTo() {}
    greaterThan() {}
    async count() { return world.recentCount ?? 0; }
    async find() { return world.reports ?? []; }
  }
  const Parse = {
    Error: ParseError, ACL, Query,
    Cloud: {
      beforeSave: (name, fn) => { handlers[`before:${name}`] = fn; },
      afterSave: (name, fn) => { handlers[`after:${name}`] = fn; },
    },
  };
  new Function("Parse", "require", code)(Parse, nodeRequire);
  return handlers;
}

// a stand-in Parse object
function obj(attrs = {}, { existed = false, dirty = [], id = "obj1" } = {}) {
  const data = { ...attrs };
  return {
    id, data, acl: null, saved: null,
    get: (k) => data[k],
    set(k, v) { data[k] = v; },
    existed: () => existed,
    dirty: (k) => dirty.includes(k),
    setACL(a) { this.acl = a; },
    async fetch() { return this; },
    async save(_, opts) { this.saved = opts; return this; },
  };
}
const user = (extra = {}) => ({ id: "u1", get: (k) => ({ firstName: "Ana", lastName: "Rivera", ...extra })[k] });
const goodMeetup = (over = {}) => ({
  title: "Fingerspelling practice", description: "Alphabet practice.",
  startsAt: new Date(Date.now() + 120 * MIN), durationMin: 60, level: "Beginner practice", ...over,
});
const reject = async (fn, text) =>
  assert.rejects(fn, (e) => (text ? e.message.includes(text) : true));

// ---------- Meetup ----------
test("a logged-out save is refused", async () => {
  const h = setup();
  await reject(() => h["before:Meetup"]({ user: null, object: obj(goodMeetup()) }), "logged in");
});

test("a valid new meet-up gets the server's host, name, room, hidden flag, and ACL", async () => {
  const h = setup();
  const m = obj(goodMeetup());
  await h["before:Meetup"]({ user: user(), object: m });
  assert.equal(m.data.host.id, "u1");
  assert.equal(m.data.hostName, "Ana R.");
  assert.match(m.data.roomName, /^ASLAwareness-[0-9a-f]{24}$/);
  assert.equal(m.data.hidden, false);
  assert.equal(m.acl.publicRead, true);
  assert.deepEqual(m.acl.write, ["u1"]); // only the host can write
});

test("a forged host name and room name are overwritten by the server", async () => {
  const h = setup();
  const m = obj(goodMeetup({ hostName: "Site Admin", roomName: "evil-room", hidden: true, host: { id: "someone-else" } }));
  await h["before:Meetup"]({ user: user(), object: m });
  assert.equal(m.data.hostName, "Ana R.");
  assert.match(m.data.roomName, /^ASLAwareness-[0-9a-f]{24}$/);
  assert.equal(m.data.hidden, false);
  assert.equal(m.data.host.id, "u1");
});

test("the username (an email) is never used as the host name", async () => {
  const h = setup();
  const m = obj(goodMeetup());
  await h["before:Meetup"]({ user: user({ firstName: "", lastName: "", username: "ana@example.com" }), object: m });
  assert.equal(m.data.hostName, "A member");
});

test("links, bad lengths, bad level, bad duration, and bad times are refused", async () => {
  const h = setup();
  const run = (over) => h["before:Meetup"]({ user: user(), object: obj(goodMeetup(over)) });
  await reject(() => run({ description: "join https://evil.example" }), "links");
  await reject(() => run({ title: "ab" }), "title");
  await reject(() => run({ description: "x".repeat(301) }), "300");
  await reject(() => run({ level: "Expert" }), "level");
  await reject(() => run({ durationMin: 7 }), "duration");
  await reject(() => run({ startsAt: new Date(Date.now() - 60 * MIN) }), "5 minutes");
  await reject(() => run({ startsAt: new Date(Date.now() + 90 * 24 * 60 * MIN) }), "60 days");
  await reject(() => run({ startsAt: "tomorrow" }), "start date");
});

test("scheduling more than 5 in a day is refused", async () => {
  const h = setup({ recentCount: 5 });
  await reject(() => h["before:Meetup"]({ user: user(), object: obj(goodMeetup()) }), "5 meet-ups a day");
  const ok = setup({ recentCount: 4 });
  await ok["before:Meetup"]({ user: user(), object: obj(goodMeetup()) });
});

test("the master key (dashboard) is not restricted", async () => {
  const h = setup();
  const m = obj({ title: "x" });
  await h["before:Meetup"]({ master: true, object: m });
  assert.equal(m.data.title, "x");
});

test("an existing meet-up cannot have its host, name, room, or hidden flag changed", async () => {
  const h = setup();
  for (const field of ["host", "hostName", "roomName", "hidden"]) {
    const m = obj(goodMeetup(), { existed: true, dirty: [field] });
    await reject(() => h["before:Meetup"]({ user: user(), object: m }), field);
  }
  // an ordinary edit of the title is fine, and does not need a future start time
  const edit = obj(goodMeetup({ title: "New title", startsAt: new Date(Date.now() - 30 * MIN) }), { existed: true, dirty: ["title"] });
  await h["before:Meetup"]({ user: user(), object: edit });
});

// ---------- MeetupReport ----------
test("a report forces the reporter, trims the reason, and gets an empty ACL", async () => {
  const h = setup();
  const r = obj({ meetup: { id: "m1" }, reporter: { id: "forged" }, reason: "x".repeat(500) });
  await h["before:MeetupReport"]({ user: user(), object: r });
  assert.equal(r.data.reporter.id, "u1");
  assert.equal(r.data.reason.length, 300);
  assert.equal(r.acl.publicRead, false);
  assert.deepEqual(r.acl.write, []);
});

test("reports need a login and a meet-up, and cannot be edited", async () => {
  const h = setup();
  await reject(() => h["before:MeetupReport"]({ user: null, object: obj({ meetup: {} }) }), "logged in");
  await reject(() => h["before:MeetupReport"]({ user: user(), object: obj({}) }), "needs a meet-up");
  await reject(() => h["before:MeetupReport"]({ user: user(), object: obj({ meetup: {} }, { existed: true }) }), "cannot be edited");
});

// ---------- hiding after reports ----------
const report = (reporterId, meetup) => obj({ meetup, reporter: { id: reporterId } });

test("one report does not hide a meet-up; two different reporters do", async () => {
  const meetup = obj({ hidden: false }, { id: "m1" });
  const one = setup({ reports: [report("u1", meetup)] });
  await one["after:MeetupReport"]({ object: report("u1", meetup) });
  assert.equal(meetup.data.hidden, false);

  const two = setup({ reports: [report("u1", meetup), report("u2", meetup)] });
  await two["after:MeetupReport"]({ object: report("u2", meetup) });
  assert.equal(meetup.data.hidden, true);
  assert.deepEqual(meetup.saved, { useMasterKey: true });
});

test("the same person reporting twice does not hide a meet-up", async () => {
  const meetup = obj({ hidden: false }, { id: "m2" });
  const h = setup({ reports: [report("u1", meetup), report("u1", meetup), report("u1", meetup)] });
  await h["after:MeetupReport"]({ object: report("u1", meetup) });
  assert.equal(meetup.data.hidden, false);
});
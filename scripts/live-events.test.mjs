// Run: node --test scripts/live-events.test.mjs   (fake Parse, no network)
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

// ---- a tiny fake of the parts of Parse that cloud/live.js uses ----
const saved = []; // every LiveEvent row that was saved
let failSaves = false;
class FakeACL {
  constructor() { this.publicRead = null; this.reads = {}; }
  setPublicReadAccess(v) { this.publicRead = v; }
  setReadAccess(id, v) { this.reads[id] = v; }
}
class FakeObject {
  constructor(className) { this.className = className; this.values = {}; this.acl = null; this.saveOpts = null; }
  set(k, v) { this.values[k] = v; }
  get(k) { return this.values[k]; }
  setACL(a) { this.acl = a; }
  async save(_x, opts) {
    if (failSaves) throw new Error("server down");
    this.saveOpts = opts;
    saved.push(this);
    return this;
  }
}
FakeObject.destroyAll = async () => {};
class FakeQuery {
  lessThan() {} limit() {}
  async find() { return []; }
}
globalThis.Parse = { Object: FakeObject, ACL: FakeACL, Query: FakeQuery };
const { notify, touchMeetup } = require("../cloud/live.js");

test("a signal can be read only by the person it is for", async () => {
  saved.length = 0;
  await notify("user123", "connection");
  assert.equal(saved.length, 1);
  const row = saved[0];
  assert.equal(row.className, "LiveEvent");
  assert.equal(row.acl.publicRead, false);
  assert.deepEqual(row.acl.reads, { user123: true });
  assert.equal(row.saveOpts.useMasterKey, true);
});

test("a signal carries no names or private data, only who and what kind", async () => {
  saved.length = 0;
  await notify("user123", "connection", "meetupABC");
  assert.deepEqual(Object.keys(saved[0].values).sort(), ["meetupId", "toUserId", "type"]);
});

test("no recipient means no signal", async () => {
  saved.length = 0;
  await notify("", "connection");
  await notify(undefined, "connection");
  assert.equal(saved.length, 0);
});

test("a failed signal never breaks the action that caused it", async () => {
  failSaves = true;
  await assert.doesNotReject(notify("user123", "connection"));
  const meetup = new FakeObject("Meetup");
  await assert.doesNotReject(touchMeetup(meetup));
  failSaves = false;
});

test("touching a meet-up bumps liveTick so listeners see an update", async () => {
  const meetup = new FakeObject("Meetup");
  const before = Date.now();
  await touchMeetup(meetup);
  assert.ok(meetup.get("liveTick") >= before);
  assert.equal(meetup.saveOpts.useMasterKey, true);
});

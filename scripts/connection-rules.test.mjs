// Tests for cloud/connectionRules.js (pure rules, no Parse needed).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const rules = require("../cloud/connectionRules.js");

const ok = { fromId: "a", toId: "b", existing: null, requestsToday: 0, sharesMeetup: true };

test("pairKey is the same whichever person asks first", () => {
  assert.equal(rules.pairKey("a", "b"), rules.pairKey("b", "a"));
});

test("a normal request between people who share a meet-up is allowed", () => {
  assert.equal(rules.checkNewRequest(ok), null);
});

test("you cannot connect with yourself or with nobody", () => {
  assert.ok(rules.checkNewRequest({ ...ok, toId: "a" }));
  assert.ok(rules.checkNewRequest({ ...ok, toId: "" }));
});

test("people who share no meet-up cannot connect", () => {
  assert.match(rules.checkNewRequest({ ...ok, sharesMeetup: false }), /meet-up/);
});

test("duplicate, reverse, and existing connections are refused with clear messages", () => {
  const pending = { fromId: "a", toId: "b", status: "pending" };
  assert.match(rules.checkNewRequest({ ...ok, existing: pending }), /already waiting/);
  assert.match(rules.checkNewRequest({ ...ok, existing: { ...pending, fromId: "b", toId: "a" } }), /already sent you/);
  assert.match(rules.checkNewRequest({ ...ok, existing: { ...pending, status: "accepted" } }), /already connected/);
});

test("a block gives the same vague message to both sides and never says who blocked", () => {
  const blocked = { fromId: "b", toId: "a", status: "blocked", blockedBy: "b" };
  const message = rules.checkNewRequest({ ...ok, existing: blocked });
  assert.equal(message, "This request cannot be sent.");
  assert.doesNotMatch(message, /block/i);
});

test("more than 10 requests a day is refused", () => {
  assert.equal(rules.checkNewRequest({ ...ok, requestsToday: 9 }), null);
  assert.match(rules.checkNewRequest({ ...ok, requestsToday: 10 }), /10 requests a day/);
});

test("only the recipient can accept or decline a pending request", () => {
  const row = { fromId: "a", toId: "b", status: "pending" };
  assert.equal(rules.checkAction({ row, userId: "b", action: "accept" }), null);
  assert.equal(rules.checkAction({ row, userId: "b", action: "decline" }), null);
  assert.ok(rules.checkAction({ row, userId: "a", action: "accept" }));
  assert.ok(rules.checkAction({ row: { ...row, status: "accepted" }, userId: "b", action: "accept" }));
});

test("only the requester can cancel, and only while pending", () => {
  const row = { fromId: "a", toId: "b", status: "pending" };
  assert.equal(rules.checkAction({ row, userId: "a", action: "cancel" }), null);
  assert.ok(rules.checkAction({ row, userId: "b", action: "cancel" }));
});

test("either person can remove an accepted connection, nobody else can touch it", () => {
  const row = { fromId: "a", toId: "b", status: "accepted" };
  assert.equal(rules.checkAction({ row, userId: "a", action: "remove" }), null);
  assert.equal(rules.checkAction({ row, userId: "b", action: "remove" }), null);
  assert.equal(rules.checkAction({ row, userId: "c", action: "remove" }), "That request was not found.");
  assert.ok(rules.checkAction({ row: { ...row, status: "pending" }, userId: "a", action: "remove" }));
});

test("only the person who blocked can unblock", () => {
  const row = { fromId: "a", toId: "b", status: "blocked", blockedBy: "a" };
  assert.equal(rules.checkAction({ row, userId: "a", action: "unblock" }), null);
  assert.ok(rules.checkAction({ row, userId: "b", action: "unblock" }));
});

test("missing rows and unknown actions are refused", () => {
  assert.ok(rules.checkAction({ row: null, userId: "a", action: "accept" }));
  assert.equal(rules.checkAction({ row: { fromId: "a", toId: "b", status: "pending" }, userId: "a", action: "hack" }), "Unknown action.");
});

test("blocking needs a shared meet-up unless a row already exists", () => {
  assert.equal(rules.checkBlock({ fromId: "a", toId: "b", existing: null, sharesMeetup: true }), null);
  assert.ok(rules.checkBlock({ fromId: "a", toId: "b", existing: null, sharesMeetup: false }));
  assert.equal(rules.checkBlock({ fromId: "a", toId: "b", existing: { status: "pending" }, sharesMeetup: false }), null);
  assert.ok(rules.checkBlock({ fromId: "a", toId: "a", existing: null, sharesMeetup: true }));
});

test("visibleStatus shows connected, sent, received, and hides blocked people", () => {
  assert.equal(rules.visibleStatus(null, "a"), "none");
  assert.equal(rules.visibleStatus({ fromId: "a", toId: "b", status: "accepted" }, "a"), "connected");
  assert.equal(rules.visibleStatus({ fromId: "a", toId: "b", status: "pending" }, "a"), "sent");
  assert.equal(rules.visibleStatus({ fromId: "a", toId: "b", status: "pending" }, "b"), "received");
  assert.equal(rules.visibleStatus({ fromId: "a", toId: "b", status: "blocked" }, "a"), null);
});

test("cleanNote trims, collapses whitespace, and caps the length", () => {
  assert.equal(rules.cleanNote("  hi \n there  "), "hi there");
  assert.equal(rules.cleanNote(null), "");
  assert.equal(rules.cleanNote("x".repeat(500)).length, rules.MAX_NOTE_LENGTH);
});

test("displayName shows a first name and last initial, never more", () => {
  assert.equal(rules.displayName("Ana", "garcia"), "Ana G.");
  assert.equal(rules.displayName("", "Garcia"), "A member");
});
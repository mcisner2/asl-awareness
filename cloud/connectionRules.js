// cloud/connectionRules.js
// Pure rules for connecting with other members (no Parse, so they are easy to
// test). cloud/connections.js calls these and does the database work.
//
// Rules:
//   - you can only connect with someone you share a meet-up with (host or
//     "I'm going"), so connections start from a real, moderated activity
//   - a connection needs both people to agree (request, then accept)
//   - at most MAX_REQUESTS_PER_DAY requests a day per person
//   - a block hides both people from each other; nobody is told who blocked
//   - only the recipient can accept or decline; only the requester can cancel

const MAX_REQUESTS_PER_DAY = 10;
const MAX_NOTE_LENGTH = 120;
const CANT_SEND = "This request cannot be sent.";

// one row per pair of people, whichever of them asked first
const pairKey = (a, b) => [String(a), String(b)].sort().join("_");

// first name and last initial only; the username is an email, never shown.
// Keep in sync with hostLabel in cloud/meetups.js.
function displayName(first, last) {
  const f = (first || "").trim();
  const l = (last || "").trim();
  if (!f) return "A member";
  return l ? `${f} ${l[0].toUpperCase()}.` : f;
}

// existing = { fromId, toId, status } or null. Returns a message, or null if OK.
function checkNewRequest({ fromId, toId, existing, requestsToday, sharesMeetup }) {
  if (!toId || fromId === toId) return "You cannot connect with yourself.";
  if (existing) {
    if (existing.status === "accepted") return "You are already connected.";
    if (existing.status === "pending") {
      return existing.fromId === fromId
        ? "Your request is already waiting for a reply."
        : "This person already sent you a request. Open it on your Profile page.";
    }
    return CANT_SEND; // blocked by either side: never say who
  }
  if (!sharesMeetup) return "You can only connect with people from a meet-up you are both part of.";
  if (requestsToday >= MAX_REQUESTS_PER_DAY) {
    return `You can send up to ${MAX_REQUESTS_PER_DAY} requests a day.`;
  }
  return null;
}

function checkBlock({ fromId, toId, existing, sharesMeetup }) {
  if (!toId || fromId === toId) return "You cannot block yourself.";
  if (!existing && !sharesMeetup) return "You can only block people from a meet-up you are both part of.";
  return null;
}

// action: accept | decline | cancel | remove | unblock
function checkAction({ row, userId, action }) {
  const notFound = "That request was not found.";
  if (!row) return notFound;
  const isFrom = row.fromId === userId;
  const isTo = row.toId === userId;
  if (!isFrom && !isTo) return notFound; // strangers learn nothing
  switch (action) {
    case "accept":
    case "decline":
      return isTo && row.status === "pending" ? null : "Only the person who received the request can answer it.";
    case "cancel":
      return isFrom && row.status === "pending" ? null : "Only the person who sent the request can cancel it.";
    case "remove":
      return row.status === "accepted" ? null : "You are not connected with this person.";
    case "unblock":
      return row.status === "blocked" && row.blockedBy === userId ? null : "You have not blocked this person.";
    default:
      return "Unknown action.";
  }
}

// what one person sees about another: "connected", "sent", "received", or
// null when blocked (the person is hidden from the list)
function visibleStatus(row, myId) {
  if (!row) return "none";
  if (row.status === "accepted") return "connected";
  if (row.status === "pending") return row.fromId === myId ? "sent" : "received";
  return null;
}

// the optional "how to reach me" note shown only to connections
function cleanNote(raw) {
  return String(raw ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_NOTE_LENGTH);
}

module.exports = {
  MAX_REQUESTS_PER_DAY,
  MAX_NOTE_LENGTH,
  pairKey,
  displayName,
  checkNewRequest,
  checkBlock,
  checkAction,
  visibleStatus,
  cleanNote,
};
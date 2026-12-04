import Parse from "parse";

// All Parse calls for "I'm going" and connections live here. Every one goes
// through Cloud Code (see cloud/connections.js), which enforces the rules:
// the browser has no direct access to these classes.
const call = (name, params = {}) => Parse.Cloud.run(name, params);

// "I'm going" for one meet-up; returns { going }
export const setRsvp = (meetupId, going) => call("setRsvp", { meetupId, going });

// { going, attendees: [{ userId, name, isHost, connection }] } where connection
// is "none" | "sent" | "received" | "connected"
export const listAttendees = (meetupId) => call("listAttendees", { meetupId });

export const sendConnectionRequest = (toUserId) => call("sendConnectionRequest", { toUserId });

// action: "accept" | "decline" | "cancel" | "remove" | "unblock"
export const respondToConnection = (connectionId, action) =>
  call("respondToConnection", { connectionId, action });

export const blockUser = (userId) => call("blockUser", { userId });

// { connected: [{ id, userId, name, note }], incoming, outgoing, blocked }
export const listConnections = () => call("listConnections");

export const getContactNote = async () => (await call("getContactNote")).note;
export const saveContactNote = async (note) => (await call("setContactNote", { note })).note;
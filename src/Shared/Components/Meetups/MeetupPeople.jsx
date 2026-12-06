import { useEffect, useRef, useState } from "react";
import {
  blockUser,
  listAttendees,
  sendConnectionRequest,
  setRsvp,
} from "../Connections/connectionModel.jsx";

// MeetupPeople.jsx
// Shown inside each meet-up card: an "I'm going" button and a list of who is
// going. People who are both part of the meet-up (host or "I'm going") can send
// each other a connection request. The attendee list loads only when opened.

export default function MeetupPeople({ meetupId, isMine, refreshKey = 0 }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null); // { going, attendees }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = async () => {
    try {
      setData(await listAttendees(meetupId));
    } catch (err) {
      setError(err.message);
    }
  };

  // a live change elsewhere on the page: reload the list, but only if it is open
  const lastKey = useRef(refreshKey);
  useEffect(() => {
    if (lastKey.current === refreshKey) return undefined; // not a live change
    lastKey.current = refreshKey;
    if (!open) return undefined;
    let cancelled = false;
    listAttendees(meetupId)
      .then((fresh) => {
        if (!cancelled) setData(fresh);
      })
      .catch(() => {}); // the next change or the next open tries again
    return () => {
      cancelled = true;
    };
  }, [refreshKey, open, meetupId]);

  const toggleOpen = async () => {
    const next = !open;
    setOpen(next);
    if (next && !data) await load();
  };

  // run one action, then refresh the list
  const run = async (action, message) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      if (message) setNotice(message);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleBlock = (person) => {
    if (!window.confirm(`Block ${person.name}? You will not see each other here again.`)) return;
    run(() => blockUser(person.userId), `${person.name} is blocked.`);
  };

  const canConnect = data?.going === true; // the host counts as going

  return (
    <div className="meetup-people">
      <button type="button" onClick={toggleOpen} aria-expanded={open}>
        {open ? "Hide who is going" : "Who is going"}
      </button>

      {open && (
        <div>
          {!data && !error && <p role="status">Loading...</p>}

          {data && !isMine && (
            <p>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  run(
                    () => setRsvp(meetupId, !data.going),
                    data.going ? "You are no longer going." : "You are going."
                  )
                }
              >
                {data.going ? "I'm not going" : "I'm going"}
              </button>
            </p>
          )}

          {data && !canConnect && (
            <p>Tap "I'm going" to connect with the people who are going.</p>
          )}

          {data && data.attendees.length === 0 && <p>No one else is going yet.</p>}

          {data && data.attendees.length > 0 && (
            <ul>
              {data.attendees.map((p) => (
                <li key={p.userId}>
                  {p.name}
                  {p.isHost ? " (host)" : ""}{" "}
                  {p.connection === "connected" && <span>Connected</span>}
                  {p.connection === "sent" && <span>Request sent</span>}
                  {p.connection === "received" && <span>Wants to connect. Reply on your Profile page.</span>}
                  {p.connection === "none" && canConnect && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          run(() => sendConnectionRequest(p.userId), `Request sent to ${p.name}.`)
                        }
                      >
                        Connect
                      </button>{" "}
                      <button type="button" disabled={busy} onClick={() => handleBlock(p)}>
                        Block
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}

          {notice && <p role="status">{notice}</p>}
          {error && <p role="alert">{error}</p>}
        </div>
      )}
    </div>
  );
}
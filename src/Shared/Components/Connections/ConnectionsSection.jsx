import { useEffect, useState } from "react";
import {
  blockUser,
  getContactNote,
  listConnections,
  respondToConnection,
  saveContactNote,
} from "./connectionModel.jsx";
import { useLiveRefresh } from "../../useLiveRefresh.js";

// ConnectionsSection.jsx
// Section of the Profile page: answer connection requests, see your
// connections, and choose the optional note that only they can see.

const NOTE_MAX = 120;

function People({ title, people, empty, children }) {
  return (
    <div>
      <h4>
        {title} ({people.length})
      </h4>
      {people.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ul>
          {people.map((p) => (
            <li key={p.id}>
              {p.name}
              {p.note ? <span> &ndash; {p.note}</span> : null} {children(p)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ConnectionsSection() {
  const [data, setData] = useState(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // load once when the section appears. The state is set inside the promise
  // callbacks (not directly in the effect), and "cancelled" stops updates if
  // the page is left before the answer arrives.
  useEffect(() => {
    let cancelled = false;
    Promise.all([listConnections(), getContactNote()])
      .then(([connections, savedNote]) => {
        if (cancelled) return;
        setData(connections);
        setNote(savedNote);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Live: when someone sends me a request, or answers or removes one, the
  // server leaves me a LiveEvent and these lists reload right away.
  useLiveRefresh(["LiveEvent"], () => {
    listConnections()
      .then(setData)
      .catch(() => {}); // the next change or refresh tries again
  });

  const run = async (action, done) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
      if (done) setMessage(done);
      setData(await listConnections());
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      setNote(await saveContactNote(note));
      setMessage("Your note was saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const respond = (p, action, done) => run(() => respondToConnection(p.id, action), done);

  return (
    <section aria-labelledby="connections-heading" className="connections">
      <h3 id="connections-heading">Connections</h3>
      <p>
        Connect with people you meet at a meet-up. A connection needs both of you to agree.
      </p>

      <form onSubmit={handleSaveNote} className="form-stack">
        <label>
          How connections can reach you (optional, only they can see it)
          <input
            value={note}
            maxLength={NOTE_MAX}
            onChange={(e) => setNote(e.target.value)}
            placeholder="For example: a username on a chat app you already use"
          />
        </label>
        <button type="submit" disabled={busy}>
          Save note
        </button>
      </form>

      {!data && !error && <p role="status">Loading your connections...</p>}

      {data && (
        <>
          <People title="Requests for you" people={data.incoming} empty="No requests right now.">
            {(p) => (
              <>
                <button type="button" disabled={busy} onClick={() => respond(p, "accept", `You are now connected with ${p.name}.`)}>
                  Accept
                </button>{" "}
                <button type="button" disabled={busy} onClick={() => respond(p, "decline", "Request declined.")}>
                  Decline
                </button>{" "}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => window.confirm(`Block ${p.name}?`) && run(() => blockUser(p.userId), `${p.name} is blocked.`)}
                >
                  Block
                </button>
              </>
            )}
          </People>

          <People title="Requests you sent" people={data.outgoing} empty="Nothing waiting for a reply.">
            {(p) => (
              <button type="button" disabled={busy} onClick={() => respond(p, "cancel", "Request cancelled.")}>
                Cancel request
              </button>
            )}
          </People>

          <People title="Your connections" people={data.connected} empty="No connections yet. Join a meet-up to meet people.">
            {(p) => (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => window.confirm(`Remove ${p.name}?`) && respond(p, "remove", "Connection removed.")}
                >
                  Remove
                </button>{" "}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => window.confirm(`Block ${p.name}?`) && run(() => blockUser(p.userId), `${p.name} is blocked.`)}
                >
                  Block
                </button>
              </>
            )}
          </People>

          {data.blocked.length > 0 && (
            <People title="Blocked" people={data.blocked} empty="">
              {(p) => (
                <button type="button" disabled={busy} onClick={() => respond(p, "unblock", `${p.name} is unblocked.`)}>
                  Unblock
                </button>
              )}
            </People>
          )}
        </>
      )}

      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
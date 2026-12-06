// useLiveRefresh.js
// Makes a page update live. It listens to Parse LiveQuery on the given classes
// and calls onChange() as soon as anything in them changes, for example when
// another user schedules a meet-up or answers a connection request.
//
//   const mode = useLiveRefresh(["Meetup", "LiveEvent"], reloadTheList);
//
// mode is "live" once the server has confirmed the subscription, otherwise
// "polling". Polling is the safety net: until the live connection is confirmed
// (or if Live Query is not set up on the server) the page simply re-checks every
// 15 seconds, so it keeps working either way. Setup is described in README.md.
import { useEffect, useRef, useState } from "react";
import Parse from "parse";

const LIVE_URL = import.meta.env.VITE_PARSE_LIVE_QUERY_URL;
const FAST_POLL_MS = 15000; // no live connection: look this often
const SAFETY_POLL_MS = 90000; // live connection: only a backstop
const EVENTS = ["create", "update", "delete", "enter", "leave"];

export function useLiveRefresh(classNames, onChange) {
  // always call the newest onChange without re-subscribing every render
  const latest = useRef(onChange);
  useEffect(() => {
    latest.current = onChange;
  });

  const [mode, setMode] = useState("polling");
  const key = classNames.join(",");

  useEffect(() => {
    let cancelled = false;
    let timer = null;
    let debounce = null;
    const subscriptions = [];

    // many changes at once (e.g. a page of updates) cause one refresh, not many
    const fire = () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        if (!cancelled) latest.current?.();
      }, 250);
    };
    const poll = (ms) => {
      clearInterval(timer);
      timer = setInterval(() => {
        if (document.visibilityState === "visible") fire();
      }, ms);
    };
    const whenVisible = () => {
      if (document.visibilityState === "visible") fire(); // catch up after a tab switch
    };
    document.addEventListener("visibilitychange", whenVisible);
    window.addEventListener("online", fire);

    poll(FAST_POLL_MS); // polling until the live connection is confirmed

    const goLive = () => {
      if (cancelled) return;
      poll(SAFETY_POLL_MS);
      setMode("live");
    };
    const fallBack = () => {
      if (cancelled) return;
      poll(FAST_POLL_MS);
      setMode("polling");
    };

    async function connect() {
      if (!LIVE_URL) return; // not configured: stay on polling
      try {
        for (const name of key.split(",")) {
          const subscription = await new Parse.Query(name).subscribe();
          if (cancelled) {
            subscription.unsubscribe();
            return;
          }
          subscription.on("open", goLive);
          subscription.on("error", fallBack);
          EVENTS.forEach((event) => subscription.on(event, fire));
          subscriptions.push(subscription);
        }
      } catch {
        fallBack();
      }
    }
    connect();

    return () => {
      cancelled = true;
      clearInterval(timer);
      clearTimeout(debounce);
      document.removeEventListener("visibilitychange", whenVisible);
      window.removeEventListener("online", fire);
      subscriptions.forEach((s) => s.unsubscribe());
    };
  }, [key]);

  return mode;
}

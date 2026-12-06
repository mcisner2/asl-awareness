// Initializes Parse once, before any model is used.
// Keys come from environment variables (see .env.example) so each deployment
// (Vercel main / develop) and each developer can configure their own.
import Parse from "parse";

const appId = import.meta.env.VITE_PARSE_APP_ID;
const jsKey = import.meta.env.VITE_PARSE_JS_KEY;
const serverURL =
  import.meta.env.VITE_PARSE_SERVER_URL || "https://parseapi.back4app.com";

if (!appId || !jsKey) {
  throw new Error(
    "Missing VITE_PARSE_APP_ID or VITE_PARSE_JS_KEY. Copy .env.example to .env.local and fill them in."
  );
}

Parse.initialize(appId, jsKey);
Parse.serverURL = serverURL;

// Live Query (instant updates). On Back4App this is wss://<your-subdomain>.b4a.io,
// NOT the normal server address. Optional: without it the pages refresh every
// 15 seconds instead of instantly.
const liveQueryURL = import.meta.env.VITE_PARSE_LIVE_QUERY_URL;
if (liveQueryURL) Parse.liveQueryServerURL = liveQueryURL;
export default Parse;

import { google, type webmasters_v3, type searchconsole_v1 } from "googleapis";
import { OAuth2Client } from "google-auth-library";

let cached: {
  webmasters: webmasters_v3.Webmasters;
  searchconsole: searchconsole_v1.Searchconsole;
} | null = null;

export function getClients() {
  if (cached) return cached;

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error(
      "Missing Google OAuth env vars. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN.",
    );
  }

  const auth = new OAuth2Client({ clientId, clientSecret });
  auth.setCredentials({ refresh_token: refreshToken });

  cached = {
    webmasters: google.webmasters({ version: "v3", auth }),
    searchconsole: google.searchconsole({ version: "v1", auth }),
  };
  return cached;
}

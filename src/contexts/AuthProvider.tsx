import { useRef, useState, useEffect } from "react";
import type { ReactNode } from "react";
import { createClient } from "@openauthjs/openauth/client";
import AuthContext from "./AuthContext";

// Create OpenAuth client
const client = createClient({
  clientID: "react",
  issuer: "http://127.0.0.1:8787",
});

interface Props {
  children: ReactNode;
}

const AuthProvider = ({ children }: Props) => {
  // Initialization control - prevents duplicate startup calls
  const initializing = useRef(true);

  // UI state - triggers re-renders when authentication status changes
  const [loaded, setLoaded] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [userId, setUserId] = useState<string | undefined>(undefined);

  // Token storage - in memory for security, doesn't trigger re-renders
  const token = useRef<string | undefined>(undefined);

  // Initialization - handles app startup and OAuth callbacks
  useEffect(() => {
    // Check URL for OAuth callback parameters
    const hash = new URLSearchParams(location.search.slice(1));
    const code = hash.get("code");
    const state = hash.get("state");

    // Prevent duplicate initialization on re-renders
    if (!initializing.current) {
      return;
    }

    initializing.current = false;

    // If we have OAuth callback parameters, handle the callback
    if (code && state) {
      callback(code, state);
      return;
    }

    // Otherwise, do normal app startup authentication check
    auth();
  }, []);

  // Core authentication functions
  async function auth() {
    // Try to get a valid token (refresh if needed)
    const accessToken = await refreshTokens();

    // If we have a valid token, fetch user data
    if (accessToken) {
      await user();
    }

    // Mark authentication as loaded/initialized
    setLoaded(true);
  }

  async function callback(code: string, state: string) {
    // Retrieve the PKCE challenge from session storage
    const challenge = JSON.parse(sessionStorage.getItem("challenge")!);

    if (code) {
      // Verify state matches and we have a verifier (security check)
      if (state === challenge.state && challenge.verifier) {
        // Exchange the authorization code for tokens
        const exchanged = await client.exchange(
          code,
          location.origin, // Your app's URL
          challenge.verifier
        );

        if (!exchanged.err) {
          // Store the tokens
          token.current = exchanged.tokens?.access;
          localStorage.setItem("refresh", exchanged.tokens.refresh);
        }
      }
      // Clean redirect back to app (removes OAuth params from URL)
      window.location.replace("/");
    }
  }

  // Token management functions
  async function refreshTokens() {
    // Get stored refresh token
    const refresh = localStorage.getItem("refresh");
    if (!refresh) return;

    // Attempt to refresh the access token
    const next = await client.refresh(refresh, {
      access: token.current,
    });

    // Handle refresh errors
    if (next.err) return;
    if (!next.tokens) return token.current;

    // Update stored tokens
    localStorage.setItem("refresh", next.tokens.refresh);
    token.current = next.tokens.access;

    return next.tokens.access;
  }

  async function user() {
    // Make authenticated request to get user data
    const res = await fetch("/api/user/", {
      headers: {
        Authorization: `Bearer ${token.current}`,
      },
    });

    // If successful, update user state
    if (res.ok) {
      setUserId(await res.text());
      setLoggedIn(true);
    }
  }

  // Public interface functions
  async function login() {
    // Create OAuth authorization request with PKCE
    const { challenge, url } = await client.authorize(location.origin, "code", {
      pkce: true,
    });

    // Store PKCE challenge for callback verification
    sessionStorage.setItem("challenge", JSON.stringify(challenge));

    // Redirect user to OAuth provider
    location.href = url;
  }

  function logout() {
    // Clear stored refresh token
    localStorage.removeItem("refresh");

    // Clear access token from memory
    token.current = undefined;

    // Redirect to clean app state (removes any cached user data)
    window.location.replace("/");
  }

  async function getToken() {
    // Try to get a fresh access token
    const accessToken = await refreshTokens();

    // If no valid token, trigger login flow
    if (!accessToken) {
      await login();
      return;
    }

    return accessToken;
  }

  return (
    <AuthContext.Provider
      value={{
        login,
        logout,
        userId,
        loaded,
        loggedIn,
        getToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;

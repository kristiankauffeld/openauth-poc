import { useState } from "react";
import { useAuth } from "./hooks/useAuth";

function App() {
  const auth = useAuth();
  const [status, setStatus] = useState("");

  async function callApi() {
    const res = await fetch("/api/", {
      headers: {
        Authorization: `Bearer ${await auth.getToken()}`,
      },
    });
    setStatus(res.ok ? "success" : "error");
  }

  function renderLoadingState() {
    return <div>Loading...</div>;
  }

  function renderLoggedOutState() {
    return (
      <>
        <button onClick={auth.login}>Login with OAuth</button>
      </>
    );
  }

  function renderLoggedInState() {
    return (
      <div>
        <p>
          <span>Logged in</span>
          {auth.userId && <span> as {auth.userId}</span>}
        </p>
        {status !== "" && <p>API call: {status}</p>}
        <button onClick={callApi}>Call API</button>
        <button onClick={auth.logout}>Logout</button>
      </div>
    );
  }
  if (!auth.loaded) return renderLoadingState();
  return auth.loggedIn ? renderLoggedInState() : renderLoggedOutState();
}

export default App;

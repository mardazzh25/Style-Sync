
import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

const API_URL = "/api";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => localStorage.getItem("stylesync_token")
  );

  const [username, setUsername] = useState(
    () => localStorage.getItem("stylesync_username")
  );

  async function authenticate(endpoint, credentials) {
    const response = await fetch(`${API_URL}/auth/${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(credentials)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Authentication failed.");
    }

    localStorage.setItem("stylesync_token", data.access_token);
    localStorage.setItem("stylesync_username", data.username);

    setToken(data.access_token);
    setUsername(data.username);

    return data;
  }

  async function login(credentials) {
    return authenticate("login", credentials);
  }

  async function register(credentials) {
    return authenticate("register", credentials);
  }

  function logout() {
    localStorage.removeItem("stylesync_token");
    localStorage.removeItem("stylesync_username");

    setToken(null);
    setUsername(null);
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        username,
        isAuthenticated: Boolean(token),
        login,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}


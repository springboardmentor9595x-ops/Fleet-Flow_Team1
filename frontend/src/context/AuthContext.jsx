import { createContext, useContext, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [user, setUser] = useState(null);

  async function signup(data) {
    const res = await api.post("/auth/signup", data);
    return res.data;
  }

  async function login(username, password) {
    const params = new URLSearchParams();
    params.append("username", username);
    params.append("password", password);
    const res = await api.post("/auth/login", params);
    localStorage.setItem("token", res.data.access_token);
    setToken(res.data.access_token);
    return res.data;
  }

  async function logout() {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  }

  async function loadMe() {
    const res = await api.get("/auth/me");
    setUser(res.data);
    return res.data;
  }

  return (
    <AuthContext.Provider value={{ token, user, signup, login, logout, loadMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
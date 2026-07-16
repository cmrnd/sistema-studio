import { createContext, useContext, useState } from "react";
import { login as loginService } from "../services/authService";
import { useDb } from "./DbContext";

const AuthContext = createContext(null);

// Precisa viver dentro de <DbProvider> pois o login depende da lista de usuários do db.
export function AuthProvider({ children }) {
  const { db } = useDb();
  const [loggedUser, setLoggedUser] = useState(null);

  async function login(userId, senha) {
    const user = await loginService(db.users, userId, senha);
    setLoggedUser(user);
    return user;
  }

  function logout() {
    setLoggedUser(null);
  }

  return (
    <AuthContext.Provider value={{ loggedUser, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth precisa ser usado dentro de <AuthProvider>");
  return ctx;
}

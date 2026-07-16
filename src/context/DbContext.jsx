import { createContext, useContext, useEffect, useState } from "react";
import { loadDb, saveDb } from "../services/dbService";

const DbContext = createContext(null);

// Carrega os dados uma vez ao montar e salva automaticamente a cada mudança.
// Isola o ciclo de vida de "carregar/persistir dados" para fora das telas.
export function DbProvider({ children }) {
  const [db, setDb] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    loadDb().then((data) => {
      if (mounted) {
        setDb(data);
        setLoaded(true);
      }
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!loaded || !db) return;
    saveDb(db);
  }, [db, loaded]);

  return (
    <DbContext.Provider value={{ db, setDb, loaded }}>
      {children}
    </DbContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDb() {
  const ctx = useContext(DbContext);
  if (!ctx) throw new Error("useDb precisa ser usado dentro de <DbProvider>");
  return ctx;
}

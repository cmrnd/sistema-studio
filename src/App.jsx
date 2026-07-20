import { useState } from "react";
import { C } from "./theme";
import { GlobalStyle } from "./components/ui";
import { Sidebar } from "./components/layout/Sidebar";
import { LoadingScreen } from "./components/layout/LoadingScreen";
import { DbProvider, useDb } from "./context/DbContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { LoginScreen } from "./features/auth/LoginScreen";
import { Dashboard } from "./features/dashboard/Dashboard";
import { AgendaView } from "./features/agenda/AgendaView";
import { PresencasView } from "./features/presencas/PresencasView";
import { AlunosView } from "./features/alunos/AlunosView";
import { FisioView } from "./features/fisio/FisioView";
import { ContratosView } from "./features/contratos/ContratosView";
import { FinanceiroView } from "./features/financeiro/FinanceiroView";

// decide qual tela mostrar: carregando -> login -> app principal
function AppShell() {
  const { db, setDb, loaded } = useDb();
  const { loggedUser, logout } = useAuth();
  const [view, setView] = useState("inicio");
  const [sidebarRecolhida, setSidebarRecolhida] = useState(false);

  if (!loaded || !db) return <LoadingScreen />;
  if (!loggedUser) return <LoginScreen users={db.users} />;

  return (
    <div className="ss-body" style={{ display: "flex", minHeight: "100vh", background: C.bg }}>
      <GlobalStyle />
      <Sidebar
        loggedUser={loggedUser} view={view} setView={setView} onLogout={logout}
        collapsed={sidebarRecolhida} onToggleCollapsed={() => setSidebarRecolhida((c) => !c)}
      />
      <main className="ss-scroll" style={{ flex: 1, padding: "28px 32px", overflowY: "auto", maxHeight: "100vh" }}>
        {view === "inicio" && <Dashboard db={db} loggedUser={loggedUser} />}
        {view === "agenda" && <AgendaView db={db} setDb={setDb} />}
        {view === "presencas" && <PresencasView db={db} setDb={setDb} />}
        {view === "alunos" && <AlunosView db={db} setDb={setDb} />}
        {view === "fisio" && <FisioView db={db} setDb={setDb} loggedUser={loggedUser} />}
        {view === "contratos" && <ContratosView db={db} setDb={setDb} />}
        {view === "financeiro" && <FinanceiroView db={db} setDb={setDb} />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <DbProvider>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </DbProvider>
  );
}

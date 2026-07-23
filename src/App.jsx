import { useState } from "react";
import { Menu } from "lucide-react";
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
import { PlanosView } from "./features/planos/PlanosView";
import { FinanceiroView } from "./features/financeiro/FinanceiroView";

// decide qual tela mostrar: carregando -> login -> app principal
function AppShell() {
  const { db, setDb, loaded } = useDb();
  const { loggedUser, logout } = useAuth();
  const [view, setView] = useState("inicio");
  const [sidebarRecolhida, setSidebarRecolhida] = useState(false);
  const [menuMobileAberto, setMenuMobileAberto] = useState(false);
  // Presenças avisa aqui quando tem rascunho não salvo (ver PresencasView.jsx) — evita
  // perder essas alterações silenciosamente ao trocar de tela ou sair, sem precisar de
  // um roteador de verdade pra isso.
  const [presencasNaoSalvas, setPresencasNaoSalvas] = useState(false);

  if (!loaded || !db) return <LoadingScreen />;
  if (!loggedUser) return <LoginScreen users={db.users} />;

  function confirmarSaidaPendente() {
    return !presencasNaoSalvas || window.confirm("Você tem alterações não salvas em Presenças. Deseja sair mesmo assim?");
  }
  function mudarView(novaView) {
    if (novaView !== view && !confirmarSaidaPendente()) return;
    setView(novaView);
  }
  function sair() {
    if (!confirmarSaidaPendente()) return;
    logout();
  }

  return (
    <div className="ss-body" style={{ display: "flex", minHeight: "100vh", background: C.bg }}>
      <GlobalStyle />
      <Sidebar
        loggedUser={loggedUser} view={view} setView={mudarView} onLogout={sair}
        collapsed={sidebarRecolhida} onToggleCollapsed={() => setSidebarRecolhida((c) => !c)}
        mobileAberto={menuMobileAberto} onFecharMobile={() => setMenuMobileAberto(false)}
      />
      <main className="ss-scroll ss-main" style={{ flex: 1, padding: "28px 32px", overflowY: "auto", maxHeight: "100vh" }}>
        {/* botão ☰: só aparece no mobile (ver .ss-mobile-topbar em GlobalStyle.jsx)
            — no desktop o menu já fica sempre visível, então não faz sentido aqui. */}
        <button
          className="ss-mobile-topbar"
          onClick={() => setMenuMobileAberto(true)}
          style={{ display: "none", alignItems: "center", gap: 8, background: "none", border: "none", cursor: "pointer", color: C.ink, padding: 0, marginBottom: 16 }}
        >
          <Menu size={20} />
        </button>
        {view === "inicio" && <Dashboard db={db} loggedUser={loggedUser} />}
        {view === "agenda" && <AgendaView db={db} setDb={setDb} />}
        {view === "presencas" && <PresencasView db={db} setDb={setDb} onAlteracoesPendentes={setPresencasNaoSalvas} />}
        {view === "alunos" && <AlunosView db={db} setDb={setDb} />}
        {view === "fisio" && <FisioView db={db} setDb={setDb} loggedUser={loggedUser} />}
        {view === "planos" && <PlanosView db={db} setDb={setDb} />}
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

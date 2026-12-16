import { useEffect, useRef, useState } from "react";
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
import { EmDesenvolvimento } from "./features/emDesenvolvimento/EmDesenvolvimento";
import { PainelView } from "./features/painel/PainelView";
import { ReposicoesView } from "./features/reposicoes/ReposicoesView";
import { VIEW_PADRAO } from "./constants";
import { podeAcessar } from "./utils/navegacao";

const MSG_PRESENCAS_NAO_SALVAS = "Você tem alterações não salvas em Frequência. Deseja sair mesmo assim?";

// a tela aberta fica no hash da URL (ex: #/alunos-presencas) — sem roteador de
// verdade, mas permite recarregar a página na mesma tela, usar o voltar do
// navegador e testar o acesso direto a uma tela restrita
function lerViewDoHash() {
  return window.location.hash.replace(/^#\/?/, "") || VIEW_PADRAO;
}

function trocarHash(viewId) {
  window.history.replaceState(null, "", `#/${viewId}`);
}

// decide qual tela mostrar: carregando -> login -> app principal
function AppShell() {
  const { db, setDb, loaded } = useDb();
  const { loggedUser, logout } = useAuth();
  const [view, setView] = useState(lerViewDoHash);
  const [sidebarRecolhida, setSidebarRecolhida] = useState(false);
  const [menuMobileAberto, setMenuMobileAberto] = useState(false);
  // Presenças avisa aqui quando tem rascunho não salvo (ver PresencasView.jsx) — evita
  // perder essas alterações silenciosamente ao trocar de tela ou sair, sem precisar de
  // um roteador de verdade pra isso.
  const [presencasNaoSalvas, setPresencasNaoSalvas] = useState(false);

  // simulação de permissão: tela restrita (ou inexistente) para o perfil logado cai
  // na Agenda do dia. A validação real vai acontecer no backend.
  const papel = loggedUser?.papel;
  const viewAtual = podeAcessar(view, papel) ? view : VIEW_PADRAO;

  // o listener de hashchange é registrado uma vez só, então lê os valores atuais por ref
  const viewRef = useRef(viewAtual);
  const papelRef = useRef(papel);
  const presencasNaoSalvasRef = useRef(presencasNaoSalvas);
  useEffect(() => {
    viewRef.current = viewAtual;
    papelRef.current = papel;
    presencasNaoSalvasRef.current = presencasNaoSalvas;
  }, [viewAtual, papel, presencasNaoSalvas]);

  // mantém a URL igual à tela mostrada (ex: depois de redirecionar uma tela restrita)
  useEffect(() => {
    if (papel && lerViewDoHash() !== viewAtual) trocarHash(viewAtual);
  }, [papel, viewAtual]);

  // hash alterado por fora do menu: digitado na barra de endereço ou voltar/avançar do navegador
  useEffect(() => {
    function aoMudarHash() {
      const pedida = lerViewDoHash();
      const destino = podeAcessar(pedida, papelRef.current) ? pedida : VIEW_PADRAO;
      if (destino === viewRef.current) {
        if (pedida !== destino) trocarHash(destino);
        return;
      }
      if (presencasNaoSalvasRef.current && !window.confirm(MSG_PRESENCAS_NAO_SALVAS)) {
        trocarHash(viewRef.current);
        return;
      }
      if (pedida !== destino) trocarHash(destino);
      viewRef.current = destino;
      setView(destino);
    }
    window.addEventListener("hashchange", aoMudarHash);
    return () => window.removeEventListener("hashchange", aoMudarHash);
  }, []);

  if (!loaded || !db) return <LoadingScreen />;
  if (!loggedUser) return <LoginScreen users={db.users} />;

  function confirmarSaidaPendente() {
    return !presencasNaoSalvas || window.confirm(MSG_PRESENCAS_NAO_SALVAS);
  }
  function mudarView(novaView) {
    if (novaView === viewAtual || !confirmarSaidaPendente()) return;
    // atualiza o ref antes do hash, pro listener de hashchange reconhecer a navegação
    // como já feita e não pedir confirmação de novo
    viewRef.current = novaView;
    setView(novaView);
    window.location.hash = `/${novaView}`;
  }
  function sair() {
    if (!confirmarSaidaPendente()) return;
    // próximo login começa na tela padrão, não na tela que o perfil anterior deixou aberta
    viewRef.current = VIEW_PADRAO;
    setView(VIEW_PADRAO);
    trocarHash(VIEW_PADRAO);
    logout();
  }

  return (
    <div className="ss-body" style={{ display: "flex", minHeight: "100vh", background: C.bg }}>
      <GlobalStyle />
      <Sidebar
        loggedUser={loggedUser} view={viewAtual} setView={mudarView} onLogout={sair}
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
        {viewAtual === "dashboard" && <PainelView db={db} />}
        {viewAtual === "agenda-dia" && <Dashboard db={db} loggedUser={loggedUser} />}
        {viewAtual === "agenda" && <AgendaView db={db} setDb={setDb} />}
        {viewAtual === "alunos-cadastro" && <AlunosView db={db} setDb={setDb} />}
        {viewAtual === "alunos-presencas" && <PresencasView db={db} setDb={setDb} onAlteracoesPendentes={setPresencasNaoSalvas} />}
        {viewAtual === "alunos-planos" && <PlanosView db={db} setDb={setDb} />}
        {viewAtual === "alunos-reposicoes" && <ReposicoesView db={db} />}
        {viewAtual === "fisios-cadastro" && <EmDesenvolvimento titulo="Lista de fisioterapeutas" subtitle="Cadastro dos fisioterapeutas do studio." />}
        {viewAtual === "fisios-acompanhamento" && <FisioView db={db} setDb={setDb} loggedUser={loggedUser} />}
        {viewAtual === "financeiro-pagamentos" && <FinanceiroView db={db} setDb={setDb} />}
        {viewAtual === "financeiro-contas" && <EmDesenvolvimento titulo="Despesas do studio" subtitle="Contas e despesas do studio." />}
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

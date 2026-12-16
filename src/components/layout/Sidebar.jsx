import { useState } from "react";
import { ChevronDown, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { C } from "../../theme";
import { PAPEL_LABEL } from "../../constants";
import { getMenusDoPapel, getMenuDaView } from "../../utils/navegacao";
import logo from "../../assets/logo-juliana-barros.png";

const LARGURA_EXPANDIDA = 218;
const LARGURA_RECOLHIDA = 64;

// menu lateral: menus principais expansíveis (Início, Alunos...) com os submenus
// de cada tela, filtrados por papel do usuário (ver constants.js:NAV_MENUS) + sair.
// Todos abrem/fecham ao clicar; o menu da tela aberta se expande sozinho sempre
// que a tela muda, mas pode ser fechado normalmente depois.
// no desktop pode ser recolhido para um trilho só de ícones, liberando espaço
// pro conteúdo principal — a largura anima via transition e o <main> ganha o
// espaço automaticamente por ser flex:1 no layout do App. No mobile (ver
// @media em GlobalStyle.jsx) vira uma gaveta escondida por padrão
// (`position:fixed` + translateX), aberta pelo botão ☰ do App.jsx
// (`mobileAberto`) e fechada pelo backdrop ou ao navegar (`onFecharMobile`).
export function Sidebar({ loggedUser, view, setView, onLogout, collapsed, onToggleCollapsed, mobileAberto, onFecharMobile }) {
  const menus = getMenusDoPapel(loggedUser.papel);
  const menuAtivo = getMenuDaView(view);
  const [abertos, setAbertos] = useState(() => new Set([menuAtivo]));
  // ao trocar de tela (pelo menu ou pelo hash da URL), garante o menu dela aberto —
  // ajuste de estado durante o render, sem useEffect (padrão recomendado pelo React)
  const [menuAtivoAnterior, setMenuAtivoAnterior] = useState(menuAtivo);
  if (menuAtivo !== menuAtivoAnterior) {
    setMenuAtivoAnterior(menuAtivo);
    setAbertos((prev) => new Set(prev).add(menuAtivo));
  }

  function irPara(id) {
    setView(id);
    onFecharMobile?.();
  }

  // no trilho recolhido não há espaço pros submenus: clicar no ícone expande o
  // menu lateral já com esse menu aberto
  function clicarMenu(id) {
    if (collapsed) {
      setAbertos((prev) => new Set(prev).add(id));
      onToggleCollapsed();
      return;
    }
    setAbertos((prev) => {
      const novo = new Set(prev);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
  }

  return (
    <>
      {/* backdrop: só existe (no DOM) enquanto a gaveta está aberta — e só fica
          visível no mobile (a classe força display:block só dentro da media
          query em GlobalStyle.jsx; no desktop `mobileAberto` nunca chega a
          ficar true, já que o botão ☰ que o liga também só existe no mobile).
          Clicar fora da gaveta fecha o menu. */}
      {mobileAberto && (
        <div
          className="ss-sidebar-backdrop"
          onClick={onFecharMobile}
          style={{ display: "none", position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 59 }}
        />
      )}
      <div
        className={`ss-body ss-sidebar${mobileAberto ? " ss-sidebar-aberta" : ""}`}
        style={{
          width: collapsed ? LARGURA_RECOLHIDA : LARGURA_EXPANDIDA, background: C.sidebar, color: C.sidebarText,
          display: "flex", flexDirection: "column", flexShrink: 0, overflow: "hidden", transition: "width 0.2s ease",
        }}
      >
      <div className="ss-sidebar-collapse-btn" style={{ padding: collapsed ? "14px 0 0" : "14px 12px 0", display: "flex", justifyContent: collapsed ? "center" : "flex-end" }}>
        <button
          onClick={onToggleCollapsed}
          title={collapsed ? "Expandir menu" : "Recolher menu"}
          className="ss-sidebar-icon-btn"
          style={{ background: "none", border: "none", color: C.sidebarText, cursor: "pointer", padding: 6, borderRadius: 7, display: "flex" }}
        >
          {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>
      <div style={{ padding: collapsed ? "8px 0 16px" : "8px 20px 16px", display: "flex", alignItems: "center", justifyContent: collapsed ? "center" : "flex-start", gap: 9 }}>
        <img src={logo} alt="Logo Juliana Barros" style={{ width: 30, height: 30, borderRadius: 8, objectFit: "cover", flexShrink: 0 }} />
        {!collapsed && <span className="ss-display" style={{ fontWeight: 700, fontSize: 11, color: "#fff", whiteSpace: "nowrap" }}>Pilates Juliana Barros</span>}
      </div>
      <nav className="ss-scroll" style={{ flex: 1, padding: collapsed ? "6px 8px" : "6px 12px", overflowY: "auto" }}>
        {menus.map((menu) => {
          const Icon = menu.icon;
          const contemTelaAberta = menu.id === menuAtivo;
          // menu sem submenus (ex: Dashboard): o próprio botão abre a tela
          const ehFolha = !menu.itens;
          const aberto = !collapsed && !ehFolha && abertos.has(menu.id);
          return (
            <div key={menu.id} style={{ marginBottom: 3 }}>
              <button
                onClick={() => (ehFolha ? irPara(menu.id) : clicarMenu(menu.id))}
                title={collapsed ? menu.label : undefined}
                aria-expanded={collapsed || ehFolha ? undefined : aberto}
                aria-current={ehFolha && contemTelaAberta ? "page" : undefined}
                style={{
                  display: "flex", alignItems: "center", gap: collapsed ? 0 : 10, width: "100%", padding: collapsed ? "10px 0" : "10px 12px",
                  justifyContent: collapsed ? "center" : "flex-start",
                  borderRadius: 9, border: "none", cursor: "pointer", textAlign: "left",
                  // recolhido não mostra o submenu, então o destaque da tela aberta vai pro ícone
                  // do menu; num menu sem submenus o destaque fica sempre nele
                  background: (collapsed || ehFolha) && contemTelaAberta ? "rgba(226, 213, 203, 0.18)" : "transparent",
                  color: contemTelaAberta ? "#fff" : C.sidebarText, fontSize: 13.5, fontWeight: contemTelaAberta ? 700 : 500,
                }}
              >
                <Icon size={16} color={contemTelaAberta ? C.accent : C.sidebarText} style={{ flexShrink: 0 }} />
                {!collapsed && (
                  <>
                    <span style={{ flex: 1 }}>{menu.label}</span>
                    {!ehFolha && <ChevronDown size={14} style={{ flexShrink: 0, transition: "transform 0.15s ease", transform: aberto ? "rotate(0deg)" : "rotate(-90deg)" }} />}
                  </>
                )}
              </button>
              {aberto && (
                <div style={{ marginTop: 2 }}>
                  {menu.itens.map((item) => {
                    const active = view === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => irPara(item.id)}
                        aria-current={active ? "page" : undefined}
                        style={{
                          display: "block", width: "100%", padding: "8px 12px 8px 38px", marginBottom: 2,
                          borderRadius: 9, border: "none", cursor: "pointer", textAlign: "left",
                          background: active ? "rgba(226, 213, 203, 0.18)" : "transparent",
                          color: active ? "#fff" : C.sidebarText, fontSize: 13, fontWeight: active ? 700 : 500,
                        }}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
      <div style={{ padding: collapsed ? "14px 8px" : 14, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: collapsed ? 0 : 9, marginBottom: 10, padding: collapsed ? 0 : "0 4px", justifyContent: collapsed ? "center" : "flex-start" }}>
          <div
            title={collapsed ? loggedUser.nome : undefined}
            style={{ width: 28, height: 28, borderRadius: "50%", background: "rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#fff", flexShrink: 0 }}
          >
            {loggedUser.nome.slice(0, 2).toUpperCase()}
          </div>
          {!collapsed && (
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{loggedUser.nome}</div>
              <div style={{ fontSize: 10.5, color: C.sidebarText }}>{PAPEL_LABEL[loggedUser.papel]}</div>
            </div>
          )}
        </div>
        <button
          onClick={onLogout}
          title={collapsed ? "Sair" : undefined}
          style={{ display: "flex", alignItems: "center", justifyContent: collapsed ? "center" : "flex-start", gap: collapsed ? 0 : 7, width: "100%", background: "none", border: "none", color: C.sidebarText, fontSize: 12.5, cursor: "pointer", padding: "6px 4px" }}
        >
          <LogOut size={14} /> {!collapsed && "Sair"}
        </button>
      </div>
      </div>
    </>
  );
}

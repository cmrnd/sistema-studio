import { LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { C } from "../../theme";
import { NAV_ITEMS, PAPEL_LABEL } from "../../constants";
import logo from "../../assets/logo-juliana-barros.png";

const LARGURA_EXPANDIDA = 218;
const LARGURA_RECOLHIDA = 64;

// menu lateral: navegação entre telas (filtrada por papel do usuário) + sair.
// no desktop pode ser recolhido para um trilho só de ícones, liberando espaço
// pro conteúdo principal — a largura anima via transition e o <main> ganha o
// espaço automaticamente por ser flex:1 no layout do App. No mobile (ver
// @media em GlobalStyle.jsx) vira uma gaveta escondida por padrão
// (`position:fixed` + translateX), aberta pelo botão ☰ do App.jsx
// (`mobileAberto`) e fechada pelo backdrop ou ao navegar (`onFecharMobile`).
export function Sidebar({ loggedUser, view, setView, onLogout, collapsed, onToggleCollapsed, mobileAberto, onFecharMobile }) {
  const items = NAV_ITEMS.filter((i) => i.roles.includes(loggedUser.papel));

  function irPara(id) {
    setView(id);
    onFecharMobile?.();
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
      <nav style={{ flex: 1, padding: collapsed ? "6px 8px" : "6px 12px" }}>
        {items.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              onClick={() => irPara(item.id)}
              title={collapsed ? item.label : undefined}
              style={{
                display: "flex", alignItems: "center", gap: collapsed ? 0 : 10, width: "100%", padding: collapsed ? "10px 0" : "10px 12px",
                justifyContent: collapsed ? "center" : "flex-start",
                marginBottom: 3, borderRadius: 9, border: "none", cursor: "pointer", textAlign: "left",
                background: active ? "rgba(226, 213, 203, 0.18)" : "transparent",
                color: active ? "#fff" : C.sidebarText, fontSize: 13.5, fontWeight: active ? 700 : 500,
              }}
            >
              <Icon size={16} color={active ? C.accent : C.sidebarText} style={{ flexShrink: 0 }} />
              {!collapsed && item.label}
            </button>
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

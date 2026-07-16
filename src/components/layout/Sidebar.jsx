import { LogOut } from "lucide-react";
import { C } from "../../theme";
import { NAV_ITEMS, PAPEL_LABEL } from "../../constants";
import logo from "../../assets/logo-juliana-barros.png";

// menu lateral fixo: navegação entre telas (filtrada por papel do usuário) + sair
export function Sidebar({ loggedUser, view, setView, onLogout }) {
  const items = NAV_ITEMS.filter((i) => i.roles.includes(loggedUser.papel));
  return (
    <div className="ss-body" style={{ width: 218, background: C.sidebar, color: C.sidebarText, display: "flex", flexDirection: "column", flexShrink: 0 }}>
      <div style={{ padding: "22px 20px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <img src={logo} alt="Logo Juliana Barros" style={{ width: 30, height: 30, borderRadius: 8, objectFit: "cover" }} />
          <span className="ss-display" style={{ fontWeight: 700, fontSize: 11, color: "#fff" }}>Pilates Juliana Barros</span>
        </div>
      </div>
      <nav style={{ flex: 1, padding: "6px 12px" }}>
        {items.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              style={{
                display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "10px 12px",
                marginBottom: 3, borderRadius: 9, border: "none", cursor: "pointer", textAlign: "left",
                background: active ? "rgba(226, 213, 203, 0.18)" : "transparent",
                color: active ? "#fff" : C.sidebarText, fontSize: 13.5, fontWeight: active ? 700 : 500,
              }}
            >
              <Icon size={16} color={active ? C.accent : C.sidebarText} />
              {item.label}
            </button>
          );
        })}
      </nav>
      <div style={{ padding: 14, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 10, padding: "0 4px" }}>
          <div style={{ width: 28, height: 28, borderRadius: "50%", background: "rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#fff" }}>
            {loggedUser.nome.slice(0, 2).toUpperCase()}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{loggedUser.nome}</div>
            <div style={{ fontSize: 10.5, color: C.sidebarText }}>{PAPEL_LABEL[loggedUser.papel]}</div>
          </div>
        </div>
        <button onClick={onLogout} style={{ display: "flex", alignItems: "center", gap: 7, background: "none", border: "none", color: C.sidebarText, fontSize: 12.5, cursor: "pointer", padding: "6px 4px" }}>
          <LogOut size={14} /> Sair
        </button>
      </div>
    </div>
  );
}

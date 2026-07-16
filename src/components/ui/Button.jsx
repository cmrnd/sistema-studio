import { C } from "../../theme";

// botão padrão do sistema (variant: primary | secondary | ghost | danger)
export function Button({ children, onClick, variant = "primary", icon: Icon, type = "button", disabled, full }) {
  const base = {
    primary: { background: C.accent, color: "#fff", border: "none" },
    secondary: { background: "#fff", color: C.ink, border: `1px solid ${C.border}` },
    ghost: { background: "transparent", color: C.inkSoft, border: "none" },
    danger: { background: "#fff", color: C.danger, border: `1px solid ${C.dangerSoft}` },
  };
  const style = base[variant] || base.primary;
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={"ss-body" + (variant === "primary" ? " ss-btn-accent" : "")}
      style={{
        ...style, padding: "9px 16px", borderRadius: 9, fontSize: 13.5, fontWeight: 600,
        display: "inline-flex", alignItems: "center", gap: 6, cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1, width: full ? "100%" : "auto", justifyContent: full ? "center" : "flex-start",
        transition: "background .15s",
      }}
    >
      {Icon && <Icon size={15} />}
      {children}
    </button>
  );
}

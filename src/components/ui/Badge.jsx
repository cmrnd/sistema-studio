import { C } from "../../theme";

// etiqueta colorida genérica (ex: "Ativo", "Fisio: Thais")
export function Badge({ children, tone = "sage" }) {
  const map = {
    sage: { bg: C.sageSoft, text: "#3F4A3D" },
    accent: { bg: C.accentSoft, text: C.accentDark },
    success: { bg: C.successSoft, text: "#3D5226" },
    danger: { bg: C.dangerSoft, text: C.danger },
    neutral: { bg: C.borderSoft, text: C.inkSoft },
  };
  const t = map[tone] || map.sage;
  return (
    <span
      className="ss-mono ss-body"
      style={{
        background: t.bg, color: t.text, fontSize: 11.5, fontWeight: 600,
        padding: "3px 8px", borderRadius: 6, letterSpacing: 0.2, whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

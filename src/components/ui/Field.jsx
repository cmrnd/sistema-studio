import { C } from "../../theme";

// label + input agrupados, usado em todos os formulários
export function Field({ label, children }) {
  return (
    <label className="ss-body" style={{ display: "block", marginBottom: 14 }}>
      <span style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.inkSoft, marginBottom: 5 }}>{label}</span>
      {children}
    </label>
  );
}

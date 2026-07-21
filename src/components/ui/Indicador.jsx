import { C } from "../../theme";

// bloco de indicador (ex: "Plano" / "32 aulas") — usado no relatório do plano e
// no resumo da ficha do aluno.
export function Indicador({ label, valor }) {
  return (
    <div style={{ background: C.bg, borderRadius: 10, padding: "10px 12px", textAlign: "center", minWidth: 0 }}>
      <div className="ss-mono" style={{ fontSize: 18, fontWeight: 700, color: C.ink }}>{valor ?? "—"}</div>
      <div style={{ fontSize: 10.5, color: C.inkSoft, marginTop: 2, textTransform: "uppercase", letterSpacing: 0.3 }}>{label}</div>
    </div>
  );
}

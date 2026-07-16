import { C } from "../../theme";

// título + subtítulo no topo de cada tela (Agenda, Alunos, Fisio...)
export function SectionTitle({ children, subtitle }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <h2 className="ss-display" style={{ fontSize: 19, fontWeight: 700, color: C.ink, margin: 0 }}>{children}</h2>
      {subtitle && <p className="ss-body" style={{ fontSize: 13, color: C.inkSoft, margin: "4px 0 0" }}>{subtitle}</p>}
      <div className="ss-stitch" style={{ marginTop: 10 }} />
    </div>
  );
}

import { C } from "../../theme";
import { PRESENCA_STATUS } from "../../constants";

// etiqueta colorida de status de aula (Presença/Falta/Desmarcou/.../Pendente) —
// usa sempre as MESMAS cores em toda a aplicação (Agenda, Presenças, Relatórios),
// porque a tela Presenças é a fonte única da verdade pro status de cada aula.
// `options` deixa outras telas estenderem o vocabulário (ex.: Relatórios soma
// "Reposição" via STATUS_RELATORIO) sem duplicar as cores base.
export function PresencaStatusBadge({ status, options = PRESENCA_STATUS }) {
  const cfg = options.find((s) => s.id === status) || { label: "Pendente", color: C.inkSoft, bg: C.borderSoft };
  return (
    <span
      className="ss-mono ss-body"
      style={{ display: "inline-flex", alignItems: "center", gap: 5, background: cfg.bg, color: cfg.color, fontSize: 11.5, fontWeight: 600, padding: "3px 8px", borderRadius: 6, whiteSpace: "nowrap" }}
    >
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: cfg.color, flexShrink: 0 }} />
      {cfg.label}
    </span>
  );
}
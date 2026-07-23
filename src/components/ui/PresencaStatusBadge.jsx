import { C } from "../../theme";
import { AULA_STATUS } from "../../constants";

// etiqueta colorida de status de uma aula (Agendada/Presença/Falta/Desmarcou/...) —
// usa sempre as MESMAS cores em toda a aplicação (Agenda, Presenças, Ficha do Aluno),
// porque `aula.status` é a fonte única da verdade (ver utils/aulas.js).
export function PresencaStatusBadge({ status, options = AULA_STATUS }) {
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
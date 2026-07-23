import { C } from "../../theme";
import { AULA_STATUS } from "../../constants";

// etiqueta colorida de status de uma aula (Pendente/Presença/Falta/Reposição/...) —
// usa sempre as MESMAS cores em toda a aplicação (Agenda, Presenças, Ficha do Aluno),
// porque `aula.status` é a fonte única da verdade (ver utils/aulas.js).
export function PresencaStatusBadge({ status, options = AULA_STATUS }) {
  // fallback só pra um status realmente desconhecido (não devia acontecer, já que toda
  // aula sempre tem um `status` válido) — rótulo diferente de "Pendente" de propósito,
  // que agora é um status de verdade (ver constants.js:AULA_STATUS), não "sem status".
  const cfg = options.find((s) => s.id === status) || { label: "Sem status", color: C.inkSoft, bg: C.borderSoft };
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
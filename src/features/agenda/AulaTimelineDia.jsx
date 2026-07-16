import { Edit2, Plus } from "lucide-react";
import { C } from "../../theme";
import { StatusBadge, EmptyState } from "../../components/ui";
import { HORARIOS_OFICIAIS } from "../../constants";
import { formatDateBR } from "../../utils/date";
import { CalendarDays } from "lucide-react";

// bloco de uma aula dentro de uma linha de horário; várias aulas no mesmo horário
// dividem a linha lado a lado (eventos simultâneos, como no Google Agenda). aula
// "fixa" abre uma nova ocorrência ao clicar; desmarcada/reposição abrem edição.
function BlocoAula({ a, onNovaOcorrencia, onEditar }) {
  const cor = a.status === "desmarcada" ? C.danger : a.status === "reposicao" ? C.accent : C.sage;
  const editavel = a.status === "desmarcada" || a.status === "reposicao";
  const titulo = [a.obs, a.status === "reposicao" && a.origemData ? `vindo de ${formatDateBR(a.origemData)}` : null]
    .filter(Boolean).join(" · ") || undefined;

  return (
    <div
      onClick={() => (editavel ? onEditar(a) : onNovaOcorrencia(a))}
      title={titulo}
      className="ss-bloco-aula"
      style={{ flex: "1 0 118px", minWidth: 0, padding: "7px 9px", borderRadius: 8, background: C.bg, borderLeft: `3px solid ${cor}`, cursor: "pointer" }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 4 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.alunoNome}</div>
          <div style={{ fontSize: 10.5, color: C.inkSoft, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.modalidade}</div>
        </div>
        {editavel ? <Edit2 size={11} color={C.inkSoft} style={{ flexShrink: 0, marginTop: 2 }} /> : <Plus size={11} color={C.inkSoft} style={{ flexShrink: 0, marginTop: 2 }} />}
      </div>
      {a.status !== "fixa" && <div style={{ marginTop: 4 }}><StatusBadge status={a.status} /></div>}
    </div>
  );
}

// timeline do dia selecionado na Agenda: uma linha por horário oficial (+ horários fora
// da grade, ex. reposição com horário digitado manualmente) — mesmo padrão visual do
// card "Aulas de hoje" da Home, com blocos clicáveis para marcar/editar ocorrências.
export function AulaTimelineDia({ aulas, onNovaOcorrencia, onEditar }) {
  if (aulas.length === 0) {
    return <EmptyState icon={CalendarDays} text="Sem aulas nesta data." />;
  }
  const horarios = Array.from(new Set([...HORARIOS_OFICIAIS, ...aulas.map((a) => a.horario)])).sort();

  return (
    <div className="ss-scroll" style={{ maxHeight: 500, overflowY: "auto" }}>
      {horarios.map((h) => {
        const aulasDoHorario = aulas.filter((a) => a.horario === h);
        return (
          <div key={h} style={{ display: "flex", borderTop: `1px solid ${C.borderSoft}`, padding: "8px 0" }}>
            <div className="ss-mono" style={{ width: 42, flexShrink: 0, fontSize: 10.5, color: C.inkSoft, padding: "7px 6px 0 0" }}>{h}</div>
            {aulasDoHorario.length > 0 && (
              <div style={{ flex: 1, minWidth: 0, display: "flex", gap: 6, overflowX: "auto" }}>
                {aulasDoHorario.map((a) => (
                  <BlocoAula key={a.key} a={a} onNovaOcorrencia={onNovaOcorrencia} onEditar={onEditar} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

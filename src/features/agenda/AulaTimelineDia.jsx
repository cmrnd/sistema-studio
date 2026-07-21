import { Edit2, Plus } from "lucide-react";
import { C } from "../../theme";
import { StatusBadge, PresencaStatusBadge, EmptyState } from "../../components/ui";
import { HORARIOS_TURNO } from "../../constants";
import { formatDateBR } from "../../utils/date";
import { agruparAulasPorPeriodo } from "../../utils/agenda";
import { getStatusDaAula } from "../../utils/statusDia";
import { CalendarDays } from "lucide-react";

// bloco de uma aula dentro do agrupamento de um horário; todas as aulas do mesmo
// horário pertencem ao mesmo grid e dividem a linha lado a lado (eventos simultâneos,
// como no Google Agenda) — nunca quebram pra uma "lista" vertical. aula "fixa" abre
// uma nova ocorrência ao clicar; desmarcada/reposição abrem edição.
//
// a cor da borda e o badge de status vêm de `presencaStatus` (registrado na tela
// Presenças, fonte única da verdade) — não da estrutura própria da Agenda
// (fixa/desmarcada/reposição). Cada aula mostra UM único status principal — nunca
// "Pendente" (ou qualquer status de presença) ao lado de outro rótulo concorrente.
// Por isso o StatusBadge de "Desmarcada" não aparece mais: assim que uma aula é
// desmarcada na Agenda, ela já sincroniza um status de presença real (Desmarcou/
// Studio Desmarcou — ver AgendaView.salvarOcorrencia), que é estritamente mais
// específico e substitui o rótulo genérico. "Reposição" continua aparecendo à
// parte, porque não é um status de presença — é informação de AGENDAMENTO (a
// Agenda ainda controla reposições) sobre uma aula futura, cuja própria presença
// (Pendente até lá) é independente da aula original que ela substitui.
function BlocoAula({ a, onNovaOcorrencia, onEditar }) {
  const statusPresenca = getStatusDaAula(a);
  const cor = statusPresenca?.color || C.border;
  const editavel = a.status === "desmarcada" || a.status === "reposicao";
  const titulo = [
    // "obs" é o motivo do cancelamento (registrado na aula original); "obsReposicao"
    // é a observação própria da reposição — vocabulários separados, ver OcorrenciaModal.
    a.status !== "reposicao" ? a.obs : null,
    a.status === "reposicao" && a.origemData ? `vindo de ${formatDateBR(a.origemData)}` : null,
    a.status === "reposicao" && a.obsReposicao ? a.obsReposicao : null,
    // a própria aula original desmarcada carrega novaData quando também virou uma
    // reposição — mostra pra onde foi, já que ela continua aqui na data de origem.
    a.status === "desmarcada" && a.novaData ? `reposição em ${formatDateBR(a.novaData)}${a.novoHorario ? " " + a.novoHorario : ""}` : null,
    a.fisioterapeutaNome ? `fisio: ${a.fisioterapeutaNome}` : null,
  ].filter(Boolean).join(" · ") || undefined;

  return (
    <div
      onClick={() => (editavel ? onEditar(a) : onNovaOcorrencia(a))}
      title={titulo}
      className="ss-bloco-aula"
      style={{ minWidth: 0, padding: "7px 9px", borderRadius: 8, background: C.bg, borderLeft: `3px solid ${cor}`, cursor: "pointer" }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 4 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.alunoNome}</div>
          <div style={{ fontSize: 10.5, color: C.inkSoft, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.modalidade}</div>
        </div>
        {editavel ? <Edit2 size={11} color={C.inkSoft} style={{ flexShrink: 0, marginTop: 2 }} /> : <Plus size={11} color={C.inkSoft} style={{ flexShrink: 0, marginTop: 2 }} />}
      </div>
      <div style={{ marginTop: 4, display: "flex", flexWrap: "wrap", gap: 4 }}>
        <PresencaStatusBadge status={a.presencaStatus} />
        {a.status === "reposicao" && <StatusBadge status={a.status} />}
      </div>
      {a.status === "desmarcada" && a.novaData && (
        <div style={{ fontSize: 10, color: C.accentDark, marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          → reposição em {formatDateBR(a.novaData)} {a.novoHorario}
        </div>
      )}
      {a.fisioterapeutaNome && (
        <div style={{ fontSize: 10, color: C.inkSoft, marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>Fisio: {a.fisioterapeutaNome}</div>
      )}
    </div>
  );
}

// timeline do dia selecionado na Agenda: uma linha por horário oficial do turno
// escolhido (+ horários fora da grade, ex. reposição com horário digitado manualmente
// antes desta melhoria) — mesmo padrão visual do card "Aulas de hoje" da Home, com
// blocos clicáveis para marcar/editar ocorrências. o filtro de turno é só visual:
// reaproveita `agruparAulasPorPeriodo` (mesma classificação já usada na Home) então
// nenhuma aula desaparece, só passa a ficar visível no outro turno.
export function AulaTimelineDia({ aulas, turno, onNovaOcorrencia, onEditar }) {
  if (aulas.length === 0) {
    return <EmptyState icon={CalendarDays} text="Sem aulas nesta data." />;
  }
  const { dia, noite } = agruparAulasPorPeriodo(aulas);
  const aulasDoTurno = turno === "tarde" ? noite : dia;
  const horariosOficiaisDoTurno = HORARIOS_TURNO[turno] || HORARIOS_TURNO.manha;
  const horarios = Array.from(new Set([...horariosOficiaisDoTurno, ...aulasDoTurno.map((a) => a.horario)])).sort();

  return (
    <div className="ss-scroll" style={{ maxHeight: 500, overflowY: "auto" }}>
      {horarios.map((h) => {
        const aulasDoHorario = aulasDoTurno.filter((a) => a.horario === h);
        return (
          <div key={h} style={{ display: "flex", borderTop: `1px solid ${C.borderSoft}`, padding: "8px 0" }}>
            <div className="ss-mono" style={{ width: 42, flexShrink: 0, fontSize: 10.5, color: C.inkSoft, padding: "7px 6px 0 0" }}>{h}</div>
            {aulasDoHorario.length > 0 && (
              // um único agrupamento por horário: N aulas = N colunas na mesma linha,
              // que encolhem para caber (minmax(0,1fr)) em vez de quebrar como lista.
              <div style={{ flex: 1, minWidth: 0, display: "grid", gridTemplateColumns: `repeat(${aulasDoHorario.length}, minmax(0, 1fr))`, gap: 6 }}>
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

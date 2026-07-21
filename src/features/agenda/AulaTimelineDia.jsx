import { useState } from "react";
import { Edit2, Plus, GripVertical } from "lucide-react";
import { C } from "../../theme";
import { StatusBadge, PresencaStatusBadge, EmptyState } from "../../components/ui";
import { HORARIOS_TURNO } from "../../constants";
import { formatDateBR } from "../../utils/date";
import { agruparAulasPorPeriodo } from "../../utils/agenda";
import { getStatusDaAula } from "../../utils/statusDia";
import { CAPACIDADE_MAXIMA_HORARIO, horarioLotadoEmAulas } from "../../utils/ocupacao";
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
// específico e substitui o rótulo genérico. "Reposição"/"Horário alterado"
// continuam aparecendo à parte, porque não são status de presença — são
// informação de AGENDAMENTO sobre uma aula futura.
function BlocoAula({ a, onNovaOcorrencia, onEditar, onIniciarArraste, onFinalizarArraste }) {
  const statusPresenca = getStatusDaAula(a);
  const cor = statusPresenca?.color || C.border;
  const editavel = a.status === "desmarcada" || a.status === "reposicao";
  // só dá pra arrastar uma aula "ativa" de hoje (fixa ou já movida no próprio dia)
  // que ainda não teve presença registrada — mesma regra de "presença trava
  // edição" usada no modal (ver OcorrenciaModal.jsx): não faz sentido mover uma
  // aula já concluída, nem uma que já é desmarque/reposição (essas têm seus
  // próprios fluxos via modal).
  const podeArrastar = (a.status === "fixa" || a.status === "horario_alterado") && a.presencaStatus !== "presenca";
  const titulo = [
    // "obs" é o motivo do cancelamento (registrado na aula original); "obsReposicao"
    // é a observação própria da reposição — vocabulários separados, ver OcorrenciaModal.
    a.status !== "reposicao" ? a.obs : null,
    a.status === "reposicao" && a.origemData ? `vindo de ${formatDateBR(a.origemData)}` : null,
    a.status === "reposicao" && a.obsReposicao ? a.obsReposicao : null,
    // a própria aula original desmarcada carrega novaData quando também virou uma
    // reposição — mostra pra onde foi, já que ela continua aqui na data de origem.
    a.status === "desmarcada" && a.novaData ? `reposição em ${formatDateBR(a.novaData)}${a.novoHorario ? " " + a.novoHorario : ""}` : null,
    a.status === "horario_alterado" ? `originalmente às ${a.horarioOriginal}` : null,
    a.fisioterapeutaNome ? `fisio: ${a.fisioterapeutaNome}` : null,
    // dica explícita: sem isso, nada no card indica que dá pra arrastar (o
    // ícone de "alça" abaixo é discreto e passa despercebido no hover).
    podeArrastar ? "arraste para mudar o horário de hoje" : null,
  ].filter(Boolean).join(" · ") || undefined;

  return (
    <div
      onClick={() => (editavel ? onEditar(a) : onNovaOcorrencia(a))}
      title={titulo}
      className="ss-bloco-aula"
      draggable={podeArrastar}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", a.key);
        onIniciarArraste(a);
      }}
      onDragEnd={() => onFinalizarArraste()}
      // `flex: "0 0 150px"` só tem efeito quando o pai vira `display:flex` no
      // mobile (ver .ss-aulas-horario em GlobalStyle.jsx) — enquanto o pai é
      // grid (desktop), essa propriedade é ignorada.
      style={{ minWidth: 0, flex: "0 0 150px", padding: "7px 9px", borderRadius: 8, background: C.bg, borderLeft: `3px solid ${cor}`, cursor: podeArrastar ? "grab" : "pointer" }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 4 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.alunoNome}</div>
          <div style={{ fontSize: 10.5, color: C.inkSoft, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.modalidade}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 3, flexShrink: 0, marginTop: 2 }}>
          {/* alça de arraste: único indício visual de que o card pode ser movido
              pra outro horário do dia — sem isso, nada sugere que dá pra arrastar. */}
          {podeArrastar && <GripVertical size={12} color={C.inkSoft} style={{ cursor: "grab" }} />}
          {editavel ? <Edit2 size={11} color={C.inkSoft} /> : <Plus size={11} color={C.inkSoft} />}
        </div>
      </div>
      <div style={{ marginTop: 4, display: "flex", flexWrap: "wrap", gap: 4 }}>
        <PresencaStatusBadge status={a.presencaStatus} />
        {(a.status === "reposicao" || a.status === "horario_alterado") && <StatusBadge status={a.status} />}
      </div>
      {a.status === "desmarcada" && a.novaData && (
        <div style={{ fontSize: 10, color: C.accentDark, marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          → reposição em {formatDateBR(a.novaData)} {a.novoHorario}
        </div>
      )}
      {a.status === "horario_alterado" && (
        <div style={{ fontSize: 10, color: C.accentDark, marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          originalmente às {a.horarioOriginal}
        </div>
      )}
      {a.fisioterapeutaNome && (
        <div style={{ fontSize: 10, color: C.inkSoft, marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>Fisio: {a.fisioterapeutaNome}</div>
      )}
    </div>
  );
}

// timeline do dia selecionado na Agenda: uma linha por horário oficial do turno
// escolhido (+ horários fora da grade), com blocos clicáveis para marcar/editar
// ocorrências e arrastáveis para mover uma aula (fixa ou já movida) pra outro
// horário do MESMO dia — sem tocar aulasFixas do aluno (ver
// utils/ocorrencias.js:aplicarMovimentacaoHorario). O filtro de turno é só
// visual: reaproveita `agruparAulasPorPeriodo` então nenhuma aula desaparece,
// só passa a ficar visível no outro turno (inclusive depois de movida).
export function AulaTimelineDia({ aulas, turno, onNovaOcorrencia, onEditar, onMoverOcorrencia }) {
  const [itemArrastado, setItemArrastado] = useState(null);
  const [horarioSobrevoado, setHorarioSobrevoado] = useState(null);
  const [erro, setErro] = useState(null);

  function iniciarArraste(a) { setItemArrastado(a); setErro(null); }
  function finalizarArraste() { setItemArrastado(null); setHorarioSobrevoado(null); }

  function soltarEm(h) {
    if (!itemArrastado) return;
    if (h === itemArrastado.horario) { finalizarArraste(); return; }
    if (horarioLotadoEmAulas(aulas, h, itemArrastado.exceptionKey)) {
      setErro(`Esse horário já está lotado (${CAPACIDADE_MAXIMA_HORARIO}/${CAPACIDADE_MAXIMA_HORARIO}) — escolha outro horário.`);
      finalizarArraste();
      setTimeout(() => setErro(null), 3000);
      return;
    }
    onMoverOcorrencia(itemArrastado, h);
    finalizarArraste();
  }

  if (aulas.length === 0) {
    return <EmptyState icon={CalendarDays} text="Sem aulas nesta data." />;
  }
  const { dia, noite } = agruparAulasPorPeriodo(aulas);
  const aulasDoTurno = turno === "tarde" ? noite : dia;
  const horariosOficiaisDoTurno = HORARIOS_TURNO[turno] || HORARIOS_TURNO.manha;
  const horarios = Array.from(new Set([...horariosOficiaisDoTurno, ...aulasDoTurno.map((a) => a.horario)])).sort();

  return (
    <div>
      {erro && (
        <div style={{ padding: "8px 10px", marginBottom: 8, borderRadius: 8, background: C.dangerSoft, color: C.danger, fontSize: 12, fontWeight: 600 }}>
          {erro}
        </div>
      )}
      <div className="ss-scroll" style={{ maxHeight: 500, overflowY: "auto" }}>
        {horarios.map((h) => {
          const aulasDoHorario = aulasDoTurno.filter((a) => a.horario === h);
          // destaque da linha só enquanto o usuário arrasta algo: verde se pode
          // soltar aqui, vermelho se esse horário já está lotado.
          const alvoAtual = !!itemArrastado && horarioSobrevoado === h;
          const lotadoParaArraste = alvoAtual && itemArrastado.horario !== h && horarioLotadoEmAulas(aulas, h, itemArrastado.exceptionKey);
          return (
            <div
              key={h}
              onDragOver={(e) => { if (itemArrastado) { e.preventDefault(); setHorarioSobrevoado(h); } }}
              onDragLeave={() => setHorarioSobrevoado((atual) => (atual === h ? null : atual))}
              onDrop={(e) => { e.preventDefault(); soltarEm(h); }}
              style={{
                display: "flex", borderTop: `1px solid ${C.borderSoft}`, padding: "8px 0",
                background: alvoAtual ? (lotadoParaArraste ? C.dangerSoft : C.accentSoft) : "transparent",
                borderRadius: alvoAtual ? 8 : 0,
              }}
            >
              <div className="ss-mono" style={{ width: 42, flexShrink: 0, fontSize: 10.5, color: C.inkSoft, padding: "7px 6px 0 0" }}>{h}</div>
              {aulasDoHorario.length > 0 ? (
                // um único agrupamento por horário: N aulas = N colunas na mesma linha,
                // que encolhem para caber (minmax(0,1fr)) em vez de quebrar como lista.
                // No mobile (.ss-aulas-horario, ver GlobalStyle.jsx) vira uma lista
                // rolável em vez de espremer as colunas indefinidamente.
                <div className="ss-aulas-horario" style={{ flex: 1, minWidth: 0, display: "grid", gridTemplateColumns: `repeat(${aulasDoHorario.length}, minmax(0, 1fr))`, gap: 6 }}>
                  {aulasDoHorario.map((a) => (
                    <BlocoAula
                      key={a.key} a={a} onNovaOcorrencia={onNovaOcorrencia} onEditar={onEditar}
                      onIniciarArraste={iniciarArraste} onFinalizarArraste={finalizarArraste}
                    />
                  ))}
                </div>
              ) : (
                // linha vazia continua sendo alvo de drop (sem isso, um horário sem
                // nenhuma aula hoje não teria onde soltar um card arrastado).
                <div style={{ flex: 1, minHeight: 20 }} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { useState } from "react";
import { Edit2, GripVertical, CalendarDays } from "lucide-react";
import { C } from "../../theme";
import { Badge, EmptyState, PresencaStatusBadge } from "../../components/ui";
import { HORARIOS_TURNO, AULA_STATUS } from "../../constants";
import { formatDateBR } from "../../utils/date";
import { agruparAulasPorPeriodo } from "../../utils/agenda";
import { getStatusDaAula } from "../../utils/statusDia";
import { CAPACIDADE_MAXIMA_HORARIO, horarioLotadoEmAulas } from "../../utils/ocupacao";

// bloco de uma aula dentro do agrupamento de um horário; todas as aulas do mesmo
// horário pertencem ao mesmo grid e dividem a linha lado a lado (eventos simultâneos,
// como no Google Agenda) — nunca quebram pra uma "lista" vertical. Clicar em qualquer
// bloco abre a edição da aula (status, profissional, observação e reposição).
//
// a cor da borda e o badge de status vêm direto de `a.status` (cada aula é um registro
// real — ver utils/aulas.js), sempre presente (toda aula nasce "pendente").
function BlocoAula({ a, onEditar, onIniciarArraste, onFinalizarArraste }) {
  const statusAula = getStatusDaAula(a);
  const cor = statusAula?.color || C.border;
  const ehReposicao = !!a.origemAulaId;
  // só dá pra arrastar uma aula ainda "pendente" (sem status definitivo registrado) —
  // não faz sentido mover uma aula já concluída/desmarcada de horário.
  const podeArrastar = a.status === "pendente";
  const titulo = [
    a.observacao || null,
    ehReposicao && a.origemData ? `reposição da aula de ${formatDateBR(a.origemData)}` : null,
    a.reposicaoData ? `reposição em ${formatDateBR(a.reposicaoData)}${a.reposicaoHorario ? " " + a.reposicaoHorario : ""}` : null,
    a.profissionalNome ? `profissional: ${a.profissionalNome}` : null,
    podeArrastar ? "arraste para mudar o horário de hoje" : null,
  ].filter(Boolean).join(" · ") || undefined;

  return (
    <div
      onClick={() => onEditar(a)}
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
          {podeArrastar && <GripVertical size={12} color={C.inkSoft} style={{ cursor: "grab" }} />}
          <Edit2 size={11} color={C.inkSoft} />
        </div>
      </div>
      <div style={{ marginTop: 4, display: "flex", flexWrap: "wrap", gap: 4 }}>
        <PresencaStatusBadge status={a.status} options={AULA_STATUS} />
        {ehReposicao && <Badge tone="accent">Aula de reposição</Badge>}
      </div>
      {a.reposicaoData && (
        <div style={{ fontSize: 10, color: C.accentDark, marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          → reposição em {formatDateBR(a.reposicaoData)} {a.reposicaoHorario}
        </div>
      )}
      {ehReposicao && a.origemData && (
        <div style={{ fontSize: 10, color: C.inkSoft, marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          de {formatDateBR(a.origemData)}
        </div>
      )}
      {a.profissionalNome && (
        <div style={{ fontSize: 10, color: C.inkSoft, marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>Profissional: {a.profissionalNome}</div>
      )}
    </div>
  );
}

// timeline do dia selecionado na Agenda: uma linha por horário oficial do turno
// escolhido (+ horários fora da grade), com blocos clicáveis para editar aulas e
// arrastáveis para mover uma aula ainda "pendente" pra outro horário do MESMO dia (ver
// utils/aulas.js:moverHorarioMesmoDia). O filtro de turno é só visual: reaproveita
// `agruparAulasPorPeriodo` então nenhuma aula desaparece, só passa a ficar visível no
// outro turno (inclusive depois de movida).
export function AulaTimelineDia({ aulas, turno, onEditar, onMoverAula }) {
  const [itemArrastado, setItemArrastado] = useState(null);
  const [horarioSobrevoado, setHorarioSobrevoado] = useState(null);
  const [erro, setErro] = useState(null);

  function iniciarArraste(a) { setItemArrastado(a); setErro(null); }
  function finalizarArraste() { setItemArrastado(null); setHorarioSobrevoado(null); }

  function soltarEm(h) {
    if (!itemArrastado) return;
    if (h === itemArrastado.horario) { finalizarArraste(); return; }
    if (horarioLotadoEmAulas(aulas, h, itemArrastado.id)) {
      setErro(`Esse horário já está lotado (${CAPACIDADE_MAXIMA_HORARIO}/${CAPACIDADE_MAXIMA_HORARIO}) — escolha outro horário.`);
      finalizarArraste();
      setTimeout(() => setErro(null), 3000);
      return;
    }
    onMoverAula(itemArrastado, h);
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
          const lotadoParaArraste = alvoAtual && itemArrastado.horario !== h && horarioLotadoEmAulas(aulas, h, itemArrastado.id);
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
                      key={a.key} a={a} onEditar={onEditar}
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

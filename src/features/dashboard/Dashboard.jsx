import { useMemo, useState } from "react";
import { CalendarDays, Cake, CalendarClock, CalendarX2, Sun, Moon } from "lucide-react";
import { C } from "../../theme";
import { Card, Badge, EmptyState, SegmentedControl, PresencaStatusBadge } from "../../components/ui";
import { HORARIOS_DIA, HORARIOS_NOITE, TURNOS } from "../../constants";
import { toISO, formatDateBR, getProximoFeriado } from "../../utils/date";
import { getAulasDoDia, getAniversariantesHoje, agruparAulasPorPeriodo } from "../../utils/agenda";
import { getStatusDaAula } from "../../utils/statusDia";
import { getPlanosVencendoNoMes, getNomePlano } from "../../utils/planos";

// bloco de uma aula dentro de uma linha de horário da timeline; várias aulas no
// mesmo horário dividem a linha lado a lado, como eventos simultâneos no Google Agenda
function BlocoAula({ a }) {
  const statusAula = getStatusDaAula(a);
  const cor = statusAula?.color || C.sage;
  return (
    <div style={{ flex: "1 0 110px", minWidth: 0, padding: "6px 9px", borderRadius: 8, background: C.bg, borderLeft: `3px solid ${cor}` }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: C.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.alunoNome}</div>
      <div style={{ fontSize: 10.5, color: C.inkSoft, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.modalidade}</div>
      {a.status !== "pendente" && <div style={{ marginTop: 3 }}><PresencaStatusBadge status={a.status} /></div>}
    </div>
  );
}

// um período do dia dentro do card "Aulas de hoje" (manhã/noite), renderizado como
// timeline: uma linha por horário oficial, no estilo Google Agenda
function TimelinePeriodo({ icon: Icon, titulo, horarios, aulas }) {
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
        <Icon size={13} color={C.inkSoft} />
        <span className="ss-mono" style={{ fontSize: 11, fontWeight: 600, color: C.inkSoft, textTransform: "uppercase", letterSpacing: 0.4 }}>{titulo}</span>
      </div>
      {aulas.length === 0 ? (
        <p style={{ fontSize: 12, color: C.inkSoft, padding: "4px 2px 0" }}>Nenhuma aula neste período.</p>
      ) : (
        <div>
          {/* linhas dos horários oficiais + qualquer horário fora da grade (ex: reposição com
              horário digitado manualmente), para nenhuma aula ficar escondida da timeline */}
          {Array.from(new Set([...horarios, ...aulas.map((a) => a.horario)])).sort().map((h) => {
            const aulasDoHorario = aulas.filter((a) => a.horario === h);
            return (
              <div key={h} style={{ display: "flex", borderTop: `1px solid ${C.borderSoft}`, minHeight: 44 }}>
                <div className="ss-mono" style={{ width: 42, flexShrink: 0, fontSize: 10.5, color: C.inkSoft, padding: "6px 6px 6px 0" }}>{h}</div>
                {aulasDoHorario.length > 0 && (
                  <div style={{ flex: 1, minWidth: 0, display: "flex", gap: 6, padding: "6px 0", overflowX: "auto" }}>
                    {aulasDoHorario.map((a) => <BlocoAula key={a.key} a={a} />)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// tela "Início": resumo do dia (aulas de hoje, aniversariantes, próximo feriado, contadores)
export function Dashboard({ db, loggedUser }) {
  const hojeISO = toISO(new Date());
  const aulasHoje = useMemo(() => getAulasDoDia(db, hojeISO), [db]);
  const { dia: aulasDia, noite: aulasNoite } = useMemo(() => agruparAulasPorPeriodo(aulasHoje), [aulasHoje]);
  const aniversariantes = useMemo(() => getAniversariantesHoje(db.alunos, hojeISO), [db]);
  const proximoFeriado = useMemo(() => getProximoFeriado(hojeISO), []);
  const planosVencendo = useMemo(() => getPlanosVencendoNoMes(db.planos, hojeISO), [db]);
  const [turno, setTurno] = useState("manha");

  const hojeFormatado = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="ss-fade">
      <div style={{ marginBottom: 22 }}>
        <h2 className="ss-display" style={{ fontSize: 21, fontWeight: 700, color: C.ink, margin: 0 }}>
          Olá, {loggedUser.nome.split(" ")[0]}
        </h2>
        <p className="ss-mono" style={{ fontSize: 12.5, color: C.inkSoft, marginTop: 4, textTransform: "capitalize" }}>{hojeFormatado}</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.8fr 1fr", gap: 16 }} className="ss-grid-dash">
        <Card>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
            <CalendarDays size={16} color={C.accent} />
            <h3 className="ss-display" style={{ fontSize: 14.5, fontWeight: 700, margin: 0 }}>Aulas de hoje</h3>
          </div>
          {aulasHoje.length === 0 ? (
            <EmptyState icon={CalendarDays} text="Nenhuma aula prevista para hoje." />
          ) : (
            <div>
              <div style={{ marginBottom: 14 }}>
                <SegmentedControl options={TURNOS} value={turno} onChange={setTurno} />
              </div>
              {turno === "manha" ? (
                <TimelinePeriodo icon={Sun} titulo="Aulas do dia" horarios={HORARIOS_DIA} aulas={aulasDia} />
              ) : (
                <TimelinePeriodo icon={Moon} titulo="Aulas da noite" horarios={HORARIOS_NOITE} aulas={aulasNoite} />
              )}
            </div>
          )}
        </Card>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Card>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <Cake size={16} color={C.accent} />
              <h3 className="ss-display" style={{ fontSize: 14.5, fontWeight: 700, margin: 0 }}>Aniversariante do dia</h3>
            </div>
            {aniversariantes.length === 0 ? (
              <EmptyState icon={Cake} text="Nenhum aniversário hoje." />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {aniversariantes.map((a) => (
                  <div key={a.id} style={{ padding: "9px 10px", borderRadius: 9, background: C.accentSoft }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: C.accentDark }}>{a.nome}</div>
                    <div style={{ fontSize: 11.5, color: C.inkSoft }}>completa {a.idade} anos hoje 🎉</div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <CalendarX2 size={16} color={C.accent} />
              <h3 className="ss-display" style={{ fontSize: 14.5, fontWeight: 700, margin: 0 }}>Vencimentos do mês</h3>
            </div>
            {planosVencendo.length === 0 ? (
              <EmptyState icon={CalendarX2} text="Nenhum plano vence este mês." />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {planosVencendo.map((p) => {
                  const aluno = db.alunos.find((a) => a.id === p.alunoId);
                  return (
                    <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "9px 10px", borderRadius: 9, background: C.bg }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: C.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{aluno?.nome || "Aluno removido"}</div>
                        <div style={{ fontSize: 11.5, color: C.inkSoft }}>{getNomePlano(p)}</div>
                      </div>
                      <span className="ss-mono" style={{ fontSize: 11.5, fontWeight: 600, color: C.inkSoft, whiteSpace: "nowrap" }}>{formatDateBR(p.dataFim)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <CalendarClock size={16} color={C.accent} />
              <h3 className="ss-display" style={{ fontSize: 14.5, fontWeight: 700, margin: 0 }}>Próximo feriado</h3>
            </div>
            {proximoFeriado ? (
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: C.ink }}>{proximoFeriado.nome}</div>
                <div className="ss-mono" style={{ fontSize: 12.5, color: C.inkSoft, marginTop: 3 }}>{formatDateBR(proximoFeriado.data)}</div>
                <div style={{ marginTop: 10 }}>
                  <Badge tone="sage">em {proximoFeriado.diasRestantes} dia{proximoFeriado.diasRestantes !== 1 ? "s" : ""}</Badge>
                </div>
              </div>
            ) : (
              <EmptyState icon={CalendarClock} text="Sem feriados cadastrados." />
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

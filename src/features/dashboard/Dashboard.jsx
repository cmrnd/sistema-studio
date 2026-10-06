import { useMemo } from "react";
import { CalendarDays, Cake, CalendarClock } from "lucide-react";
import { C } from "../../theme";
import { Card, Badge, EmptyState } from "../../components/ui";
import { toISO, formatDateBR, getProximoFeriado } from "../../utils/date";
import { getAulasDoDia, getAniversariantesHoje } from "../../utils/agenda";
import { AulaTimelineDia } from "../agenda/AulaTimelineDia";

// tela "Hoje": resumo do dia (aulas de hoje, aniversariantes, próximo feriado). As aulas
// aparecem na mesma grade corrida do Calendário, só pra visualizar (`somenteLeitura`)
export function Dashboard({ db, loggedUser }) {
  const hojeISO = toISO(new Date());
  const aulasHoje = useMemo(() => getAulasDoDia(db, hojeISO), [db]);
  const aniversariantes = useMemo(() => getAniversariantesHoje(db.alunos, hojeISO), [db]);
  const proximoFeriado = useMemo(() => getProximoFeriado(hojeISO), []);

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
          <AulaTimelineDia
            aulas={aulasHoje} ehHoje somenteLeitura ocultarStatusPendente
            semRolagem textoVazio="Nenhuma aula prevista para hoje."
          />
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

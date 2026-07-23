import { ClipboardList } from "lucide-react";
import { C } from "../../theme";
import { Card, EmptyState, PresencaStatusBadge } from "../../components/ui";
import { AULA_STATUS, MESES } from "../../constants";
import { formatDateBR, parseISO, diaSemanaLabel } from "../../utils/date";

const COLUNAS = "150px 190px 190px 170px 1fr";

// uma linha do histórico: aula original OU aula de reposição, ambas registros normais em
// db.aulas (ver utils/aulas.js) — a única diferença visual é a coluna "Data Reposição",
// que aponta pra frente (pra onde essa aula foi reposta) ou pra trás (de qual aula essa
// é a reposição). Somente leitura: status, profissional, observação e reposição só se
// alteram pela Agenda/Presenças (fonte única da verdade) — aqui é só consulta.
function LinhaAula({ aula, db, fisios }) {
  const origem = aula.origemAulaId ? db.aulas.find((a) => a.id === aula.origemAulaId) : null;
  const reposicao = aula.reposicaoId ? db.aulas.find((a) => a.id === aula.reposicaoId) : null;
  const profissionalNome = fisios.find((f) => f.id === aula.profissionalId)?.nome;

  return (
    <div style={{ display: "grid", gridTemplateColumns: COLUNAS, gap: 10, alignItems: "center", padding: "8px 10px", background: C.bg, borderRadius: 8 }}>
      <span className="ss-mono" style={{ fontSize: 12, fontWeight: 600 }}>
        {formatDateBR(aula.data)}{aula.horario ? ` · ${aula.horario}` : ""}
        <span style={{ display: "block", fontSize: 10.5, fontWeight: 500, color: C.inkSoft }}>{diaSemanaLabel(parseISO(aula.data).getDay())}</span>
      </span>
      <div><PresencaStatusBadge status={aula.status} options={AULA_STATUS} /></div>
      <div>
        {origem ? (
          <span style={{ fontSize: 11.5, color: C.inkSoft }}>Reposição referente à aula do dia {formatDateBR(origem.data)}</span>
        ) : reposicao ? (
          <span className="ss-mono" style={{ fontSize: 11.5, color: C.accentDark, fontWeight: 600 }}>
            Reposição agendada para {formatDateBR(reposicao.data)}{reposicao.horario ? ` ${reposicao.horario}` : ""}
          </span>
        ) : (
          <span style={{ fontSize: 11.5, color: C.inkSoft }}>—</span>
        )}
      </div>
      <span style={{ fontSize: 12.5, color: profissionalNome ? C.ink : C.inkSoft }}>{profissionalNome || "Sem profissional"}</span>
      <span style={{ fontSize: 12.5, color: aula.observacao ? C.ink : C.inkSoft, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {aula.observacao || "—"}
      </span>
    </div>
  );
}

// agrupa as aulas (já ordenadas por data) em blocos por mês/ano, no formato exibido
// como cabeçalho da seção (ex.: "ABRIL DE 2026") — um plano que atravesse a virada do
// ano (ex.: um anual) não mistura os grupos por engano, já que a chave inclui o ano.
function agruparPorMes(aulas) {
  const grupos = [];
  for (const aula of aulas) {
    const d = parseISO(aula.data);
    const chave = `${d.getFullYear()}-${d.getMonth()}`;
    const ultimo = grupos[grupos.length - 1];
    if (ultimo?.chave === chave) {
      ultimo.aulas.push(aula);
    } else {
      grupos.push({ chave, mes: d.getMonth(), ano: d.getFullYear(), aulas: [aula] });
    }
  }
  return grupos;
}

// seção "Histórico de Aulas" de um plano específico (ver features/alunos/PlanosTab.jsx):
// todas as aulas geradas a partir dele (agendadas, realizadas, faltas, desmarques e
// reposições), agrupadas por mês — substitui a antiga planilha externa de controle de
// aulas. Nenhuma aula desaparece: a original nunca muda de data, e uma reposição é
// sempre um novo registro vinculado a ela (ver utils/aulas.js). Cada plano só mostra as
// próprias aulas (`a.planoId === plano.id`) — nunca mistura com outros planos do aluno.
// Tela somente de CONSULTA: status, profissional, observação e reposição só se alteram
// pela Agenda (ver features/agenda/OcorrenciaModal.jsx) ou pela tela Presenças.
export function HistoricoAulasCard({ plano, db, fisios }) {
  const aulasPlano = plano
    ? [...db.aulas].filter((a) => a.planoId === plano.id).sort((a, b) => a.data.localeCompare(b.data) || a.horario.localeCompare(b.horario))
    : [];
  const grupos = agruparPorMes(aulasPlano);

  return (
    <Card style={{ gridColumn: "1 / -1" }}>
      <h3 className="ss-display" style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Histórico de Aulas</h3>
      {!plano ? (
        <EmptyState icon={ClipboardList} text="Selecione um plano para ver seu histórico de aulas." />
      ) : aulasPlano.length === 0 ? (
        <EmptyState icon={ClipboardList} text="Nenhuma aula gerada ainda para este plano." />
      ) : (
        <div style={{ overflowX: "auto" }}>
          <div style={{ minWidth: 820 }}>
            <div style={{ display: "grid", gridTemplateColumns: COLUNAS, gap: 10, padding: "0 10px 8px", fontSize: 11, fontWeight: 600, color: C.inkSoft, textTransform: "uppercase", letterSpacing: 0.3 }}>
              <span>Data</span>
              <span>Status</span>
              <span>Data Reposição</span>
              <span>Profissional</span>
              <span>Observação</span>
            </div>
            <div className="ss-scroll" style={{ maxHeight: 520, overflowY: "auto", display: "flex", flexDirection: "column", gap: 14 }}>
              {grupos.map((grupo) => (
                <div key={grupo.chave}>
                  <div className="ss-mono" style={{ fontSize: 11.5, fontWeight: 700, color: C.accentDark, textTransform: "uppercase", letterSpacing: 0.4, padding: "0 10px 6px" }}>
                    {MESES[grupo.mes]} de {grupo.ano}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                    {grupo.aulas.map((aula) => (
                      <LinhaAula key={aula.id} aula={aula} db={db} fisios={fisios} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

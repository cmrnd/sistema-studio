import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { C } from "../../theme";
import { Card, Button, SectionTitle } from "../../components/ui";
import { DIAS_SEMANA_ABREV, MESES } from "../../constants";
import { pad, toISO, formatDateBR, diasNoMes } from "../../utils/date";
import { getAulasDoDia } from "../../utils/agenda";
import { uid } from "../../utils/id";
import { OcorrenciaModal } from "./OcorrenciaModal";
import { AulaTimelineDia } from "./AulaTimelineDia";

// tela "Agenda": calendário mensal + lista de aulas do dia selecionado
export function AgendaView({ db, setDb }) {
  const hoje = new Date();
  const [ano, setAno] = useState(hoje.getFullYear());
  const [mes, setMes] = useState(hoje.getMonth());
  const [diaSelecionado, setDiaSelecionado] = useState(toISO(hoje));
  const [modalAberto, setModalAberto] = useState(false);
  const [itemEditando, setItemEditando] = useState(null);
  const [preSelecionado, setPreSelecionado] = useState(null);

  const hojeISO = toISO(hoje);
  const totalDias = diasNoMes(ano, mes);
  const primeiroDow = new Date(ano, mes, 1).getDay();

  const contagemPorDia = useMemo(() => {
    const map = {};
    for (let d = 1; d <= totalDias; d++) {
      const iso = `${ano}-${pad(mes + 1)}-${pad(d)}`;
      map[iso] = getAulasDoDia(db, iso).filter((a) => a.status !== "remanejada");
    }
    return map;
  }, [db, ano, mes]);

  function mudarMes(delta) {
    let novoMes = mes + delta, novoAno = ano;
    if (novoMes < 0) { novoMes = 11; novoAno--; }
    if (novoMes > 11) { novoMes = 0; novoAno++; }
    setMes(novoMes); setAno(novoAno);
  }

  const aulasDoDiaSelecionado = contagemPorDia[diaSelecionado] || [];
  const aulasParaOcorrencia = aulasDoDiaSelecionado.filter((a) => a.status === "fixa");

  function salvarOcorrencia(payload) {
    // a chave da exceção sempre começa com a data da aula fixa original,
    // então usamos ela pro histórico em vez de `diaSelecionado` — isso mantém
    // o registro correto mesmo ao editar uma reposição a partir da data de destino.
    const dataOriginal = payload.key.split("_")[0];
    setDb((prev) => {
      const exceptions = { ...prev.exceptions, [payload.key]: { tipo: payload.tipo, obs: payload.obs, novaData: payload.novaData, novoHorario: payload.novoHorario } };
      const alunos = prev.alunos.map((a) => {
        if (a.id !== payload.alunoId) return a;
        const historico = [...(a.historicoReposicoes || []), {
          id: uid("hr"), data: dataOriginal, tipo: payload.tipo, obs: payload.obs,
          novaData: payload.novaData, novoHorario: payload.novoHorario,
        }];
        return { ...a, historicoReposicoes: historico };
      });
      return { ...prev, exceptions, alunos };
    });
    setModalAberto(false);
    setItemEditando(null);
    setPreSelecionado(null);
  }

  // clique num bloco "fixa" da timeline: abre o modal já com esse aluno/horário
  // selecionados, sem cair no modo de edição (o dropdown continua trocável).
  function abrirNovaOcorrencia(aula) {
    setPreSelecionado({ alunoId: aula.alunoId, horario: aula.horario });
    setModalAberto(true);
  }

  const celulas = [];
  for (let i = 0; i < primeiroDow; i++) celulas.push(null);
  for (let d = 1; d <= totalDias; d++) celulas.push(d);

  return (
    <div className="ss-fade">
      <SectionTitle subtitle="Aulas fixas, reposições e desmarques do ano todo.">Agenda</SectionTitle>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button onClick={() => mudarMes(-1)} style={{ border: `1px solid ${C.border}`, background: "#fff", borderRadius: 8, padding: 6, cursor: "pointer" }}><ChevronLeft size={16} /></button>
          <span className="ss-display" style={{ fontSize: 15.5, fontWeight: 700, minWidth: 150, textAlign: "center" }}>{MESES[mes]} {ano}</span>
          <button onClick={() => mudarMes(1)} style={{ border: `1px solid ${C.border}`, background: "#fff", borderRadius: 8, padding: 6, cursor: "pointer" }}><ChevronRight size={16} /></button>
        </div>
        <Button variant="secondary" onClick={() => { setMes(hoje.getMonth()); setAno(hoje.getFullYear()); setDiaSelecionado(hojeISO); }}>Hoje</Button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 16 }} className="ss-grid-agenda">
        <Card style={{ padding: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4, marginBottom: 6 }}>
            {DIAS_SEMANA_ABREV.map((d) => (
              <div key={d} className="ss-mono" style={{ textAlign: "center", fontSize: 11, color: C.inkSoft, fontWeight: 600, padding: "4px 0" }}>{d}</div>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4 }}>
            {celulas.map((d, idx) => {
              if (!d) return <div key={idx} />;
              const iso = `${ano}-${pad(mes + 1)}-${pad(d)}`;
              const aulas = contagemPorDia[iso] || [];
              const isHoje = iso === hojeISO;
              const isSelecionado = iso === diaSelecionado;
              const temDesmarque = aulas.some((a) => a.status === "desmarcada");
              const temReposicao = aulas.some((a) => a.status === "reposicao");
              return (
                <button
                  key={idx}
                  onClick={() => setDiaSelecionado(iso)}
                  style={{
                    aspectRatio: "1", borderRadius: 9, border: isSelecionado ? `2px solid ${C.accent}` : isHoje ? `1px solid ${C.sage}` : `1px solid ${C.borderSoft}`,
                    background: isSelecionado ? C.accentSoft : "#fff", cursor: "pointer", display: "flex", flexDirection: "column",
                    alignItems: "center", justifyContent: "center", padding: 2, position: "relative",
                  }}
                >
                  <span className="ss-mono" style={{ fontSize: 12, fontWeight: isHoje ? 700 : 500, color: C.ink }}>{d}</span>
                  {aulas.length > 0 && (
                    <span className="ss-mono" style={{ fontSize: 9, color: C.inkSoft }}>{aulas.length}</span>
                  )}
                  {(temDesmarque || temReposicao) && (
                    <span style={{ position: "absolute", top: 4, right: 4, width: 5, height: 5, borderRadius: "50%", background: temDesmarque ? C.danger : C.accent }} />
                  )}
                </button>
              );
            })}
          </div>
        </Card>

        <Card>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <h3 className="ss-display" style={{ fontSize: 14.5, fontWeight: 700, margin: 0 }}>{formatDateBR(diaSelecionado)}</h3>
            {aulasParaOcorrencia.length > 0 && (
              <button onClick={() => { setPreSelecionado(null); setModalAberto(true); }} style={{ background: "none", border: "none", color: C.accent, cursor: "pointer", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
                <Plus size={13} /> ocorrência
              </button>
            )}
          </div>
          <AulaTimelineDia aulas={aulasDoDiaSelecionado} onNovaOcorrencia={abrirNovaOcorrencia} onEditar={setItemEditando} />
        </Card>
      </div>

      {(modalAberto || itemEditando) && (
        <OcorrenciaModal
          data={itemEditando ? (itemEditando.origemData || diaSelecionado) : diaSelecionado}
          alunosOpcoes={aulasParaOcorrencia}
          initial={itemEditando ? {
            exceptionKey: itemEditando.exceptionKey,
            alunoId: itemEditando.alunoId,
            alunoNome: itemEditando.alunoNome,
            horario: itemEditando.horarioOriginal,
            tipo: itemEditando.status === "reposicao" ? "reposicao" : "desmarcada",
            obs: itemEditando.obs || "",
            novaData: itemEditando.novaData || "",
            novoHorario: itemEditando.status === "reposicao" ? itemEditando.novoHorario : "",
          } : null}
          preSelecionado={preSelecionado}
          onClose={() => { setModalAberto(false); setItemEditando(null); setPreSelecionado(null); }}
          onSave={salvarOcorrencia}
        />
      )}
    </div>
  );
}

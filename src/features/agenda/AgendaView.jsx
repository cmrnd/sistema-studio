import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { C } from "../../theme";
import { Card, Button, SectionTitle, SegmentedControl } from "../../components/ui";
import { DIAS_SEMANA_ABREV, MESES, TURNOS, AULA_STATUS } from "../../constants";
import { pad, toISO, formatDateBR, diasNoMes } from "../../utils/date";
import { getAulasDoDia } from "../../utils/agenda";
import { getStatusPrioritarioDoDia } from "../../utils/statusDia";
import { atualizarAula, criarReposicao, moverHorarioMesmoDia, desmarcarAulas, criarAulaExperimental } from "../../utils/aulas";
import { OcorrenciaModal } from "./OcorrenciaModal";
import { AulaTimelineDia } from "./AulaTimelineDia";
import { BuscarOcorrenciaModal } from "./BuscarOcorrenciaModal";
import { AgendarReposicaoModal } from "../alunos/AgendarReposicaoModal";

// tela "Agenda": calendário mensal + lista de aulas do dia selecionado — cada aula já é
// um registro real gerado a partir do plano (ver utils/aulas.js); a Agenda edita
// (status, profissional, observação, reposição) e só cria uma aula do zero no caso
// especial da aula experimental (aluno sem plano ainda). O botão "+ ocorrência" busca um
// aluno e resolve as três ações que dependem de achar a aula certa (ou o aluno certo)
// sem navegar dia a dia pelo calendário: desmarcar (uma ou várias aulas futuras),
// reposição (agendar a nova data de uma aula já desmarcada) e aula experimental (a
// primeira aula de alguém sem plano) — ver BuscarOcorrenciaModal.jsx.
export function AgendaView({ db, setDb }) {
  const hoje = new Date();
  const [ano, setAno] = useState(hoje.getFullYear());
  const [mes, setMes] = useState(hoje.getMonth());
  const [diaSelecionado, setDiaSelecionado] = useState(toISO(hoje));
  const [itemEditando, setItemEditando] = useState(null);
  const [buscaAberta, setBuscaAberta] = useState(false);
  const [aulaParaReposicao, setAulaParaReposicao] = useState(null);
  const [turno, setTurno] = useState("manha");

  const hojeISO = toISO(hoje);
  const totalDias = diasNoMes(ano, mes);
  const primeiroDow = new Date(ano, mes, 1).getDay();

  const contagemPorDia = useMemo(() => {
    const map = {};
    for (let d = 1; d <= totalDias; d++) {
      const iso = `${ano}-${pad(mes + 1)}-${pad(d)}`;
      map[iso] = getAulasDoDia(db, iso);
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
  const fisios = db.users.filter((u) => u.papel === "fisio");

  function salvarAula(patch) {
    setDb((prev) => atualizarAula(prev, itemEditando.id, patch));
    setItemEditando(null);
  }

  function agendarReposicao(payload) {
    setDb((prev) => criarReposicao(prev, { origemAulaId: itemEditando.id, ...payload }));
    setItemEditando(null);
  }

  // drag-and-drop: mover uma aula pra outro horário do mesmo dia (ver utils/aulas.js)
  function moverAula(aula, novoHorario) {
    setDb((prev) => moverHorarioMesmoDia(prev, aula.id, novoHorario));
  }

  // "Desmarcar" (ver BuscarOcorrenciaModal.jsx) — desmarca de uma vez uma ou várias
  // aulas selecionadas; cada uma continua independente, a reposição de cada uma é
  // agendada depois, individualmente.
  function desmarcarAulasDaBusca(aulaIds) {
    setDb((prev) => desmarcarAulas(prev, aulaIds));
    setBuscaAberta(false);
  }

  // "Reposição" (ver BuscarOcorrenciaModal.jsx) — aula já desmarcada encontrada pela
  // busca: abre direto o AgendarReposicaoModal (sem passar pelo OcorrenciaModal, já
  // que a única ação que faz sentido aqui é marcar a nova data). Também move o
  // calendário pro dia dessa aula, pra fazer sentido visualmente depois de fechar.
  function abrirReposicaoDaBusca(aula) {
    const [anoAula, mesAula] = aula.data.split("-").map(Number);
    setAno(anoAula);
    setMes(mesAula - 1);
    setDiaSelecionado(aula.data);
    setAulaParaReposicao(aula);
    setBuscaAberta(false);
  }

  function salvarReposicaoDaBusca(payload) {
    setDb((prev) => criarReposicao(prev, { origemAulaId: aulaParaReposicao.id, ...payload }));
    setAulaParaReposicao(null);
  }

  // "Aula Experimental" (ver BuscarOcorrenciaModal.jsx) — a única aula que pode ser
  // criada manualmente na Agenda, sem vir de um plano (ver
  // utils/aulas.js:criarAulaExperimental): pra quem chega no Studio pedindo informação
  // e ainda não tem plano nenhum.
  function agendarExperimentalDaBusca(alunoId, { data, horario, profissionalId, observacao }) {
    setDb((prev) => criarAulaExperimental(prev, { alunoId, data, horario, profissionalId, observacao }));
    setBuscaAberta(false);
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
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" icon={Search} onClick={() => setBuscaAberta(true)}>+ ocorrência</Button>
          <Button variant="secondary" onClick={() => { setMes(hoje.getMonth()); setAno(hoje.getFullYear()); setDiaSelecionado(hojeISO); }}>Hoje</Button>
        </div>
      </div>

      {/* calendário cresce até um teto confortável; a largura extra (ex: com a sidebar
          recolhida) vai toda para o painel de horários, que é quem se beneficia dela */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 620px) minmax(300px, 1fr)", gap: 16 }} className="ss-grid-agenda">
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
              // a cor da borda é o próprio indicador de status do dia (substitui as
              // bolinhas): status de maior prioridade entre as aulas do dia, ou o
              // cinza padrão quando não há nenhum (dia vazio ou só com aulas futuras).
              const statusDia = getStatusPrioritarioDoDia(aulas);
              const corBorda = statusDia?.color || C.border;
              return (
                <button
                  key={idx}
                  onClick={() => setDiaSelecionado(iso)}
                  title={statusDia?.label}
                  style={{
                    aspectRatio: "1", borderRadius: 9, border: `${isSelecionado ? 2 : 1.5}px solid ${corBorda}`,
                    background: isSelecionado ? C.accentSoft : "#fff", cursor: "pointer", display: "flex", flexDirection: "column",
                    alignItems: "center", justifyContent: "center", padding: 2,
                  }}
                >
                  <span className="ss-mono" style={{ fontSize: 12, fontWeight: isHoje ? 700 : 500, color: C.ink }}>{d}</span>
                  {aulas.length > 0 && (
                    <span className="ss-mono" style={{ fontSize: 9, color: C.inkSoft }}>{aulas.length}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* legenda discreta: mesmas cores dos status usados na tela Presenças,
              reaproveitadas aqui pra manter uma identidade visual única no sistema. */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 12px", marginTop: 12, paddingTop: 10, borderTop: `1px solid ${C.borderSoft}` }}>
            {AULA_STATUS.map((s) => (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ width: 7, height: 7, borderRadius: "50%", background: s.color, flexShrink: 0 }} />
                <span style={{ fontSize: 10.5, color: C.inkSoft }}>{s.label}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 10, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <h3 className="ss-display" style={{ fontSize: 14.5, fontWeight: 700, margin: 0, whiteSpace: "nowrap" }}>{formatDateBR(diaSelecionado)}</h3>
              <div style={{ width: 190, flexShrink: 0 }}>
                <SegmentedControl options={TURNOS} value={turno} onChange={setTurno} />
              </div>
            </div>
          </div>
          <AulaTimelineDia aulas={aulasDoDiaSelecionado} turno={turno} onEditar={setItemEditando} onMoverAula={moverAula} />
        </Card>
      </div>

      {itemEditando && (
        <OcorrenciaModal
          aula={itemEditando}
          fisios={fisios}
          db={db}
          onClose={() => setItemEditando(null)}
          onSalvar={salvarAula}
          onAgendarReposicao={agendarReposicao}
        />
      )}

      {buscaAberta && (
        <BuscarOcorrenciaModal
          db={db}
          fisios={fisios}
          onClose={() => setBuscaAberta(false)}
          onAbrirReposicao={abrirReposicaoDaBusca}
          onDesmarcarAulas={desmarcarAulasDaBusca}
          onAgendarExperimental={agendarExperimentalDaBusca}
        />
      )}

      {aulaParaReposicao && (
        <AgendarReposicaoModal
          aula={aulaParaReposicao} fisios={fisios} db={db}
          onClose={() => setAulaParaReposicao(null)}
          onSave={salvarReposicaoDaBusca}
        />
      )}
    </div>
  );
}

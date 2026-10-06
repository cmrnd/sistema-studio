import { useMemo, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Search } from "lucide-react";
import { C } from "../../theme";
import { Card, Button, SectionTitle } from "../../components/ui";
import { DIAS_SEMANA_ABREV, MESES, AULA_STATUS } from "../../constants";
import { pad, toISO, formatDateBR, diasNoMes } from "../../utils/date";
import { getAulasDoDia } from "../../utils/agenda";
import { getStatusPrioritarioDoDia } from "../../utils/statusDia";
import { atualizarAula, criarReposicao, moverHorarioMesmoDia, desmarcarAulas, criarAulaExperimental, reverterDesmarque } from "../../utils/aulas";
import { OcorrenciaModal } from "./OcorrenciaModal";
import { AulaTimelineDia } from "./AulaTimelineDia";

// tela "Calendário": calendário mensal + lista de aulas do dia selecionado — cada aula já é
// um registro real gerado a partir do plano (ver utils/aulas.js); a Agenda edita
// (status, profissional, observação, reposição) e só cria uma aula do zero no caso
// especial da aula experimental (aluno sem plano ainda). O botão "+ ocorrência" e o
// clique num card abrem o mesmo modal único (ver OcorrenciaModal.jsx) — ele resolve
// tudo (editar, desmarcar, reposição, aula experimental) sem empilhar uma segunda
// janela, com ou sem uma aula já pré-selecionada.
export function AgendaView({ db, setDb }) {
  const hoje = new Date();
  const [ano, setAno] = useState(hoje.getFullYear());
  const [mes, setMes] = useState(hoje.getMonth());
  const [diaSelecionado, setDiaSelecionado] = useState(toISO(hoje));
  const [itemEditando, setItemEditando] = useState(null);
  const [buscaAberta, setBuscaAberta] = useState(false);
  // data/horário vindos do duplo clique na grade do dia (ver AulaTimelineDia.jsx) —
  // pré-preenchem o modal de ocorrência; null quando aberto pelo botão "+ ocorrência"
  const [sugestaoOcorrencia, setSugestaoOcorrencia] = useState(null);
  // só tem efeito em tela estreita (calendário empilhado em cima da agenda — ver
  // .ss-agenda-calendario-recolhido em GlobalStyle.jsx); no desktop ele fica sempre visível
  const [calendarioRecolhido, setCalendarioRecolhido] = useState(false);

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

  function fecharOcorrencia() {
    setItemEditando(null);
    setBuscaAberta(false);
    setSugestaoOcorrencia(null);
  }

  // duplo clique num espaço vazio da grade: abre o mesmo modal do "+ ocorrência", já
  // com a data selecionada e o horário clicado
  function novaOcorrenciaNoHorario(horario) {
    setSugestaoOcorrencia({ data: diaSelecionado, horario });
    setBuscaAberta(true);
  }

  function salvarAula(patch) {
    setDb((prev) => atualizarAula(prev, itemEditando.id, patch));
    fecharOcorrencia();
  }

  // "Reposição" (ver OcorrenciaModal.jsx) — `origemAulaId` já vem resolvido pelo modal,
  // seja da aula do card clicado ou da aula escolhida na lista de busca por aluno.
  function agendarReposicao({ origemAulaId, ...payload }) {
    setDb((prev) => criarReposicao(prev, { origemAulaId, ...payload }));
    fecharOcorrencia();
  }

  // drag-and-drop: mover uma aula pra outro horário do mesmo dia (ver utils/aulas.js)
  function moverAula(aula, novoHorario) {
    setDb((prev) => moverHorarioMesmoDia(prev, aula.id, novoHorario));
  }

  // "Desmarcar" (ver OcorrenciaModal.jsx) — desmarca de uma vez uma ou várias aulas
  // (uma única, vinda de um card, ou a seleção múltipla da busca por aluno); cada uma
  // continua independente, a reposição de cada uma é agendada depois, individualmente.
  function handleDesmarcarAulas(aulaIds) {
    setDb((prev) => desmarcarAulas(prev, aulaIds));
    fecharOcorrencia();
  }

  // "Reverter" (ver OcorrenciaModal.jsx) — desfaz o desmarque de uma ou várias aulas,
  // devolvendo pro estado "pendente" (mesmo horário fixo de sempre). Só se aplica a quem
  // ainda não ganhou uma reposição vinculada (ver utils/aulas.js:reverterDesmarque).
  function handleReverterAulas(aulaIds) {
    setDb((prev) => reverterDesmarque(prev, aulaIds));
    fecharOcorrencia();
  }

  // "Aula Experimental" (ver OcorrenciaModal.jsx) — a única aula que pode ser criada
  // manualmente na Agenda, sem vir de um plano (ver utils/aulas.js:criarAulaExperimental):
  // pra quem chega no Studio pedindo informação e ainda não tem plano nenhum.
  function agendarExperimental(alunoId, { data, horario, profissionalId, observacao }) {
    setDb((prev) => criarAulaExperimental(prev, { alunoId, data, horario, profissionalId, observacao }));
    fecharOcorrencia();
  }

  const celulas = [];
  for (let i = 0; i < primeiroDow; i++) celulas.push(null);
  for (let d = 1; d <= totalDias; d++) celulas.push(d);

  return (
    // .ss-agenda-tela (GlobalStyle.jsx): no desktop a tela ocupa a altura da janela e só
    // a lista de horários rola; em tela estreita volta a ter altura livre, empilhada
    <div className="ss-fade ss-agenda-tela">
      <SectionTitle subtitle="Aulas fixas, reposições e desmarques do ano todo.">Calendário</SectionTitle>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button onClick={() => mudarMes(-1)} style={{ border: `1px solid ${C.border}`, background: "#fff", borderRadius: 8, padding: 6, cursor: "pointer" }}><ChevronLeft size={16} /></button>
          <span className="ss-display" style={{ fontSize: 15.5, fontWeight: 700, minWidth: 150, textAlign: "center" }}>{MESES[mes]} {ano}</span>
          <button onClick={() => mudarMes(1)} style={{ border: `1px solid ${C.border}`, background: "#fff", borderRadius: 8, padding: 6, cursor: "pointer" }}><ChevronRight size={16} /></button>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {/* recolher/mostrar o calendário: só aparece em tela estreita (.ss-agenda-toggle) */}
          <span className="ss-agenda-toggle" style={{ display: "none" }}>
            <Button variant="secondary" icon={calendarioRecolhido ? ChevronDown : ChevronUp} onClick={() => setCalendarioRecolhido((r) => !r)}>
              {calendarioRecolhido ? "Mostrar calendário" : "Ocultar calendário"}
            </Button>
          </span>
          <Button variant="secondary" icon={Search} onClick={() => setBuscaAberta(true)}>+ ocorrência</Button>
          <Button variant="secondary" onClick={() => { setMes(hoje.getMonth()); setAno(hoje.getFullYear()); setDiaSelecionado(hojeISO); }}>Hoje</Button>
        </div>
      </div>

      {/* calendário cresce até um teto confortável; a largura extra (ex: com a sidebar
          recolhida) vai toda para o painel de horários, que é quem se beneficia dela */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 620px) minmax(300px, 1fr)", gap: 16 }} className="ss-grid-agenda">
        <Card style={{ padding: 14 }} className={`ss-scroll ss-agenda-calendario${calendarioRecolhido ? " ss-agenda-calendario-recolhido" : ""}`}>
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

        {/* a data fica fora da área que rola (.ss-agenda-lista), então continua visível
            no topo enquanto a lista de horários rola */}
        <Card className="ss-agenda-dia">
          <h3 className="ss-display" style={{ fontSize: 14.5, fontWeight: 700, margin: "0 0 12px", whiteSpace: "nowrap" }}>{formatDateBR(diaSelecionado)}</h3>
          {/* `key`: remonta a lista a cada data, pra rolar de novo até o horário atual / primeira aula */}
          <AulaTimelineDia
            key={diaSelecionado} aulas={aulasDoDiaSelecionado} ehHoje={diaSelecionado === hojeISO}
            onEditar={setItemEditando} onMoverAula={moverAula} onNovaOcorrencia={novaOcorrenciaNoHorario}
          />
        </Card>
      </div>

      {(itemEditando || buscaAberta) && (
        <OcorrenciaModal
          aula={itemEditando}
          sugestao={sugestaoOcorrencia}
          fisios={fisios}
          db={db}
          onClose={fecharOcorrencia}
          onSalvar={salvarAula}
          onDesmarcarAulas={handleDesmarcarAulas}
          onReverterAulas={handleReverterAulas}
          onAgendarReposicao={agendarReposicao}
          onAgendarExperimental={agendarExperimental}
        />
      )}
    </div>
  );
}

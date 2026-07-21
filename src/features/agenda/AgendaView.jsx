import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { C } from "../../theme";
import { Card, Button, SectionTitle, SegmentedControl } from "../../components/ui";
import { DIAS_SEMANA_ABREV, MESES, TURNOS, PRESENCA_STATUS } from "../../constants";
import { pad, toISO, formatDateBR, diasNoMes } from "../../utils/date";
import { getAulasDoDia } from "../../utils/agenda";
import { getStatusPrioritarioDoDia } from "../../utils/statusDia";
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
  const aulasParaOcorrencia = aulasDoDiaSelecionado.filter((a) => a.status === "fixa");
  const fisios = db.users.filter((u) => u.papel === "fisio");

  function salvarOcorrencia(payload) {
    // a chave da exceção sempre começa com a data da aula fixa original,
    // então usamos ela pro histórico em vez de `diaSelecionado` — isso mantém
    // o registro correto mesmo ao editar uma reposição a partir da data de destino.
    const dataOriginal = payload.key.split("_")[0];
    setDb((prev) => {
      // uma vez que uma aula vira reposição, essa marca fica pra sempre nessa
      // exceção — mesmo que depois ela seja desmarcada (aula perdida) — pra
      // impedir reagendar de novo a partir dela (regra: 1 reposição por aula).
      const origemReposicao = prev.exceptions[payload.key]?.origemReposicao || payload.tipo === "reposicao";
      const exceptions = {
        ...prev.exceptions,
        [payload.key]: {
          tipo: payload.tipo, obs: payload.obs, obsReposicao: payload.obsReposicao, novaData: payload.novaData, novoHorario: payload.novoHorario,
          fisioterapeutaId: payload.fisioterapeutaId, origemReposicao, motivoDesmarque: payload.motivoDesmarque,
        },
      };
      // sincronização automática Agenda -> Presenças: Desmarcou/Studio Desmarcou
      // nascem aqui (a aula original sempre passa por um desses dois ao ser
      // desmarcada ou reagendada) e já ficam prontos na tela Presenças, sem
      // precisar de nenhuma ação adicional da fisio. Os demais status (Presença,
      // Falta, Desmarcou Última Hora) continuam sendo definidos só em Presenças.
      const presencas = { ...prev.presencas, [payload.key]: payload.motivoDesmarque };
      const alunos = prev.alunos.map((a) => {
        if (a.id !== payload.alunoId) return a;
        // trava de unicidade: cada aula original é UMA entidade (identificada pela
        // mesma exceptionKey), então só pode ter uma linha no histórico. Editar essa
        // aula de novo — trocar desmarcada⇄reposição, ou só ajustar obs/fisio —
        // atualiza essa mesma linha em vez de empilhar um novo registro pra ela.
        const existente = (a.historicoReposicoes || []).find((h) => h.exceptionKey === payload.key);
        const entrada = {
          id: existente?.id ?? uid("hr"), exceptionKey: payload.key,
          data: dataOriginal, horario: payload.horario, tipo: payload.tipo, obs: payload.obs,
          novaData: payload.novaData, novoHorario: payload.novoHorario, fisioterapeutaId: payload.fisioterapeutaId,
        };
        const historico = existente
          ? a.historicoReposicoes.map((h) => (h.exceptionKey === payload.key ? entrada : h))
          : [...(a.historicoReposicoes || []), entrada];
        return { ...a, historicoReposicoes: historico };
      });
      return { ...prev, exceptions, presencas, alunos };
    });
    setModalAberto(false);
    setItemEditando(null);
    setPreSelecionado(null);
  }

  // clique num bloco "fixa" da timeline: abre o modal já com esse aluno/horário
  // selecionados, sem cair no modo de edição (o dropdown continua trocável).
  function abrirNovaOcorrencia(aula) {
    setPreSelecionado({
      alunoId: aula.alunoId, horario: aula.horario, responsavelFisioPadrao: aula.responsavelFisioPadrao,
      key: aula.key, presencaStatus: aula.presencaStatus,
    });
    setModalAberto(true);
  }

  // exceção administrativa: remove o status de Presença já registrado pra essa
  // aula, liberando de novo a opção de desmarcar/reagendar (ver regra de negócio
  // em OcorrenciaModal — presença registrada trava reposição até essa remoção).
  function limparPresenca(aulaKey) {
    setDb((prev) => {
      const presencas = { ...prev.presencas };
      delete presencas[aulaKey];
      return { ...prev, presencas };
    });
    setModalAberto(false);
    setItemEditando(null);
    setPreSelecionado(null);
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
            {[...PRESENCA_STATUS, { id: "pendente", label: "Pendente", color: C.border }].map((s) => (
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
            {aulasParaOcorrencia.length > 0 && (
              <button onClick={() => { setPreSelecionado(null); setModalAberto(true); }} style={{ background: "none", border: "none", color: C.accent, cursor: "pointer", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
                <Plus size={13} /> ocorrência
              </button>
            )}
          </div>
          <AulaTimelineDia aulas={aulasDoDiaSelecionado} turno={turno} onNovaOcorrencia={abrirNovaOcorrencia} onEditar={setItemEditando} />
        </Card>
      </div>

      {(modalAberto || itemEditando) && (
        <OcorrenciaModal
          data={itemEditando ? (itemEditando.origemData || diaSelecionado) : diaSelecionado}
          alunosOpcoes={aulasParaOcorrencia}
          initial={itemEditando ? {
            key: itemEditando.key,
            exceptionKey: itemEditando.exceptionKey,
            alunoId: itemEditando.alunoId,
            alunoNome: itemEditando.alunoNome,
            horario: itemEditando.horarioOriginal,
            // a aula original desmarcada carrega novaData quando já gerou uma
            // reposição — é esse sinal (e não mais um status "remanejada" à parte)
            // que diz que a exceção por trás dela é do tipo "reposicao".
            tipo: (itemEditando.status === "reposicao" || itemEditando.novaData) ? "reposicao" : "desmarcada",
            obs: itemEditando.obs || "",
            obsReposicao: itemEditando.obsReposicao || "",
            novaData: itemEditando.novaData || "",
            novoHorario: (itemEditando.status === "reposicao" || itemEditando.novaData) ? itemEditando.novoHorario : "",
            fisioterapeutaId: itemEditando.fisioterapeutaId || "",
            // trava a opção "Reposição" no modal: essa ocorrência já é (ou já foi)
            // uma reposição, então não pode gerar outra — só resta desmarcar.
            origemReposicao: !!itemEditando.origemReposicao,
            // status oficial registrado na tela Presenças (fonte única da verdade) —
            // "presenca" trava reposição/desmarque, exceto pela exceção administrativa.
            presencaStatus: itemEditando.presencaStatus || null,
            // quem desmarcou (aluno/studio) — sincronizado automaticamente pra
            // db.presencas ao salvar (ver AgendaView.salvarOcorrencia).
            motivoDesmarque: itemEditando.motivoDesmarque || "desmarcou",
          } : null}
          preSelecionado={preSelecionado}
          fisios={fisios}
          db={db}
          onClose={() => { setModalAberto(false); setItemEditando(null); setPreSelecionado(null); }}
          onSave={salvarOcorrencia}
          onLimparPresenca={limparPresenca}
        />
      )}
    </div>
  );
}

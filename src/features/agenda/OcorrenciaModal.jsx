import { useState } from "react";
import { Check, CalendarSearch, Sparkles, Undo2 } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Modal, Field, Button, PresencaStatusBadge, SearchSelect, SegmentedControl, EmptyState } from "../../components/ui";
import { AULA_STATUS, HORARIOS_TURNO, MESES } from "../../constants";
import { formatDateBR, diaSemanaLabel, parseISO, toISO } from "../../utils/date";
import { getAulasFuturasDoAluno, getAulasDoAluno } from "../../utils/agenda";
import { podeGerarReposicao, alunoTeveAlgumaAula } from "../../utils/aulas";
import { CAPACIDADE_MAXIMA_HORARIO, horarioLotadoData } from "../../utils/ocupacao";

const POR_PAGINA = 12;

// agrupa uma lista de aulas (já ordenada por data) em blocos por mês/ano — mesmo padrão
// de agrupamento usado no Histórico de Aulas da Ficha do Aluno (ver
// features/alunos/HistoricoAulasCard.jsx), aqui reaproveitado pra separar visualmente as
// aulas do modo "Desmarcar" e permitir selecionar um mês inteiro de uma vez (útil quando
// o aluno pede pausa do plano por um mês).
function agruparAulasPorMes(aulas) {
  const grupos = [];
  for (const a of aulas) {
    const d = parseISO(a.data);
    const chave = `${d.getFullYear()}-${d.getMonth()}`;
    const ultimo = grupos[grupos.length - 1];
    if (ultimo?.chave === chave) ultimo.aulas.push(a);
    else grupos.push({ chave, mes: d.getMonth(), ano: d.getFullYear(), aulas: [a] });
  }
  return grupos;
}

// a Agenda cuida só do AGENDAMENTO da aula (agendar/remarcar/desmarcar/repor) — Presença,
// Falta e Desmarcou Última Hora são status de EXECUÇÃO da aula e só existem na tela
// Presenças (ver PresencasView.jsx). Desmarcar (seja o aluno ou o próprio Studio que
// cancelou) já É gerar uma reposição pendente — por isso "Desmarcou" e "Studio
// Desmarcou" foram unificados num único status "Desmarcada" (ver constants.js). Esses
// dois (Pendente/Desmarcada) são os únicos alternáveis manualmente pelos pills abaixo;
// "Reposição" é um status à parte, só atribuído automaticamente quando a aula NOVA é
// criada por criarReposicao (ver renderização de "Status do agendamento" mais abaixo).
const STATUS_AGENDA = AULA_STATUS.filter((s) => ["pendente", "desmarcada"].includes(s.id));

// status que só a tela Presenças grava — nunca editável nos pills da Agenda.
const STATUS_PRESENCAS_OWNED = ["presenca", "falta", "desmarcou_ultima_hora"];

// hub único de ocorrências da Agenda: reúne num só modal tudo que antes exigia duas
// janelas empilhadas (editar/desmarcar/repor a partir de um card, ou buscar um aluno e
// tratar as mesmas ações a partir do botão "+ ocorrência"). O conteúdo troca conforme a
// ação escolhida no SegmentedControl, sem nunca abrir um segundo <Modal> por cima —
// nenhuma regra de negócio muda (ver utils/aulas.js), só a organização da experiência.
//
// `aula` conhecida (clique num card): ações possíveis são "editar" (status/profissional/
// observação — sempre), "desmarcar" (só se ainda "pendente") e "reposição" (só se
// elegível — formulário de nova data direto, sem lista intermediária, já que a aula alvo
// já é conhecida).
// `aula` nula (botão "+ ocorrência"): primeiro busca o aluno; depois as ações são
// "desmarcar" (multi-seleção das aulas futuras "pendente", separadas por mês — dá pra
// selecionar um mês inteiro de uma vez), "reposição" (lista das aulas elegíveis do aluno
// — escolher uma revela o mesmo formulário de nova data, inline), "reverter" (desfaz o
// desmarque em massa, devolvendo pro horário fixo "pendente" — mesma lista/agrupamento
// de "reposição", pra quando o motivo do desmarque não aconteceu de verdade) e "aula
// experimental" (só se o aluno ainda não teve nenhuma aula).
//
// `sugestao` ({ data, horario }, opcional): vem do duplo clique num espaço vazio da grade
// do Calendário — já preenche data/horário de "Reposição" e "Aula Experimental" e abre
// em "Reposição", que é o que faz sentido ao escolher um horário na agenda.
export function OcorrenciaModal({ aula, sugestao, db, fisios, onClose, onSalvar, onDesmarcarAulas, onReverterAulas, onAgendarReposicao, onAgendarExperimental }) {
  const hojeISO = toISO(new Date());

  // --- entrada por busca de aluno (só quando não há `aula` pré-selecionada) ---
  const [alunoId, setAlunoId] = useState("");
  const [visiveis, setVisiveis] = useState(POR_PAGINA);
  const [selecionadas, setSelecionadas] = useState(new Set());
  const [aulaAlvoReposicao, setAulaAlvoReposicao] = useState(null);

  // --- painel "editar" (só quando `aula` é conhecida) ---
  const [status, setStatus] = useState(aula?.status);
  const [profissionalId, setProfissionalId] = useState(aula?.profissionalId || "");
  const [observacao, setObservacao] = useState(aula?.observacao || "");

  // --- painel "desmarcar" (observação da confirmação, quando `aula` é conhecida) ---
  const [obsDesmarcar, setObsDesmarcar] = useState("");

  // --- painel "reposição" (data/horário/profissional/observação, nos dois fluxos) ---
  const [novaData, setNovaData] = useState(sugestao?.data || "");
  const [novoHorario, setNovoHorario] = useState(sugestao?.horario || "");
  const [profissionalReposicao, setProfissionalReposicao] = useState(aula?.profissionalId || "");
  const [observacaoReposicao, setObservacaoReposicao] = useState("");

  const alunosAtivos = db.alunos.filter((a) => a.status === "ativo");
  const alunoSelecionado = aula ? db.alunos.find((a) => a.id === aula.alunoId) : alunosAtivos.find((a) => a.id === alunoId);

  const ehReposicao = aula ? !!aula.origemAulaId : false;
  const elegivelReposicao = aula ? podeGerarReposicao(aula) : false;
  // status já registrado pela tela Presenças (Presença/Falta/Desmarcou Última Hora) —
  // não é editável por aqui, só exibido como consulta (ver STATUS_PRESENCAS_OWNED acima).
  const statusControladoPorPresencas = aula ? STATUS_PRESENCAS_OWNED.includes(aula.status) : false;
  // "Reposição" também não é editável por pills (só nasce via criarReposicao), mas não é
  // controlada pela tela Presenças — merece sua própria mensagem no lugar da genérica.
  const ehStatusReposicao = aula ? aula.status === "reposicao" : false;

  // aulas futuras do aluno, só relevantes no fluxo de busca (sem `aula` pré-selecionada) —
  // só faz sentido desmarcar uma aula que ainda vai acontecer.
  const aulasFuturas = !aula && alunoId ? getAulasFuturasDoAluno(db, alunoId, hojeISO) : [];
  const aulasParaDesmarcar = aulasFuturas.filter((a) => a.status === "pendente");
  // mesma lista de aulasParaDesmarcar, só separada por mês pra exibição (ver
  // agruparAulasPorMes acima) — nenhuma aula a mais nem a menos, é a mesma elegibilidade.
  const gruposParaDesmarcar = agruparAulasPorMes(aulasParaDesmarcar);
  // elegibilidade pra reposição não olha a data da aula original (ela já foi desmarcada,
  // pode ter sido num dia que já passou) — por isso usa TODAS as aulas do aluno, não só
  // as futuras (ver utils/agenda.js:getAulasDoAluno).
  const aulasParaReposicao = (!aula && alunoId ? getAulasDoAluno(db, alunoId) : []).filter(podeGerarReposicao);
  // mesma lista de aulasParaReposicao (mesma elegibilidade — ver podeGerarReposicao), só
  // separada por mês pra exibição no modo "Reverter": qualquer aula que pode ganhar uma
  // reposição nova também pode simplesmente voltar a ser "pendente" no horário fixo dela.
  const gruposParaReverter = agruparAulasPorMes(aulasParaReposicao);
  const jaTeveAula = !aula && alunoId ? alunoTeveAlgumaAula(db, alunoId) : true;

  // opções do menu, calculadas conforme o contexto (aula de um card vs. busca por aluno)
  const opcoes = aula
    ? [
        { id: "editar", label: "Editar" },
        ...(aula.status === "pendente" ? [{ id: "desmarcar", label: "Desmarcar" }] : []),
        ...(elegivelReposicao ? [{ id: "reposicao", label: "Reposição" }] : []),
      ]
    : [
        { id: "desmarcar", label: "Desmarcar" },
        { id: "reposicao", label: "Reposição" },
        { id: "reverter", label: "Reverter" },
        { id: "experimental", label: "Aula Experimental" },
      ];

  const acaoInicialBusca = sugestao ? "reposicao" : "desmarcar";
  const [acao, setAcao] = useState(aula ? "editar" : acaoInicialBusca);

  function trocarAluno(id) {
    setAlunoId(id);
    setAcao(acaoInicialBusca);
    setSelecionadas(new Set());
    setVisiveis(POR_PAGINA);
    setAulaAlvoReposicao(null);
  }

  function trocarAcao(novaAcao) {
    setAcao(novaAcao);
    setSelecionadas(new Set());
    setVisiveis(POR_PAGINA);
    setAulaAlvoReposicao(null);
    setNovaData(sugestao?.data || "");
    setNovoHorario(sugestao?.horario || "");
    setObservacaoReposicao("");
  }

  function alternarSelecao(aulaId) {
    setSelecionadas((prev) => {
      const novo = new Set(prev);
      if (novo.has(aulaId)) novo.delete(aulaId); else novo.add(aulaId);
      return novo;
    });
  }

  // seleciona (ou remove, se já estiverem todas selecionadas) de uma vez todas as aulas
  // de um mês inteiro do modo "Desmarcar" — mesmo Set `selecionadas` de sempre, só um
  // atalho pra não marcar aula por aula quando o aluno pausa o plano por um mês.
  function alternarSelecaoMes(idsDoMes) {
    setSelecionadas((prev) => {
      const todasSelecionadas = idsDoMes.every((id) => prev.has(id));
      const novo = new Set(prev);
      idsDoMes.forEach((id) => (todasSelecionadas ? novo.delete(id) : novo.add(id)));
      return novo;
    });
  }

  function salvarEdicao() {
    onSalvar({ profissionalId: profissionalId || null, observacao, status });
  }

  function confirmarDesmarque() {
    if (aula) onDesmarcarAulas([aula.id]);
    else onDesmarcarAulas([...selecionadas]);
  }

  function confirmarReversao() {
    onReverterAulas([...selecionadas]);
  }

  const aulaAlvoAtual = aula || aulaAlvoReposicao;
  const lotado = novaData && novoHorario && horarioLotadoData(db, novaData, novoHorario);
  const podeSalvarReposicao = aulaAlvoAtual && novaData && novoHorario && !lotado;

  function salvarReposicao() {
    if (!podeSalvarReposicao) return;
    onAgendarReposicao({
      origemAulaId: aulaAlvoAtual.id,
      novaData,
      novoHorario,
      profissionalId: profissionalReposicao || undefined,
      observacao: observacaoReposicao,
    });
  }

  // --- painel "aula experimental" (só no fluxo de busca) ---
  const [dataExperimental, setDataExperimental] = useState(sugestao?.data || "");
  const [horarioExperimental, setHorarioExperimental] = useState(sugestao?.horario || "");
  const [profissionalExperimental, setProfissionalExperimental] = useState("");
  const [observacaoExperimental, setObservacaoExperimental] = useState("");
  const lotadoExperimental = dataExperimental && horarioExperimental && horarioLotadoData(db, dataExperimental, horarioExperimental);
  const podeSalvarExperimental = dataExperimental && horarioExperimental && !lotadoExperimental;

  function salvarExperimental() {
    if (!podeSalvarExperimental) return;
    onAgendarExperimental(alunoId, {
      data: dataExperimental,
      horario: horarioExperimental,
      profissionalId: profissionalExperimental || undefined,
      observacao: observacaoExperimental,
    });
  }

  const titulo = aula
    ? `${aula.alunoNome} · ${formatDateBR(aula.data)} ${aula.horario}`
    : alunoSelecionado
    ? alunoSelecionado.nome
    : sugestao
    ? `Nova ocorrência · ${formatDateBR(sugestao.data)} ${sugestao.horario}`
    : "Buscar ocorrência";

  // horário vindo da grade (ex: 13:00) que não está entre os horários fixos dos turnos:
  // entra como opção própria nos seletores, senão o <select> mostraria um valor e
  // salvaria outro
  const horarioSugeridoForaDosTurnos = sugestao && ![...HORARIOS_TURNO.manha, ...HORARIOS_TURNO.tarde].includes(sugestao.horario)
    ? sugestao.horario
    : null;

  return (
    <Modal title={titulo} onClose={onClose} width={aula ? 480 : 760} minHeight={!aula && !alunoId ? 420 : undefined}>
      {!aula && !alunoId && (
        <Field label="Aluno">
          <SearchSelect
            value={alunoId}
            selectedLabel={alunoSelecionado?.nome}
            onChange={trocarAluno}
            options={alunosAtivos.map((a) => ({ value: a.id, label: a.nome }))}
            placeholder="Buscar aluno pelo nome..."
            emptyText="Nenhum aluno encontrado."
          />
        </Field>
      )}

      {(aula || alunoId) && (
        <>
          <div style={{ marginBottom: 14, width: aula ? "100%" : 460 }}>
            <SegmentedControl options={opcoes} value={acao} onChange={trocarAcao} />
          </div>

          {acao === "editar" && (
            <>
              {ehReposicao && (
                <div style={{ padding: "10px 12px", background: C.bg, borderRadius: 10, marginBottom: 14, fontSize: 12.5, color: C.inkSoft }}>
                  Reposição referente à aula de {formatDateBR(aula.origemData)}.
                </div>
              )}

              <Field label="Status do agendamento">
                {statusControladoPorPresencas ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <PresencaStatusBadge status={aula.status} options={AULA_STATUS} />
                    <span style={{ fontSize: 11.5, color: C.inkSoft }}>Registrado na tela Frequência — não editável por aqui.</span>
                  </div>
                ) : ehStatusReposicao ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <PresencaStatusBadge status={aula.status} options={AULA_STATUS} />
                    <span style={{ fontSize: 11.5, color: C.inkSoft }}>Aula de reposição — vira Presença/Falta na tela Frequência quando acontecer.</span>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {STATUS_AGENDA.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setStatus(s.id)}
                        style={{
                          padding: "7px 11px", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer",
                          border: `1px solid ${status === s.id ? s.color : C.border}`,
                          background: status === s.id ? s.bg : "#fff",
                          color: status === s.id ? s.color : C.ink,
                        }}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}
              </Field>

              <Field label="Profissional responsável">
                <select className="ss-input" style={inputStyle} value={profissionalId} onChange={(e) => setProfissionalId(e.target.value)}>
                  <option value="">Nenhum</option>
                  {fisios.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
                </select>
              </Field>

              <Field label="Observações">
                <textarea
                  className="ss-input" style={{ ...inputStyle, minHeight: 64, resize: "vertical" }}
                  value={observacao} onChange={(e) => setObservacao(e.target.value)}
                  placeholder="Motivo, combinado com o aluno, etc."
                />
              </Field>

              {!ehReposicao && aula.reposicaoId && (
                <p style={{ fontSize: 12, color: C.accentDark, fontWeight: 600, marginBottom: 14 }}>
                  Reposição já agendada.
                </p>
              )}

              <div style={{ display: "flex", gap: 8 }}>
                <Button variant="secondary" onClick={onClose} full>Cancelar</Button>
                <Button onClick={salvarEdicao} icon={Check} full>Salvar</Button>
              </div>
            </>
          )}

          {acao === "desmarcar" && aula && (
            <>
              <div style={{ padding: "14px 16px", background: C.bg, borderRadius: 10, marginBottom: 14 }}>
                <p style={{ fontSize: 12.5, color: C.ink, margin: "0 0 12px" }}>
                  Desmarcar a aula de {aula.alunoNome} em {formatDateBR(aula.data)} às {aula.horario}. A reposição pode ser agendada depois, quando quiser.
                </p>
                <Field label="Observações">
                  <textarea
                    className="ss-input" style={{ ...inputStyle, minHeight: 64, resize: "vertical" }}
                    value={obsDesmarcar} onChange={(e) => setObsDesmarcar(e.target.value)}
                    placeholder="Motivo, combinado com o aluno, etc."
                  />
                </Field>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Button variant="secondary" onClick={onClose} full>Cancelar</Button>
                <Button onClick={confirmarDesmarque} icon={Check} full>Desmarcar</Button>
              </div>
            </>
          )}

          {acao === "desmarcar" && !aula && (
            aulasParaDesmarcar.length === 0 ? (
              <EmptyState icon={CalendarSearch} text="Este aluno não tem aulas futuras agendadas pra desmarcar." />
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <span style={{ fontSize: 12, color: C.inkSoft }}>{selecionadas.size} de {aulasParaDesmarcar.length} selecionada(s)</span>
                  <div style={{ display: "flex", gap: 14 }}>
                    <button type="button" onClick={() => setSelecionadas(new Set(aulasParaDesmarcar.map((a) => a.id)))} style={{ background: "none", border: "none", color: C.accent, fontSize: 12, fontWeight: 600, cursor: "pointer", padding: 0 }}>
                      Selecionar todas
                    </button>
                    <button type="button" onClick={() => setSelecionadas(new Set())} style={{ background: "none", border: "none", color: C.inkSoft, fontSize: 12, fontWeight: 600, cursor: "pointer", padding: 0 }}>
                      Limpar
                    </button>
                  </div>
                </div>

                {/* separado por mês (ex.: pausa do plano por um mês inteiro) — cada
                    grupo tem seu próprio atalho de seleção, mas é o mesmo Set
                    `selecionadas` e o mesmo botão "Desmarcar" de sempre no final. */}
                <div className="ss-scroll" style={{ display: "flex", flexDirection: "column", gap: 16, maxHeight: 420, overflowY: "auto", padding: "2px 2px 0" }}>
                  {gruposParaDesmarcar.map((grupo) => {
                    const idsDoMes = grupo.aulas.map((a) => a.id);
                    const mesInteiroSelecionado = idsDoMes.every((id) => selecionadas.has(id));
                    return (
                      <div key={grupo.chave}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                          <span className="ss-mono" style={{ fontSize: 11.5, fontWeight: 700, color: C.accentDark, textTransform: "uppercase", letterSpacing: 0.4 }}>
                            {MESES[grupo.mes]} de {grupo.ano}
                          </span>
                          <button type="button" onClick={() => alternarSelecaoMes(idsDoMes)} style={{ background: "none", border: "none", color: C.accent, fontSize: 11.5, fontWeight: 600, cursor: "pointer", padding: 0 }}>
                            {mesInteiroSelecionado ? "Remover seleção do mês" : "Selecionar mês inteiro"}
                          </button>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                          {grupo.aulas.map((a) => (
                            <label
                              key={a.id}
                              style={{
                                display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 9, cursor: "pointer",
                                border: `1px solid ${selecionadas.has(a.id) ? C.accent : C.borderSoft}`,
                                background: selecionadas.has(a.id) ? C.accentSoft : C.bg,
                              }}
                            >
                              <input type="checkbox" checked={selecionadas.has(a.id)} onChange={() => alternarSelecao(a.id)} />
                              <span className="ss-mono" style={{ fontSize: 12.5, fontWeight: 600 }}>
                                {formatDateBR(a.data)} · {a.horario}
                                <span style={{ fontWeight: 500, color: C.inkSoft }}> · {diaSemanaLabel(parseISO(a.data).getDay())}</span>
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={{ marginTop: 16 }}>
                  <Button icon={Check} full disabled={selecionadas.size === 0} onClick={confirmarDesmarque}>
                    Desmarcar {selecionadas.size > 0 ? selecionadas.size : ""} aula{selecionadas.size === 1 ? "" : "s"} selecionada{selecionadas.size === 1 ? "" : "s"}
                  </Button>
                </div>
              </>
            )
          )}

          {acao === "reposicao" && !aula && !aulaAlvoReposicao && (
            aulasParaReposicao.length === 0 ? (
              <EmptyState icon={CalendarSearch} text="Não há aulas disponíveis para reposição." />
            ) : (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {aulasParaReposicao.slice(0, visiveis).map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setAulaAlvoReposicao(a)}
                      className="ss-row"
                      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, textAlign: "left", padding: "10px 12px", borderRadius: 9, border: `1px solid ${C.borderSoft}`, background: C.bg, cursor: "pointer", width: "100%" }}
                    >
                      <span className="ss-mono" style={{ fontSize: 12.5, fontWeight: 600 }}>
                        {formatDateBR(a.data)} · {a.horario}
                        <span style={{ fontWeight: 500, color: C.inkSoft }}> · {diaSemanaLabel(parseISO(a.data).getDay())}</span>
                      </span>
                      <PresencaStatusBadge status={a.status} options={AULA_STATUS} />
                    </button>
                  ))}
                </div>

                {aulasParaReposicao.length - visiveis > 0 && (
                  <button
                    type="button"
                    onClick={() => setVisiveis((v) => v + POR_PAGINA)}
                    style={{ display: "block", margin: "14px auto 0", background: "none", border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 18px", color: C.inkSoft, fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}
                  >
                    Mostrar mais {Math.min(POR_PAGINA, aulasParaReposicao.length - visiveis)}
                  </button>
                )}
              </>
            )
          )}

          {acao === "reposicao" && aulaAlvoAtual && (
            <>
              {!aula && (
                <div style={{ padding: "10px 12px", background: C.bg, borderRadius: 10, marginBottom: 14, fontSize: 12.5, color: C.inkSoft, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>Agendando reposição da aula de {formatDateBR(aulaAlvoReposicao.data)} · {aulaAlvoReposicao.horario}.</span>
                  <button type="button" onClick={() => setAulaAlvoReposicao(null)} style={{ background: "none", border: "none", color: C.accent, fontSize: 12, fontWeight: 600, cursor: "pointer", padding: 0 }}>
                    Trocar
                  </button>
                </div>
              )}
              <div className="ss-grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
                <Field label="Nova data">
                  <input type="date" className="ss-input" style={inputStyle} value={novaData} onChange={(e) => setNovaData(e.target.value)} />
                </Field>
                <Field label="Novo horário">
                  <select
                    className="ss-input"
                    style={{ ...inputStyle, borderColor: lotado ? C.danger : undefined }}
                    value={novoHorario}
                    onChange={(e) => setNovoHorario(e.target.value)}
                  >
                    <option value="">Selecionar...</option>
                    {horarioSugeridoForaDosTurnos && (
                      <optgroup label="Escolhido na agenda">
                        <option value={horarioSugeridoForaDosTurnos} disabled={horarioSugeridoForaDosTurnos !== novoHorario && novaData && horarioLotadoData(db, novaData, horarioSugeridoForaDosTurnos)}>
                          {horarioSugeridoForaDosTurnos}
                        </option>
                      </optgroup>
                    )}
                    <optgroup label="Manhã">
                      {HORARIOS_TURNO.manha.map((h) => {
                        const cheio = h !== novoHorario && novaData && horarioLotadoData(db, novaData, h);
                        return <option key={h} value={h} disabled={cheio}>{h}{cheio ? " (lotado)" : ""}</option>;
                      })}
                    </optgroup>
                    <optgroup label="Tarde / Noite">
                      {HORARIOS_TURNO.tarde.map((h) => {
                        const cheio = h !== novoHorario && novaData && horarioLotadoData(db, novaData, h);
                        return <option key={h} value={h} disabled={cheio}>{h}{cheio ? " (lotado)" : ""}</option>;
                      })}
                    </optgroup>
                  </select>
                  {lotado && (
                    <p style={{ fontSize: 11, color: C.danger, marginTop: 4 }}>
                      Esse horário já está lotado ({CAPACIDADE_MAXIMA_HORARIO}/{CAPACIDADE_MAXIMA_HORARIO}) nessa data — escolha outro dia ou horário.
                    </p>
                  )}
                </Field>
              </div>
              <Field label="Profissional responsável">
                <select className="ss-input" style={inputStyle} value={profissionalReposicao} onChange={(e) => setProfissionalReposicao(e.target.value)}>
                  <option value="">Nenhum</option>
                  {fisios.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
                </select>
              </Field>
              <Field label="Observações">
                <textarea
                  className="ss-input" style={{ ...inputStyle, minHeight: 64, resize: "vertical" }}
                  value={observacaoReposicao} onChange={(e) => setObservacaoReposicao(e.target.value)}
                  placeholder="Observações sobre a reposição, se necessário."
                />
              </Field>
              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                <Button variant="secondary" onClick={onClose} full>Cancelar</Button>
                <Button onClick={salvarReposicao} icon={Check} full disabled={!podeSalvarReposicao}>Salvar</Button>
              </div>
            </>
          )}

          {acao === "reverter" && !aula && (
            aulasParaReposicao.length === 0 ? (
              <EmptyState icon={Undo2} text="Este aluno não tem aulas desmarcadas pra reverter." />
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <span style={{ fontSize: 12, color: C.inkSoft }}>{selecionadas.size} de {aulasParaReposicao.length} selecionada(s)</span>
                  <div style={{ display: "flex", gap: 14 }}>
                    <button type="button" onClick={() => setSelecionadas(new Set(aulasParaReposicao.map((a) => a.id)))} style={{ background: "none", border: "none", color: C.accent, fontSize: 12, fontWeight: 600, cursor: "pointer", padding: 0 }}>
                      Selecionar todas
                    </button>
                    <button type="button" onClick={() => setSelecionadas(new Set())} style={{ background: "none", border: "none", color: C.inkSoft, fontSize: 12, fontWeight: 600, cursor: "pointer", padding: 0 }}>
                      Limpar
                    </button>
                  </div>
                </div>

                <p style={{ fontSize: 12, color: C.inkSoft, margin: "0 0 12px" }}>
                  Volta a aula pro horário fixo de sempre ("Pendente"), desfazendo o desmarque — só funciona pra quem ainda não ganhou uma reposição agendada.
                </p>

                {/* mesmo agrupamento por mês do modo "Desmarcar" (ver acima) — útil pra
                    reverter de uma vez um mês inteiro que foi desmarcado por engano ou
                    por um motivo que não aconteceu (ex.: viagem cancelada). */}
                <div className="ss-scroll" style={{ display: "flex", flexDirection: "column", gap: 16, maxHeight: 380, overflowY: "auto", padding: "2px 2px 0" }}>
                  {gruposParaReverter.map((grupo) => {
                    const idsDoMes = grupo.aulas.map((a) => a.id);
                    const mesInteiroSelecionado = idsDoMes.every((id) => selecionadas.has(id));
                    return (
                      <div key={grupo.chave}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                          <span className="ss-mono" style={{ fontSize: 11.5, fontWeight: 700, color: C.accentDark, textTransform: "uppercase", letterSpacing: 0.4 }}>
                            {MESES[grupo.mes]} de {grupo.ano}
                          </span>
                          <button type="button" onClick={() => alternarSelecaoMes(idsDoMes)} style={{ background: "none", border: "none", color: C.accent, fontSize: 11.5, fontWeight: 600, cursor: "pointer", padding: 0 }}>
                            {mesInteiroSelecionado ? "Remover seleção do mês" : "Selecionar mês inteiro"}
                          </button>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                          {grupo.aulas.map((a) => (
                            <label
                              key={a.id}
                              style={{
                                display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 9, cursor: "pointer",
                                border: `1px solid ${selecionadas.has(a.id) ? C.accent : C.borderSoft}`,
                                background: selecionadas.has(a.id) ? C.accentSoft : C.bg,
                              }}
                            >
                              <input type="checkbox" checked={selecionadas.has(a.id)} onChange={() => alternarSelecao(a.id)} />
                              <span className="ss-mono" style={{ fontSize: 12.5, fontWeight: 600 }}>
                                {formatDateBR(a.data)} · {a.horario}
                                <span style={{ fontWeight: 500, color: C.inkSoft }}> · {diaSemanaLabel(parseISO(a.data).getDay())}</span>
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={{ marginTop: 16 }}>
                  <Button icon={Undo2} full disabled={selecionadas.size === 0} onClick={confirmarReversao}>
                    Reverter {selecionadas.size > 0 ? selecionadas.size : ""} aula{selecionadas.size === 1 ? "" : "s"} selecionada{selecionadas.size === 1 ? "" : "s"}
                  </Button>
                </div>
              </>
            )
          )}

          {acao === "experimental" && !aula && (
            jaTeveAula ? (
              <EmptyState icon={CalendarSearch} text="Este aluno já tem aulas registradas — a aula experimental só pode ser a primeira aula dele." />
            ) : (
              <>
                <div className="ss-grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
                  <Field label="Data">
                    <input type="date" className="ss-input" style={inputStyle} value={dataExperimental} onChange={(e) => setDataExperimental(e.target.value)} />
                  </Field>
                  <Field label="Horário">
                    <select
                      className="ss-input"
                      style={{ ...inputStyle, borderColor: lotadoExperimental ? C.danger : undefined }}
                      value={horarioExperimental}
                      onChange={(e) => setHorarioExperimental(e.target.value)}
                    >
                      <option value="">Selecionar...</option>
                      {horarioSugeridoForaDosTurnos && (
                        <optgroup label="Escolhido na agenda">
                          <option value={horarioSugeridoForaDosTurnos} disabled={horarioSugeridoForaDosTurnos !== horarioExperimental && dataExperimental && horarioLotadoData(db, dataExperimental, horarioSugeridoForaDosTurnos)}>
                            {horarioSugeridoForaDosTurnos}
                          </option>
                        </optgroup>
                      )}
                      <optgroup label="Manhã">
                        {HORARIOS_TURNO.manha.map((h) => {
                          const cheio = h !== horarioExperimental && dataExperimental && horarioLotadoData(db, dataExperimental, h);
                          return <option key={h} value={h} disabled={cheio}>{h}{cheio ? " (lotado)" : ""}</option>;
                        })}
                      </optgroup>
                      <optgroup label="Tarde / Noite">
                        {HORARIOS_TURNO.tarde.map((h) => {
                          const cheio = h !== horarioExperimental && dataExperimental && horarioLotadoData(db, dataExperimental, h);
                          return <option key={h} value={h} disabled={cheio}>{h}{cheio ? " (lotado)" : ""}</option>;
                        })}
                      </optgroup>
                    </select>
                    {lotadoExperimental && (
                      <p style={{ fontSize: 11, color: C.danger, marginTop: 4 }}>
                        Esse horário já está lotado ({CAPACIDADE_MAXIMA_HORARIO}/{CAPACIDADE_MAXIMA_HORARIO}) nessa data — escolha outro dia ou horário.
                      </p>
                    )}
                  </Field>
                </div>
                <Field label="Profissional responsável">
                  <select className="ss-input" style={inputStyle} value={profissionalExperimental} onChange={(e) => setProfissionalExperimental(e.target.value)}>
                    <option value="">Nenhum</option>
                    {fisios.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
                  </select>
                </Field>
                <Field label="Observações">
                  <textarea
                    className="ss-input" style={{ ...inputStyle, minHeight: 64, resize: "vertical" }}
                    value={observacaoExperimental} onChange={(e) => setObservacaoExperimental(e.target.value)}
                    placeholder="Combinado com o aluno, restrições, etc."
                  />
                </Field>
                <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                  <Button variant="secondary" onClick={onClose} full>Cancelar</Button>
                  <Button onClick={salvarExperimental} icon={Sparkles} full disabled={!podeSalvarExperimental}>Agendar aula experimental</Button>
                </div>
              </>
            )
          )}
        </>
      )}
    </Modal>
  );
}

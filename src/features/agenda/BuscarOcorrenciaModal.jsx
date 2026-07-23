import { useState } from "react";
import { CalendarSearch, Check, Sparkles } from "lucide-react";
import { C } from "../../theme";
import { Modal, Field, SearchSelect, EmptyState, PresencaStatusBadge, Button, SegmentedControl } from "../../components/ui";
import { AULA_STATUS } from "../../constants";
import { formatDateBR, diaSemanaLabel, parseISO, toISO } from "../../utils/date";
import { getAulasFuturasDoAluno } from "../../utils/agenda";
import { podeGerarReposicao, alunoTeveAlgumaAula } from "../../utils/aulas";
import { AgendarAulaExperimentalModal } from "./AgendarAulaExperimentalModal";

const POR_PAGINA = 12;
const MODOS = [
  { id: "desmarcar", label: "Desmarcar" },
  { id: "reposicao", label: "Reposição" },
  { id: "experimental", label: "Aula Experimental" },
];

// modal "+ ocorrência" da Agenda: busca um aluno e trata as ações de agendamento que
// dependem de "achar a aula certa" (ou o aluno certo) sem navegar dia a dia pelo
// calendário. Três modos:
// - "Desmarcar": marca uma ou várias aulas futuras (ainda "pendente") e desmarca todas
//   de uma vez (ver utils/aulas.js:desmarcarAulas) — útil tanto pra uma única aula
//   quanto quando o aluno vai faltar por um período (ex.: viagem), sem repetir o
//   processo aula por aula. Cada aula desmarcada continua independente: a reposição de
//   cada uma é agendada depois, individualmente.
// - "Reposição": lista só as aulas já desmarcadas e ainda sem reposição vinculada (ver
//   utils/aulas.js:podeGerarReposicao) — clicar numa delas abre direto o
//   AgendarReposicaoModal pra marcar a nova data. Sem nenhuma aula elegível, mostra
//   "Não há aulas disponíveis para reposição.".
// - "Aula Experimental": a única aula que pode ser criada manualmente na Agenda, sem
//   vir de um plano (ver utils/aulas.js:criarAulaExperimental) — pra quem chega no
//   Studio pedindo informação e ainda não fechou plano nenhum. Só disponível se o
//   aluno ainda não teve nenhuma aula (é sempre a primeira).
export function BuscarOcorrenciaModal({ db, fisios, onClose, onAbrirReposicao, onDesmarcarAulas, onAgendarExperimental }) {
  const hojeISO = toISO(new Date());
  const [alunoId, setAlunoId] = useState("");
  const [modo, setModo] = useState("desmarcar");
  const [selecionadas, setSelecionadas] = useState(new Set());
  const [visiveis, setVisiveis] = useState(POR_PAGINA);
  const [experimentalAberta, setExperimentalAberta] = useState(false);

  const alunosAtivos = db.alunos.filter((a) => a.status === "ativo");
  const alunoSelecionado = alunosAtivos.find((a) => a.id === alunoId);
  const aulasFuturas = alunoId ? getAulasFuturasDoAluno(db, alunoId, hojeISO) : [];
  // só aulas ainda "pendente" podem ser desmarcadas — uma já desmarcada, em reposição
  // etc. não faz sentido entrar nessa lista (regra: só aulas futuras e ainda não
  // alteradas, dentro do que já existe gerado pelo plano do aluno).
  const aulasParaDesmarcar = aulasFuturas.filter((a) => a.status === "pendente");
  // só aulas já desmarcadas e ainda sem reposição vinculada (nunca reposição de
  // reposição — ver utils/aulas.js:podeGerarReposicao).
  const aulasParaReposicao = aulasFuturas.filter(podeGerarReposicao);
  const jaTeveAula = alunoId ? alunoTeveAlgumaAula(db, alunoId) : false;
  const listaAtual = modo === "desmarcar" ? aulasParaDesmarcar : modo === "reposicao" ? aulasParaReposicao : [];
  const aulasVisiveis = listaAtual.slice(0, visiveis);
  const restantes = listaAtual.length - aulasVisiveis.length;

  function trocarAluno(id) {
    setAlunoId(id);
    setModo("desmarcar");
    setSelecionadas(new Set());
    setVisiveis(POR_PAGINA);
  }

  function trocarModo(novoModo) {
    setModo(novoModo);
    setSelecionadas(new Set());
    setVisiveis(POR_PAGINA);
  }

  function alternarSelecao(aulaId) {
    setSelecionadas((prev) => {
      const novo = new Set(prev);
      if (novo.has(aulaId)) novo.delete(aulaId); else novo.add(aulaId);
      return novo;
    });
  }

  function confirmarDesmarque() {
    onDesmarcarAulas([...selecionadas]);
  }

  return (
    <Modal title="Buscar ocorrência" onClose={onClose} width={760}>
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

      {alunoId && (
        <>
          <div style={{ marginBottom: 14, width: 400 }}>
            <SegmentedControl options={MODOS} value={modo} onChange={trocarModo} />
          </div>

          {modo === "experimental" ? (
            jaTeveAula ? (
              <EmptyState icon={CalendarSearch} text="Este aluno já tem aulas registradas — a aula experimental só pode ser a primeira aula dele." />
            ) : (
              <div style={{ padding: "14px 16px", background: C.bg, borderRadius: 10 }}>
                <p style={{ fontSize: 12.5, color: C.ink, margin: "0 0 12px" }}>
                  {alunoSelecionado?.nome} ainda não tem nenhuma aula — pode agendar a aula experimental dele.
                </p>
                <Button icon={Sparkles} full onClick={() => setExperimentalAberta(true)}>Agendar aula experimental</Button>
              </div>
            )
          ) : listaAtual.length === 0 ? (
            <EmptyState
              icon={CalendarSearch}
              text={modo === "desmarcar" ? "Este aluno não tem aulas futuras agendadas pra desmarcar." : "Não há aulas disponíveis para reposição."}
            />
          ) : (
            <>
              {modo === "desmarcar" && (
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
              )}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {aulasVisiveis.map((aula) => (
                  modo === "desmarcar" ? (
                    <label
                      key={aula.id}
                      style={{
                        display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 9, cursor: "pointer",
                        border: `1px solid ${selecionadas.has(aula.id) ? C.accent : C.borderSoft}`,
                        background: selecionadas.has(aula.id) ? C.accentSoft : C.bg,
                      }}
                    >
                      <input type="checkbox" checked={selecionadas.has(aula.id)} onChange={() => alternarSelecao(aula.id)} />
                      <span className="ss-mono" style={{ fontSize: 12.5, fontWeight: 600 }}>
                        {formatDateBR(aula.data)} · {aula.horario}
                        <span style={{ fontWeight: 500, color: C.inkSoft }}> · {diaSemanaLabel(parseISO(aula.data).getDay())}</span>
                      </span>
                    </label>
                  ) : (
                    <button
                      key={aula.id}
                      type="button"
                      onClick={() => onAbrirReposicao(aula)}
                      className="ss-row"
                      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, textAlign: "left", padding: "10px 12px", borderRadius: 9, border: `1px solid ${C.borderSoft}`, background: C.bg, cursor: "pointer", width: "100%" }}
                    >
                      <span className="ss-mono" style={{ fontSize: 12.5, fontWeight: 600 }}>
                        {formatDateBR(aula.data)} · {aula.horario}
                        <span style={{ fontWeight: 500, color: C.inkSoft }}> · {diaSemanaLabel(parseISO(aula.data).getDay())}</span>
                      </span>
                      <PresencaStatusBadge status={aula.status} options={AULA_STATUS} />
                    </button>
                  )
                ))}
              </div>

              {/* paginação simples em vez de barra de rolagem: só carrega mais quando pedido */}
              {restantes > 0 && (
                <button
                  type="button"
                  onClick={() => setVisiveis((v) => v + POR_PAGINA)}
                  style={{ display: "block", margin: "14px auto 0", background: "none", border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 18px", color: C.inkSoft, fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}
                >
                  Mostrar mais {Math.min(POR_PAGINA, restantes)}
                </button>
              )}

              {modo === "desmarcar" && (
                <div style={{ marginTop: 16 }}>
                  <Button icon={Check} full disabled={selecionadas.size === 0} onClick={confirmarDesmarque}>
                    Desmarcar {selecionadas.size > 0 ? selecionadas.size : ""} aula{selecionadas.size === 1 ? "" : "s"} selecionada{selecionadas.size === 1 ? "" : "s"}
                  </Button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {experimentalAberta && (
        <AgendarAulaExperimentalModal
          aluno={alunoSelecionado} fisios={fisios} db={db}
          onClose={() => setExperimentalAberta(false)}
          onSave={(payload) => { onAgendarExperimental(alunoSelecionado.id, payload); setExperimentalAberta(false); }}
        />
      )}
    </Modal>
  );
}

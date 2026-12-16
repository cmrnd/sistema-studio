import { useEffect, useMemo, useState } from "react";
import { ClipboardCheck, Check } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Card, SectionTitle, EmptyState, SegmentedControl, StatusPresencaSelect, Button } from "../../components/ui";
import { TURNOS, AULA_STATUS } from "../../constants";
import { toISO, formatDateBR } from "../../utils/date";
import { getAulasDoDia, agruparAulasPorPeriodo } from "../../utils/agenda";

const COLUNAS = "56px 1.4fr 1fr 1fr 200px";

// "Desmarcada" e "Reposição" não são opções aqui: desmarcar uma aula futura e agendar a
// reposição são ações da Agenda (é lá que mora o vínculo entre as duas) — Presenças só
// registra o que de fato aconteceu no dia (presença, falta ou desmarque de última hora).
// Se uma aula já estiver "Desmarcada" ou "Reposição" (definido pela Agenda), o rótulo
// continua aparecendo certinho aqui (ver StatusPresencaSelect) — só não dá pra escolher
// esses status a partir desta tela.
const STATUS_PRESENCAS = AULA_STATUS.filter((s) => !["desmarcada", "reposicao"].includes(s.id));

// tela "Presenças": registro do status e do profissional responsável por cada aula do
// turno — alimenta qualquer outra tela que faça contabilidade dessas aulas (Agenda,
// Ficha do Aluno, e futuramente Financeiro/Salários), já que edita direto
// `aula.status`/`aula.profissionalId` em `db.aulas` (fonte única da verdade — ver
// utils/aulas.js). As edições ficam num rascunho local até "Salvar alterações" — um
// double check proposital antes de gravar. Pra nunca perder esse rascunho sem querer,
// a tela avisa o App (`onAlteracoesPendentes`, ver App.jsx) sempre que há algo não
// salvo, pra confirmar antes de trocar de tela/sair, e também avisa ao fechar a aba.
export function PresencasView({ db, setDb, onAlteracoesPendentes }) {
  const [dataSelecionada, setDataSelecionada] = useState(toISO(new Date()));
  const [turno, setTurno] = useState("manha");
  const [rascunho, setRascunho] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [salvoRecentemente, setSalvoRecentemente] = useState(false);

  const fisios = db.users.filter((u) => u.papel === "fisio");
  const aulasDoDia = useMemo(() => getAulasDoDia(db, dataSelecionada), [db, dataSelecionada]);
  const { dia: aulasManha, noite: aulasTarde } = useMemo(() => agruparAulasPorPeriodo(aulasDoDia), [aulasDoDia]);
  const aulasDoTurno = turno === "manha" ? aulasManha : aulasTarde;

  // valor exibido: o rascunho local (se esse campo dessa aula foi tocado nesta visita)
  // sempre sobrepõe o que já está salvo na aula.
  function valorAtual(aula, campo) {
    const patch = rascunho[aula.id];
    return patch && campo in patch ? patch[campo] : aula[campo];
  }

  const dirty = Object.keys(rascunho).length > 0;
  const registradas = aulasDoTurno.filter((a) => valorAtual(a, "status") !== "pendente").length;

  // avisa o App sempre que o rascunho fica sujo/limpo — é o que permite confirmar antes
  // de trocar de tela ou sair com algo não salvo (ver App.jsx:confirmarSaidaPendente).
  useEffect(() => {
    onAlteracoesPendentes?.(dirty);
  }, [dirty, onAlteracoesPendentes]);
  useEffect(() => () => onAlteracoesPendentes?.(false), [onAlteracoesPendentes]);

  // fechar/recarregar a aba com alterações pendentes também avisa (navegação fora do
  // controle do App, o React Router interno não cobre isso).
  useEffect(() => {
    function aoFechar(e) {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", aoFechar);
    return () => window.removeEventListener("beforeunload", aoFechar);
  }, [dirty]);

  function alterarCampo(aulaId, campo, valor) {
    setRascunho((prev) => ({ ...prev, [aulaId]: { ...prev[aulaId], [campo]: valor } }));
  }

  function salvarAlteracoes() {
    setSalvando(true);
    // integração futura: chamar aqui o serviço/API de presenças em vez de gravar
    // direto no db compartilhado — o restante da tela não muda.
    setTimeout(() => {
      setDb((prev) => ({
        ...prev,
        aulas: prev.aulas.map((a) => (a.id in rascunho ? { ...a, ...rascunho[a.id] } : a)),
      }));
      setRascunho({});
      setSalvando(false);
      setSalvoRecentemente(true);
      setTimeout(() => setSalvoRecentemente(false), 2500);
    }, 500);
  }

  return (
    <div className="ss-fade">
      <SectionTitle subtitle="Registre o status e o fisioterapeuta responsável por cada aula do turno, e confirme em Salvar alterações.">Frequência</SectionTitle>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, marginBottom: 16, flexWrap: "wrap" }}>
        <input
          type="date"
          className="ss-input"
          value={dataSelecionada}
          onChange={(e) => setDataSelecionada(e.target.value)}
          style={{ ...inputStyle, width: "auto" }}
        />
        <div style={{ width: 260 }}>
          <SegmentedControl options={TURNOS} value={turno} onChange={setTurno} />
        </div>
      </div>

      <Card style={{ padding: 0 }}>
        {aulasDoTurno.length === 0 ? (
          <div style={{ padding: 18 }}>
            <EmptyState icon={ClipboardCheck} text="Nenhuma aula neste turno." />
          </div>
        ) : (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 18px 0" }}>
              <span className="ss-mono" style={{ fontSize: 11, fontWeight: 600, color: C.inkSoft, textTransform: "uppercase", letterSpacing: 0.4 }}>
                {formatDateBR(dataSelecionada)} · {TURNOS.find((t) => t.id === turno)?.label}
              </span>
              <span className="ss-mono" style={{ fontSize: 11.5, color: C.inkSoft }}>{registradas}/{aulasDoTurno.length} registradas</span>
            </div>

            <div className="ss-scroll" style={{ maxHeight: 480, overflowY: "auto", padding: "10px 18px 18px" }}>
              {/* colunas de largura fixa (56px + 200px) não cabem numa tela de
                  celular ao lado do nome/modalidade/professor — em vez de
                  espremer, rola de lado (mesmo padrão do histórico da Ficha do Aluno). */}
              <div style={{ overflowX: "auto" }}>
                <div style={{ minWidth: 720 }}>
                  <div style={{ display: "grid", gridTemplateColumns: COLUNAS, gap: 10, padding: "8px 10px", fontSize: 11, fontWeight: 600, color: C.inkSoft, textTransform: "uppercase", letterSpacing: 0.3 }}>
                    <span>Horário</span>
                    <span>Aluno</span>
                    <span>Modalidade</span>
                    <span>Profissional</span>
                    <span>Status</span>
                  </div>
                  {aulasDoTurno.map((a) => (
                    <div
                      key={a.key}
                      className="ss-row"
                      style={{ display: "grid", gridTemplateColumns: COLUNAS, gap: 10, alignItems: "center", padding: "9px 10px", borderRadius: 9, borderTop: `1px solid ${C.borderSoft}` }}
                    >
                      <span className="ss-mono" style={{ fontSize: 12.5, fontWeight: 700, color: C.ink }}>{a.horario}</span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.alunoNome}</span>
                      <span style={{ fontSize: 12.5, color: C.inkSoft, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.modalidade}</span>
                      <select
                        className="ss-input"
                        style={{ ...inputStyle, padding: "6px 8px", fontSize: 12.5 }}
                        value={valorAtual(a, "profissionalId") || ""}
                        onChange={(e) => alterarCampo(a.id, "profissionalId", e.target.value || null)}
                      >
                        <option value="">Sem fisio</option>
                        {fisios.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
                      </select>
                      <StatusPresencaSelect value={valorAtual(a, "status")} options={STATUS_PRESENCAS} onChange={(statusId) => alterarCampo(a.id, "status", statusId)} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, padding: "14px 18px", borderTop: `1px solid ${C.borderSoft}` }}>
              {salvoRecentemente && (
                <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12.5, fontWeight: 600, color: C.success }}>
                  <Check size={14} /> Alterações salvas
                </span>
              )}
              <Button onClick={salvarAlteracoes} disabled={!dirty || salvando}>
                {salvando ? "Salvando..." : "Salvar alterações"}
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

import { useMemo, useState } from "react";
import { ClipboardCheck, Check } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Card, SectionTitle, EmptyState, SegmentedControl, StatusPresencaSelect, Button } from "../../components/ui";
import { TURNOS } from "../../constants";
import { toISO, formatDateBR } from "../../utils/date";
import { getAulasDoDia, agruparAulasPorPeriodo } from "../../utils/agenda";

const COLUNAS = "56px 1.4fr 1fr 1fr 200px";

// tela "Presenças": registro do status de cada aula do turno (presença, falta,
// desmarque...) — é a fonte única da verdade sobre o status de cada aula em todo
// o sistema (ver `db.presencas`, em utils/agenda.js e utils/statusDia.js); a
// Agenda só LÊ esse status pra exibir, nunca o gera ou recalcula por conta própria.
// `rascunho` guarda só as edições ainda não salvas nesta visita à tela — ao clicar
// em "Salvar alterações", elas viram parte de `db.presencas` (persistido junto com
// o resto do app). `salvarAlteracoes` é o único ponto a trocar por uma chamada de
// API/serviço quando o backend entrar, sem mexer no resto da tela.
export function PresencasView({ db, setDb }) {
  const [dataSelecionada, setDataSelecionada] = useState(toISO(new Date()));
  const [turno, setTurno] = useState("manha");
  const [rascunho, setRascunho] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [salvoRecentemente, setSalvoRecentemente] = useState(false);

  const aulasDoDia = useMemo(() => getAulasDoDia(db, dataSelecionada), [db, dataSelecionada]);
  const { dia: aulasManha, noite: aulasTarde } = useMemo(() => agruparAulasPorPeriodo(aulasDoDia), [aulasDoDia]);
  const aulasDoTurno = turno === "manha" ? aulasManha : aulasTarde;

  // valor exibido: o rascunho local (se essa aula foi tocada nesta visita) sempre
  // sobrepõe o que já está salvo em db.presencas.
  function statusAtual(aulaKey) {
    return aulaKey in rascunho ? rascunho[aulaKey] : db.presencas?.[aulaKey];
  }

  const dirty = useMemo(
    () => Object.keys(rascunho).some((k) => rascunho[k] !== db.presencas?.[k]),
    [rascunho, db.presencas]
  );
  const registradas = aulasDoTurno.filter((a) => statusAtual(a.key)).length;

  function alterarStatus(aulaKey, statusId) {
    setRascunho((prev) => ({ ...prev, [aulaKey]: statusId }));
  }

  function salvarAlteracoes() {
    setSalvando(true);
    // integração futura: chamar aqui o serviço/API de presenças em vez de gravar
    // direto no db compartilhado — o restante da tela não muda.
    setTimeout(() => {
      setDb((prev) => ({ ...prev, presencas: { ...prev.presencas, ...rascunho } }));
      setRascunho({});
      setSalvando(false);
      setSalvoRecentemente(true);
      setTimeout(() => setSalvoRecentemente(false), 2500);
    }, 500);
  }

  return (
    <div className="ss-fade">
      <SectionTitle subtitle="Registre rapidamente o status de cada aula do turno.">Presenças</SectionTitle>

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
                    <span>Professor</span>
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
                      <span style={{ fontSize: 12.5, color: C.inkSoft, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.instrutor || "—"}</span>
                      <StatusPresencaSelect value={statusAtual(a.key)} onChange={(statusId) => alterarStatus(a.key, statusId)} placeholder="Pendente" />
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
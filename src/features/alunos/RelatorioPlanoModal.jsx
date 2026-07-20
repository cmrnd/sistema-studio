import { useState } from "react";
import { Copy, Check, ClipboardList } from "lucide-react";
import { C } from "../../theme";
import { Modal, Button, EmptyState, PresencaStatusBadge } from "../../components/ui";
import { formatDateBR } from "../../utils/date";
import { getRelatorioPlano, gerarTextoRelatorioPlano, STATUS_RELATORIO } from "../../utils/relatorio";

// bloco de indicador no topo do relatório (ex: "Plano" / "32 aulas")
function Indicador({ label, valor }) {
  return (
    <div style={{ background: C.bg, borderRadius: 10, padding: "10px 12px", textAlign: "center", minWidth: 0 }}>
      <div className="ss-mono" style={{ fontSize: 18, fontWeight: 700, color: C.ink }}>{valor ?? "—"}</div>
      <div style={{ fontSize: 10.5, color: C.inkSoft, marginTop: 2, textTransform: "uppercase", letterSpacing: 0.3 }}>{label}</div>
    </div>
  );
}

function LinhaResumo({ label, valor }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: `1px solid ${C.borderSoft}`, fontSize: 12.5 }}>
      <span style={{ color: C.inkSoft }}>{label}</span>
      <span className="ss-mono" style={{ fontWeight: 700, color: C.ink }}>{valor ?? "—"}</span>
    </div>
  );
}

// modal "Relatório do plano atual": resumo pronto pra fisio enviar ao aluno,
// reunindo dados/plano/histórico num só lugar. Monta tudo a partir de
// getRelatorioPlano (ver utils/relatorio.js) — quando existir backend, só essa
// função precisa trocar para uma chamada real de API.
export function RelatorioPlanoModal({ aluno, contrato, onClose }) {
  const [copiado, setCopiado] = useState(false);
  const relatorio = getRelatorioPlano(aluno, contrato);
  const { plano, resumo, historico, contagens } = relatorio;

  function copiarRelatorio() {
    navigator.clipboard?.writeText(gerarTextoRelatorioPlano(relatorio));
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1500);
  }

  return (
    <Modal title="Relatório do plano atual" onClose={onClose} width={640}>
      <div style={{ marginBottom: 16 }}>
        <div className="ss-display" style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{aluno.nome}</div>
        <div className="ss-mono" style={{ fontSize: 11.5, color: C.inkSoft, marginTop: 3 }}>
          {plano.nome || "sem plano ativo"} · {plano.dataInicio ? formatDateBR(plano.dataInicio) : "—"} — {plano.dataFim ? formatDateBR(plano.dataFim) : "prazo indeterminado"}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 18 }}>
        <Indicador label="Previstas" valor={resumo.previstas} />
        <Indicador label="Realizadas" valor={resumo.realizadas} />
        <Indicador label="Restantes" valor={resumo.restantes} />
        <Indicador label="Reposições" valor={contagens.reposicoes} />
        <Indicador label="Desmarcações" valor={contagens.desmarques} />
        <Indicador label="Faltas" valor={contagens.faltas} />
      </div>

      <h4 className="ss-display" style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Histórico cronológico</h4>
      {historico.length === 0 ? (
        <EmptyState icon={ClipboardList} text="Nenhuma ocorrência registrada no plano atual." />
      ) : (
        <div className="ss-scroll" style={{ maxHeight: 220, overflowY: "auto", display: "flex", flexDirection: "column", gap: 7, marginBottom: 18 }}>
          {historico.map((h) => (
            <div key={h.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "9px 10px", background: C.bg, borderRadius: 8 }}>
              <div style={{ minWidth: 0 }}>
                <span className="ss-mono" style={{ fontSize: 12, fontWeight: 600 }}>{formatDateBR(h.data)}{h.horario ? ` · ${h.horario}` : ""}</span>
                {h.status === "reposicao" && h.novaData && (
                  <span className="ss-mono" style={{ fontSize: 11.5, color: C.inkSoft }}> → {formatDateBR(h.novaData)} {h.novoHorario}</span>
                )}
                {h.motivo && <div style={{ fontSize: 11.5, color: C.inkSoft, marginTop: 2 }}>{h.motivo}</div>}
              </div>
              <PresencaStatusBadge status={h.status} options={STATUS_RELATORIO} />
            </div>
          ))}
        </div>
      )}

      <h4 className="ss-display" style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Resumo final</h4>
      <div style={{ marginBottom: 18 }}>
        <LinhaResumo label="Presenças" valor={contagens.presencas} />
        <LinhaResumo label="Faltas" valor={contagens.faltas} />
        <LinhaResumo label="Desmarcações" valor={contagens.desmarques} />
        <LinhaResumo label="Desmarcações de última hora" valor={contagens.desmarquesUltimaHora} />
        <LinhaResumo label="Studio desmarcou" valor={contagens.studioDesmarcou} />
        <LinhaResumo label="Reposições realizadas" valor={contagens.reposicoes} />
        <LinhaResumo label="Aulas ainda disponíveis" valor={contagens.aulasDisponiveis} />
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <Button variant="secondary" onClick={onClose} full>Fechar</Button>
        <Button icon={copiado ? Check : Copy} onClick={copiarRelatorio} full>{copiado ? "Copiado!" : "Copiar relatório"}</Button>
      </div>
    </Modal>
  );
}

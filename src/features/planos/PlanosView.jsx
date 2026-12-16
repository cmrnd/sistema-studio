import { useState } from "react";
import { Search, Plus, FileText } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Card, Button, SectionTitle, StatusBadge, EmptyState } from "../../components/ui";
import { DIAS_SEMANA_ABREV } from "../../constants";
import { formatDateBR, toISO } from "../../utils/date";
import { formatMoney } from "../../utils/format";
import { garantirAulasGeradas } from "../../utils/aulas";
import { getNomePlano, getStatusPlanoExibicao } from "../../utils/planos";
import { PlanoForm } from "./PlanoForm";

const FILTROS = [["todos", "Todos"], ["ativo", "Ativos"], ["encerrado", "Encerrados"], ["cancelado", "Cancelados"]];

// tela "Planos": lista global (todos os alunos) com busca/filtro + ação de cancelar/reativar
export function PlanosView({ db, setDb }) {
  const hojeISO = toISO(new Date());
  const [filtro, setFiltro] = useState("ativo");
  const [busca, setBusca] = useState("");
  const [formAberto, setFormAberto] = useState(false);

  const fisios = db.users.filter((u) => u.papel === "fisio");

  const planosFiltrados = db.planos.filter((p) => {
    if (filtro !== "todos" && getStatusPlanoExibicao(p, hojeISO) !== filtro) return false;
    const aluno = db.alunos.find((a) => a.id === p.alunoId);
    if (busca && !(aluno?.nome || "").toLowerCase().includes(busca.toLowerCase())) return false;
    return true;
  });

  // ao salvar, já gera todas as aulas previstas do plano (ver
  // utils/aulas.js:garantirAulasGeradas) — idempotente.
  function salvarPlano(novo) {
    setDb((prev) => garantirAulasGeradas({ ...prev, planos: [...prev.planos, novo] }));
    setFormAberto(false);
  }

  function alternarStatus(id) {
    setDb((prev) => ({ ...prev, planos: prev.planos.map((p) => (p.id === id ? { ...p, status: p.status === "ativo" ? "cancelado" : "ativo" } : p)) }));
  }

  return (
    <div className="ss-fade">
      <SectionTitle subtitle="Histórico de planos de todos os alunos, com modelo pronto para gerar novos.">Planos e pacotes</SectionTitle>

      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
          <Search size={14} color={C.inkSoft} style={{ position: "absolute", left: 11, top: 11 }} />
          <input className="ss-input" style={{ ...inputStyle, paddingLeft: 32 }} placeholder="Buscar por aluno..." value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <div style={{ display: "flex", gap: 4, background: C.borderSoft, borderRadius: 9, padding: 3 }}>
          {FILTROS.map(([v, l]) => (
            <button key={v} onClick={() => setFiltro(v)} style={{ padding: "6px 12px", borderRadius: 7, border: "none", cursor: "pointer", fontSize: 12.5, fontWeight: 600, background: filtro === v ? "#fff" : "transparent", color: filtro === v ? C.ink : C.inkSoft }}>{l}</button>
          ))}
        </div>
        <Button icon={Plus} onClick={() => setFormAberto(true)}>Novo plano</Button>
      </div>

      <Card style={{ padding: 0, overflow: "hidden" }}>
        {planosFiltrados.length === 0 ? (
          <div style={{ padding: 20 }}><EmptyState icon={FileText} text="Nenhum plano encontrado." /></div>
        ) : (
          // colunas de largura fixa (valor/data/status/ação) não cabem numa tela de
          // celular ao lado do nome do aluno — em vez de cortar (overflow:hidden
          // do Card acima escondia esse conteúdo), rola de lado (mesmo padrão do
          // histórico da Ficha do Aluno).
          <div style={{ overflowX: "auto" }}>
            <div style={{ minWidth: 640 }}>
              {planosFiltrados.map((p, idx) => {
                const aluno = db.alunos.find((a) => a.id === p.alunoId);
                const statusExibicao = getStatusPlanoExibicao(p, hojeISO);
                return (
                  <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderBottom: idx < planosFiltrados.length - 1 ? `1px solid ${C.borderSoft}` : "none" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600 }}>{aluno?.nome || "Aluno removido"}</div>
                      <div style={{ fontSize: 11.5, color: C.inkSoft }}>
                        {getNomePlano(p)}
                        {p.horariosSemana?.length > 0 && ` · ${p.horariosSemana.map((h) => `${DIAS_SEMANA_ABREV[h.diaSemana]} ${h.horario}`).join(", ")}`}
                      </div>
                    </div>
                    <div className="ss-mono" style={{ fontSize: 12.5, fontWeight: 600, width: 90, textAlign: "right" }}>{formatMoney(p.valorMensal)}</div>
                    <div className="ss-mono" style={{ fontSize: 11, color: C.inkSoft, width: 150 }}>{formatDateBR(p.dataInicio)} — {formatDateBR(p.dataFim)}</div>
                    <StatusBadge status={statusExibicao} />
                    <button onClick={() => alternarStatus(p.id)} style={{ background: "none", border: `1px solid ${C.border}`, borderRadius: 7, padding: "5px 10px", fontSize: 11.5, cursor: "pointer", color: C.inkSoft }}>
                      {p.status === "ativo" ? "Cancelar" : "Reativar"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      {formAberto && <PlanoForm alunos={db.alunos} planos={db.planos} fisios={fisios} onClose={() => setFormAberto(false)} onSave={salvarPlano} />}
    </div>
  );
}

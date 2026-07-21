import { useState } from "react";
import { Search, Plus, FileText } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Card, Button, SectionTitle, StatusBadge, EmptyState } from "../../components/ui";
import { formatDateBR } from "../../utils/date";
import { formatMoney } from "../../utils/format";
import { ContratoForm } from "./ContratoForm";

// tela "Contratos": lista com busca/filtro + ação de inativar/reativar
export function ContratosView({ db, setDb }) {
  const [filtro, setFiltro] = useState("ativo");
  const [busca, setBusca] = useState("");
  const [formAberto, setFormAberto] = useState(false);

  const contratosFiltrados = db.contratos.filter((c) => {
    if (filtro !== "todos" && c.status !== filtro) return false;
    const aluno = db.alunos.find((a) => a.id === c.alunoId);
    if (busca && !(aluno?.nome || "").toLowerCase().includes(busca.toLowerCase())) return false;
    return true;
  });

  function salvarContrato(novo) {
    setDb((prev) => ({ ...prev, contratos: [...prev.contratos, novo] }));
    setFormAberto(false);
  }

  function alternarStatus(id) {
    setDb((prev) => ({ ...prev, contratos: prev.contratos.map((c) => (c.id === id ? { ...c, status: c.status === "ativo" ? "inativo" : "ativo" } : c)) }));
  }

  return (
    <div className="ss-fade">
      <SectionTitle subtitle="Contratos ativos e inativos, com modelo pronto para gerar novos.">Contratos</SectionTitle>

      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
          <Search size={14} color={C.inkSoft} style={{ position: "absolute", left: 11, top: 11 }} />
          <input className="ss-input" style={{ ...inputStyle, paddingLeft: 32 }} placeholder="Buscar por aluno..." value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <div style={{ display: "flex", gap: 4, background: C.borderSoft, borderRadius: 9, padding: 3 }}>
          {[["todos", "Todos"], ["ativo", "Ativos"], ["inativo", "Inativos"]].map(([v, l]) => (
            <button key={v} onClick={() => setFiltro(v)} style={{ padding: "6px 12px", borderRadius: 7, border: "none", cursor: "pointer", fontSize: 12.5, fontWeight: 600, background: filtro === v ? "#fff" : "transparent", color: filtro === v ? C.ink : C.inkSoft }}>{l}</button>
          ))}
        </div>
        <Button icon={Plus} onClick={() => setFormAberto(true)}>Gerar contrato</Button>
      </div>

      <Card style={{ padding: 0, overflow: "hidden" }}>
        {contratosFiltrados.length === 0 ? (
          <div style={{ padding: 20 }}><EmptyState icon={FileText} text="Nenhum contrato encontrado." /></div>
        ) : (
          // colunas de largura fixa (valor/data/status/ação) não cabem numa tela de
          // celular ao lado do nome do aluno — em vez de cortar (overflow:hidden
          // do Card acima escondia esse conteúdo), rola de lado (mesmo padrão do
          // histórico da Ficha do Aluno).
          <div style={{ overflowX: "auto" }}>
            <div style={{ minWidth: 640 }}>
              {contratosFiltrados.map((c, idx) => {
                const aluno = db.alunos.find((a) => a.id === c.alunoId);
                return (
                  <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderBottom: idx < contratosFiltrados.length - 1 ? `1px solid ${C.borderSoft}` : "none" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600 }}>{aluno?.nome || "Aluno removido"}</div>
                      <div style={{ fontSize: 11.5, color: C.inkSoft }}>{c.planoNome}</div>
                    </div>
                    <div className="ss-mono" style={{ fontSize: 12.5, fontWeight: 600, width: 90, textAlign: "right" }}>{formatMoney(c.valorMensal)}</div>
                    <div className="ss-mono" style={{ fontSize: 11, color: C.inkSoft, width: 150 }}>{formatDateBR(c.dataInicio)} — {c.dataFim ? formatDateBR(c.dataFim) : "indeterm."}</div>
                    <StatusBadge status={c.status} />
                    <button onClick={() => alternarStatus(c.id)} style={{ background: "none", border: `1px solid ${C.border}`, borderRadius: 7, padding: "5px 10px", fontSize: 11.5, cursor: "pointer", color: C.inkSoft }}>
                      {c.status === "ativo" ? "Inativar" : "Reativar"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      {formAberto && <ContratoForm alunos={db.alunos} onClose={() => setFormAberto(false)} onSave={salvarContrato} />}
    </div>
  );
}

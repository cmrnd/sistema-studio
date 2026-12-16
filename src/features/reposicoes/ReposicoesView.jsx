import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, RotateCcw, Search } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Card, EmptyState, SectionTitle } from "../../components/ui";
import { formatDateBR, toISO } from "../../utils/date";
import { getReposicoesPendentesPorAluno } from "../../utils/reposicoes";

// texto do prazo do plano — quanto falta (ou há quanto tempo acabou) pra repor as aulas
function textoPrazo(dias) {
  if (dias === null) return "sem plano";
  if (dias > 1) return `faltam ${dias} dias`;
  if (dias === 1) return "termina amanhã";
  if (dias === 0) return "termina hoje";
  return `encerrado há ${-dias} dia${dias !== -1 ? "s" : ""}`;
}

// tela "Alunos > Reposições" (só administração): visão rápida de quem tem mais aulas
// pra repor, pra priorizar a marcação. Lista só alunos ativos com mais de uma reposição
// pendente (ver utils/reposicoes.js — é dali que vêm as linhas, e é o único ponto a
// trocar na integração com o banco). Ordena pela quantidade de reposições, do maior pro
// menor por padrão; a seta no cabeçalho inverte. Empate: plano que termina antes
// primeiro (prazo mais apertado), depois nome.
export function ReposicoesView({ db }) {
  const hojeISO = toISO(new Date());
  const [busca, setBusca] = useState("");
  const [ordemDecrescente, setOrdemDecrescente] = useState(true);

  const linhas = useMemo(() => getReposicoesPendentesPorAluno(db, hojeISO), [db, hojeISO]);

  const termo = busca.trim().toLowerCase();
  const visiveis = linhas
    .filter((l) => !termo || l.nome.toLowerCase().includes(termo))
    .sort((a, b) => {
      if (a.pendentes !== b.pendentes) return ordemDecrescente ? b.pendentes - a.pendentes : a.pendentes - b.pendentes;
      const prazoA = a.diasParaFimPlano ?? Infinity;
      const prazoB = b.diasParaFimPlano ?? Infinity;
      if (prazoA !== prazoB) return prazoA - prazoB;
      return a.nome.localeCompare(b.nome, "pt-BR");
    });

  const SetaOrdem = ordemDecrescente ? ArrowDown : ArrowUp;

  return (
    <div className="ss-fade">
      <SectionTitle subtitle="Alunos com mais de uma reposição pendente, para priorizar a marcação.">Reposições</SectionTitle>

      <div style={{ position: "relative", maxWidth: 320, marginBottom: 16 }}>
        <Search size={14} color={C.inkSoft} style={{ position: "absolute", left: 11, top: 11 }} />
        <input className="ss-input" style={{ ...inputStyle, paddingLeft: 32 }} placeholder="Buscar aluno..." value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>

      <Card style={{ padding: 0, overflow: "hidden" }}>
        {linhas.length === 0 ? (
          <div style={{ padding: 20 }}><EmptyState icon={RotateCcw} text="Nenhum aluno com mais de uma reposição pendente." /></div>
        ) : visiveis.length === 0 ? (
          <div style={{ padding: 20 }}><EmptyState icon={Search} text="Nenhum aluno encontrado." /></div>
        ) : (
          // mesmo padrão da tabela de Mensalidades: rola de lado no celular em vez de espremer
          <div style={{ overflowX: "auto" }}>
            <div style={{ minWidth: 520 }}>
              <div style={{ display: "flex", alignItems: "center", padding: "10px 16px", borderBottom: `1px solid ${C.borderSoft}`, fontSize: 11.5, fontWeight: 700, color: C.inkSoft }}>
                <div style={{ flex: 1 }}>ALUNO</div>
                <div style={{ width: 190 }}>
                  <button
                    onClick={() => setOrdemDecrescente((d) => !d)}
                    title={ordemDecrescente ? "Ordenado do maior para o menor — clique para inverter" : "Ordenado do menor para o maior — clique para inverter"}
                    aria-label={`Ordenar por reposições pendentes, ${ordemDecrescente ? "do maior para o menor" : "do menor para o maior"}`}
                    style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "none", border: "none", padding: 0, cursor: "pointer", font: "inherit", color: C.ink }}
                  >
                    REPOSIÇÕES PENDENTES <SetaOrdem size={13} />
                  </button>
                </div>
                <div style={{ width: 200 }}>PRAZO DO PLANO</div>
              </div>
              {visiveis.map((l, idx) => (
                <div key={l.alunoId} style={{ display: "flex", alignItems: "center", padding: "11px 16px", borderBottom: idx < visiveis.length - 1 ? `1px solid ${C.borderSoft}` : "none" }}>
                  <div style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 600, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.nome}</div>
                  <div className="ss-mono" style={{ width: 190, fontSize: 14, fontWeight: 700, color: C.ink }}>{l.pendentes}</div>
                  <div style={{ width: 200 }}>
                    <div className="ss-mono" style={{ fontSize: 12.5, fontWeight: 600, color: C.ink }}>{l.planoDataFim ? formatDateBR(l.planoDataFim) : "—"}</div>
                    <div style={{ fontSize: 11.5, color: C.inkSoft }}>{textoPrazo(l.diasParaFimPlano)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

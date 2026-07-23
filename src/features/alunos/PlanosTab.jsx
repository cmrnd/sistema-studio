import { useState } from "react";
import { Plus, FileText } from "lucide-react";
import { C } from "../../theme";
import { Card, Button, StatusBadge, EmptyState } from "../../components/ui";
import { formatDateBR, toISO } from "../../utils/date";
import { garantirAulasGeradas } from "../../utils/aulas";
import { getNomePlano, getStatusPlanoExibicao, getPlanoAtual } from "../../utils/planos";
import { PlanoForm } from "../planos/PlanoForm";
import { HistoricoAulasCard } from "./HistoricoAulasCard";

// aba "Planos" da Ficha do Aluno: todo o histórico de planos daquele aluno (nunca
// apagado — cada renovação vira um plano novo, ver utils/planos.js) e, ao selecionar
// um, o Histórico de Aulas correspondente (agrupado por mês, ver HistoricoAulasCard.jsx).
// Trocar de plano na tabela troca o histórico exibido — cada aula pertence a um único
// plano (`aula.planoId`), então nunca mistura aulas de planos diferentes.
export function PlanosTab({ aluno, db, setDb, fisios }) {
  const hojeISO = toISO(new Date());
  const planosAluno = db.planos.filter((p) => p.alunoId === aluno.id).sort((a, b) => b.dataInicio.localeCompare(a.dataInicio));
  const [planoSelecionadoId, setPlanoSelecionadoId] = useState(() => getPlanoAtual(db.planos, aluno.id, hojeISO)?.id || null);
  const [formAberto, setFormAberto] = useState(false);

  const planoSelecionado = planosAluno.find((p) => p.id === planoSelecionadoId) || null;

  function salvarPlano(novo) {
    setDb((prev) => garantirAulasGeradas({ ...prev, planos: [...prev.planos, novo] }));
    setPlanoSelecionadoId(novo.id);
    setFormAberto(false);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 10, flexWrap: "wrap" }}>
          <h3 className="ss-display" style={{ fontSize: 14, fontWeight: 700, margin: 0 }}>Planos</h3>
          <Button icon={Plus} onClick={() => setFormAberto(true)}>Novo plano</Button>
        </div>
        {planosAluno.length === 0 ? (
          <EmptyState icon={FileText} text="Nenhum plano cadastrado ainda para este aluno." />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            {planosAluno.map((p) => {
              const selecionado = p.id === planoSelecionadoId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlanoSelecionadoId(p.id)}
                  className="ss-row"
                  style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, textAlign: "left",
                    padding: "10px 12px", borderRadius: 9, cursor: "pointer", width: "100%",
                    border: `1px solid ${selecionado ? C.accent : C.borderSoft}`,
                    background: selecionado ? C.accentSoft : C.bg,
                  }}
                >
                  <span style={{ fontSize: 13.5, fontWeight: 600, color: C.ink }}>{getNomePlano(p)}</span>
                  <span className="ss-mono" style={{ fontSize: 11.5, color: C.inkSoft, flex: 1, textAlign: "center" }}>
                    {formatDateBR(p.dataInicio)} até {formatDateBR(p.dataFim)}
                  </span>
                  <StatusBadge status={getStatusPlanoExibicao(p, hojeISO)} />
                </button>
              );
            })}
          </div>
        )}
      </Card>

      <HistoricoAulasCard plano={planoSelecionado} db={db} fisios={fisios} />

      {formAberto && (
        <PlanoForm
          alunos={db.alunos} planos={db.planos} fisios={fisios} alunoFixo={aluno}
          onClose={() => setFormAberto(false)} onSave={salvarPlano}
        />
      )}
    </div>
  );
}

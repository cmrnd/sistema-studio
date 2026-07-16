import { ArrowLeft, Edit2, Cake, Phone, Mail, MapPin, ClipboardList } from "lucide-react";
import { C } from "../../theme";
import { Card, Badge, StatusBadge, EmptyState, Button } from "../../components/ui";
import { getIdade, formatDateBR, diaSemanaLabel } from "../../utils/date";
import { formatMoney } from "../../utils/format";

// ficha completa de um aluno: dados, aulas fixas e histórico de reposições/desmarques
export function FichaAluno({ aluno, contratos, onBack, onEdit }) {
  const idade = getIdade(aluno.dataNascimento);
  const contrato = contratos.find((c) => c.alunoId === aluno.id && c.status === "ativo");
  return (
    <div className="ss-fade">
      <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: C.inkSoft, fontSize: 13, cursor: "pointer", marginBottom: 14, padding: 0 }}>
        <ArrowLeft size={14} /> voltar para alunos
      </button>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }}>
        <div>
          <h2 className="ss-display" style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>{aluno.nome}</h2>
          <div style={{ display: "flex", gap: 8, marginTop: 6, alignItems: "center" }}>
            <StatusBadge status={aluno.status} />
            <Badge tone="sage">{aluno.modalidade}</Badge>
            {aluno.responsavelFisio && <Badge tone="accent">Fisio: {aluno.responsavelFisio === "thais" ? "Thais" : "Juliana"}</Badge>}
          </div>
        </div>
        <Button variant="secondary" icon={Edit2} onClick={onEdit}>Editar</Button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }} className="ss-grid-ficha">
        <Card>
          <h3 className="ss-display" style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Dados cadastrais</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 9, fontSize: 13 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}><Cake size={14} color={C.inkSoft} /> {formatDateBR(aluno.dataNascimento)} {idade != null && `(${idade} anos)`}</div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}><Phone size={14} color={C.inkSoft} /> {aluno.telefone || "—"}</div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}><Mail size={14} color={C.inkSoft} /> {aluno.email || "—"}</div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}><MapPin size={14} color={C.inkSoft} /> {aluno.endereco || "—"}</div>
            <div className="ss-mono" style={{ fontSize: 11.5, color: C.inkSoft, marginTop: 4 }}>matrícula desde {formatDateBR(aluno.dataMatricula)}</div>
            {contrato && <div className="ss-mono" style={{ fontSize: 11.5, color: C.inkSoft }}>plano: {contrato.planoNome} · {formatMoney(contrato.valorMensal)}</div>}
          </div>
          {aluno.observacoes && (
            <div style={{ marginTop: 12, padding: 10, background: C.bg, borderRadius: 8, fontSize: 12.5, color: C.ink }}>{aluno.observacoes}</div>
          )}
        </Card>

        <Card>
          <h3 className="ss-display" style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Aulas fixas</h3>
          {aluno.aulasFixas.length === 0 ? <EmptyState text="Sem aulas fixas cadastradas." /> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              {aluno.aulasFixas.map((af) => (
                <div key={af.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", background: C.bg, borderRadius: 8, fontSize: 13 }}>
                  <span>{diaSemanaLabel(af.diaSemana)}</span>
                  <span className="ss-mono">{af.horario}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card style={{ gridColumn: "1 / -1" }}>
          <h3 className="ss-display" style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Histórico de reposições e desmarques</h3>
          {(!aluno.historicoReposicoes || aluno.historicoReposicoes.length === 0) ? (
            <EmptyState icon={ClipboardList} text="Nenhum registro até o momento." />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              {[...aluno.historicoReposicoes].reverse().map((h) => (
                <div key={h.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 10px", background: C.bg, borderRadius: 8 }}>
                  <div>
                    <span className="ss-mono" style={{ fontSize: 12, fontWeight: 600 }}>{formatDateBR(h.data)}</span>
                    {h.tipo === "reposicao" && h.novaData && (
                      <span className="ss-mono" style={{ fontSize: 11.5, color: C.inkSoft }}> → {formatDateBR(h.novaData)} {h.novoHorario}</span>
                    )}
                    {h.obs && <div style={{ fontSize: 11.5, color: C.inkSoft, marginTop: 2 }}>{h.obs}</div>}
                  </div>
                  <StatusBadge status={h.tipo} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

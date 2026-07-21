import { useMemo, useState } from "react";
import { ArrowLeft, Edit2, Cake, Phone, Mail, MapPin, Briefcase, IdCard, ClipboardList, FileText } from "lucide-react";
import { C } from "../../theme";
import { Card, Badge, StatusBadge, EmptyState, Button, Indicador } from "../../components/ui";
import { ANAMNESE_PERGUNTAS } from "../../constants";
import { getIdade, formatDateBR, diaSemanaLabel } from "../../utils/date";
import { formatMoney } from "../../utils/format";
import { contarAulasRealizadas } from "../../utils/agenda";
import { getRelatorioPlano } from "../../utils/relatorio";
import { RelatorioPlanoModal } from "./RelatorioPlanoModal";

const COLUNAS_HISTORICO = "100px 190px 140px 180px 1fr";

// ficha completa de um aluno: resumo de reposições, dados, aulas fixas e
// histórico de reposições/desmarques — a fonte principal de consulta sobre o
// aluno (ver utils/ocorrencias.js pra como as reposições/créditos são gerados).
export function FichaAluno({ aluno, contratos, fisios = [], db, onBack, onEdit }) {
  const idade = getIdade(aluno.dataNascimento);
  const contrato = contratos.find((c) => c.alunoId === aluno.id && c.status === "ativo");
  const [relatorioAberto, setRelatorioAberto] = useState(false);
  const historicoOrdenado = [...(aluno.historicoReposicoes || [])].sort((a, b) => a.data.localeCompare(b.data));
  const relatorio = getRelatorioPlano(aluno, contrato);
  const aulasRealizadas = useMemo(() => contarAulasRealizadas(db, aluno.id), [db, aluno.id]);
  const temAnamnese = Object.values(aluno.anamnese || {}).some(Boolean);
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

      <Card style={{ marginBottom: 16 }}>
        <h3 className="ss-display" style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Resumo</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 8 }}>
          <Indicador label="Reposições disponíveis" valor={aluno.reposicoesDisponiveis ?? 0} />
          <Indicador label="Reposições utilizadas" valor={relatorio.contagens.reposicoes} />
          <Indicador label="Aulas desmarcadas" valor={relatorio.contagens.desmarques} />
          <Indicador label="Aulas realizadas" valor={aulasRealizadas} />
          <Indicador label="Saldo do plano" valor="A implementar" />
        </div>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }} className="ss-grid-ficha">
        <Card>
          <h3 className="ss-display" style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Dados cadastrais</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 9, fontSize: 13 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}><Cake size={14} color={C.inkSoft} /> {formatDateBR(aluno.dataNascimento)} {idade != null && `(${idade} anos)`}</div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}><Phone size={14} color={C.inkSoft} /> {aluno.telefone || "—"}</div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}><Mail size={14} color={C.inkSoft} /> {aluno.email || "—"}</div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <MapPin size={14} color={C.inkSoft} /> {aluno.endereco || "—"}{aluno.cep && ` · CEP ${aluno.cep}`}
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}><IdCard size={14} color={C.inkSoft} /> {aluno.cpf || "—"}</div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}><Briefcase size={14} color={C.inkSoft} /> {aluno.profissao || "—"}</div>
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
          <h3 className="ss-display" style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Anamnese</h3>
          {temAnamnese ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
              {ANAMNESE_PERGUNTAS.map((p) => (
                <div key={p.campo}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: C.inkSoft, textTransform: "uppercase", letterSpacing: 0.3 }}>{p.label}</div>
                  <div style={{ fontSize: 13, color: C.ink, marginTop: 3 }}>{aluno.anamnese?.[p.campo] || "—"}</div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState text="Anamnese não preenchida." />
          )}
        </Card>

        <Card style={{ gridColumn: "1 / -1" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 10, flexWrap: "wrap" }}>
            <h3 className="ss-display" style={{ fontSize: 14, fontWeight: 700, margin: 0 }}>Histórico de reposições e desmarques</h3>
            <Button variant="secondary" icon={FileText} onClick={() => setRelatorioAberto(true)}>Gerar relatório do plano atual</Button>
          </div>
          {historicoOrdenado.length === 0 ? (
            <EmptyState icon={ClipboardList} text="Nenhum registro até o momento." />
          ) : (
            <div style={{ overflowX: "auto" }}>
              <div style={{ minWidth: 760 }}>
                <div style={{ display: "grid", gridTemplateColumns: COLUNAS_HISTORICO, gap: 10, padding: "0 10px 8px", fontSize: 11, fontWeight: 600, color: C.inkSoft, textTransform: "uppercase", letterSpacing: 0.3 }}>
                  <span>Data</span>
                  <span>Status</span>
                  <span>Data Reposição</span>
                  <span>Profissional</span>
                  <span>Observação</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                  {historicoOrdenado.map((h) => {
                    const fisioNome = fisios.find((f) => f.id === h.fisioterapeutaId)?.nome;
                    return (
                      <div key={h.id} style={{ display: "grid", gridTemplateColumns: COLUNAS_HISTORICO, gap: 10, alignItems: "center", padding: "8px 10px", background: C.bg, borderRadius: 8 }}>
                        <span className="ss-mono" style={{ fontSize: 12, fontWeight: 600 }}>{formatDateBR(h.data)}{h.horario ? ` · ${h.horario}` : ""}</span>
                        <div><StatusBadge status={h.tipo} /></div>
                        <span className="ss-mono" style={{ fontSize: 11.5, color: C.inkSoft }}>
                          {h.tipo === "reposicao" && h.novaData ? `${formatDateBR(h.novaData)} ${h.novoHorario || ""}`.trimEnd() : "—"}
                        </span>
                        <div>{fisioNome ? <Badge tone="accent">{fisioNome}</Badge> : <span style={{ fontSize: 11.5, color: C.inkSoft }}>—</span>}</div>
                        <span style={{ fontSize: 11.5, color: C.inkSoft }}>{h.obs || "—"}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>

      {relatorioAberto && <RelatorioPlanoModal aluno={aluno} contrato={contrato} onClose={() => setRelatorioAberto(false)} />}
    </div>
  );
}

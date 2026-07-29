import { useMemo, useState } from "react";
import { ArrowLeft, Edit2, Cake, Phone, Mail, MapPin, Briefcase, IdCard, FileText } from "lucide-react";
import { C } from "../../theme";
import { Card, Badge, StatusBadge, EmptyState, Button, Indicador } from "../../components/ui";
import { ANAMNESE_PERGUNTAS, DIAS_SEMANA_ABREV, RESPONSAVEIS_FISIO } from "../../constants";
import { getIdade, formatDateBR, toISO } from "../../utils/date";
import { contarAulasRealizadas } from "../../utils/agenda";
import { getRelatorioPlano } from "../../utils/relatorio";
import { getPlanoAtual, getNomePlano } from "../../utils/planos";
import { RelatorioPlanoModal } from "./RelatorioPlanoModal";
import { PlanosTab } from "./PlanosTab";

// ficha completa de um aluno: tudo numa página só, sem abas — resumo do plano atual,
// dados cadastrais, plano atual, anamnese e, mais abaixo, o histórico completo de
// planos com o Histórico de Aulas do plano selecionado (ver PlanosTab.jsx /
// HistoricoAulasCard.jsx / utils/aulas.js).
export function FichaAluno({ aluno, planos, fisios = [], db, setDb, onBack, onEdit }) {
  const idade = getIdade(aluno.dataNascimento);
  const hojeISO = toISO(new Date());
  const planoAtual = getPlanoAtual(planos, aluno.id, hojeISO);
  const [relatorioAberto, setRelatorioAberto] = useState(false);
  const relatorio = useMemo(() => getRelatorioPlano(aluno, planoAtual, db), [aluno, planoAtual, db]);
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
            {aluno.responsavelFisio && <Badge tone="accent">Fisio: {RESPONSAVEIS_FISIO.find((r) => r.id === aluno.responsavelFisio)?.label}</Badge>}
          </div>
        </div>
        <Button variant="secondary" icon={Edit2} onClick={onEdit}>Editar</Button>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 10, flexWrap: "wrap" }}>
          <h3 className="ss-display" style={{ fontSize: 14, fontWeight: 700, margin: 0 }}>Resumo do plano atual</h3>
          <Button variant="secondary" icon={FileText} onClick={() => setRelatorioAberto(true)} disabled={!planoAtual}>Gerar relatório do plano atual</Button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 8 }}>
          <Indicador label="Aulas previstas" valor={relatorio.resumo.previstas ?? 0} />
          <Indicador label="Reposições agendadas" valor={relatorio.contagens.reposicoes} />
          <Indicador label="Aguardando reposição" valor={relatorio.contagens.pendentesReposicao + relatorio.contagens.desmarquesUltimaHora} />
          <Indicador label="Aulas realizadas" valor={aulasRealizadas} />
          <Indicador label="Saldo do plano" valor={relatorio.contagens.aulasDisponiveis} />
        </div>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }} className="ss-grid-ficha">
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
          </div>
          {aluno.observacoes && (
            <div style={{ marginTop: 12, padding: 10, background: C.bg, borderRadius: 8, fontSize: 12.5, color: C.ink }}>{aluno.observacoes}</div>
          )}
        </Card>

        <Card>
          <h3 className="ss-display" style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Plano atual</h3>
          {!planoAtual ? <EmptyState text="Sem plano cadastrado." /> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 9, fontSize: 13 }}>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", background: C.bg, borderRadius: 8 }}>
                <span>{getNomePlano(planoAtual)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", background: C.bg, borderRadius: 8 }}>
                <span>{(planoAtual.horariosSemana || []).map((h) => `${DIAS_SEMANA_ABREV[h.diaSemana]} ${h.horario}`).join(", ")}</span>
              </div>
              <div className="ss-mono" style={{ fontSize: 11.5, color: C.inkSoft }}>
                {formatDateBR(planoAtual.dataInicio)} — {formatDateBR(planoAtual.dataFim)}
              </div>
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
      </div>

      <PlanosTab aluno={aluno} db={db} setDb={setDb} fisios={fisios} />

      {relatorioAberto && <RelatorioPlanoModal aluno={aluno} plano={planoAtual} db={db} onClose={() => setRelatorioAberto(false)} />}
    </div>
  );
}

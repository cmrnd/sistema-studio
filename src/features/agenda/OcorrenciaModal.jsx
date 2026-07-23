import { useState } from "react";
import { Check } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Modal, Field, Button, PresencaStatusBadge } from "../../components/ui";
import { AULA_STATUS } from "../../constants";
import { formatDateBR } from "../../utils/date";
import { podeGerarReposicao } from "../../utils/aulas";
import { AgendarReposicaoModal } from "../alunos/AgendarReposicaoModal";

// a Agenda cuida só do AGENDAMENTO da aula (agendar/remarcar/desmarcar/repor) — Presença,
// Falta e Desmarcou Última Hora são status de EXECUÇÃO da aula e só existem na tela
// Presenças (ver PresencasView.jsx). Desmarcar (seja o aluno ou o próprio Studio que
// cancelou) já É gerar uma reposição pendente — por isso "Desmarcou" e "Studio
// Desmarcou" foram unificados num único status "Reposição" (ver constants.js).
const STATUS_AGENDA = AULA_STATUS.filter((s) => ["pendente", "reposicao"].includes(s.id));

// modal da Agenda: editar o agendamento de uma aula específica (status de agendamento,
// profissional, observação) e, quando elegível, agendar sua reposição — toda aula já
// existe como registro real gerado a partir do plano (ver utils/aulas.js), então não
// existe mais um fluxo de "criar" ocorrência do zero por aqui.
export function OcorrenciaModal({ aula, fisios, db, onClose, onSalvar, onAgendarReposicao }) {
  const [status, setStatus] = useState(aula.status);
  const [profissionalId, setProfissionalId] = useState(aula.profissionalId || "");
  const [observacao, setObservacao] = useState(aula.observacao || "");
  const [reposicaoAberta, setReposicaoAberta] = useState(false);

  const ehReposicao = !!aula.origemAulaId;
  const elegivelReposicao = podeGerarReposicao(aula);
  // status já registrado pela tela Presenças (Presença/Falta/Desmarcou Última Hora) —
  // não é editável por aqui, só exibido como consulta (ver STATUS_AGENDA acima).
  const statusControladoPorPresencas = !STATUS_AGENDA.some((s) => s.id === aula.status);

  function salvar() {
    onSalvar({ profissionalId: profissionalId || null, observacao, status });
  }

  return (
    <Modal title={`${aula.alunoNome} · ${formatDateBR(aula.data)} ${aula.horario}`} onClose={onClose}>
      {ehReposicao && (
        <div style={{ padding: "10px 12px", background: C.bg, borderRadius: 10, marginBottom: 14, fontSize: 12.5, color: C.inkSoft }}>
          Reposição referente à aula de {formatDateBR(aula.origemData)}.
        </div>
      )}

      <Field label="Status do agendamento">
        {statusControladoPorPresencas ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <PresencaStatusBadge status={aula.status} options={AULA_STATUS} />
            <span style={{ fontSize: 11.5, color: C.inkSoft }}>Registrado na tela Presenças — não editável por aqui.</span>
          </div>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {STATUS_AGENDA.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatus(s.id)}
                style={{
                  padding: "7px 11px", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer",
                  border: `1px solid ${status === s.id ? s.color : C.border}`,
                  background: status === s.id ? s.bg : "#fff",
                  color: status === s.id ? s.color : C.ink,
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
      </Field>

      <Field label="Profissional responsável">
        <select className="ss-input" style={inputStyle} value={profissionalId} onChange={(e) => setProfissionalId(e.target.value)}>
          <option value="">Nenhum</option>
          {fisios.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
        </select>
      </Field>

      <Field label="Observações">
        <textarea
          className="ss-input" style={{ ...inputStyle, minHeight: 64, resize: "vertical" }}
          value={observacao} onChange={(e) => setObservacao(e.target.value)}
          placeholder="Motivo, combinado com o aluno, etc."
        />
      </Field>

      {!ehReposicao && (
        <div style={{ marginBottom: 14 }}>
          {aula.reposicaoId ? (
            <p style={{ fontSize: 12, color: C.accentDark, fontWeight: 600 }}>
              Reposição já agendada.
            </p>
          ) : elegivelReposicao ? (
            <Button variant="secondary" full onClick={() => setReposicaoAberta(true)}>Agendar reposição</Button>
          ) : null}
        </div>
      )}

      <div style={{ display: "flex", gap: 8 }}>
        <Button variant="secondary" onClick={onClose} full>Cancelar</Button>
        <Button onClick={salvar} icon={Check} full>Salvar</Button>
      </div>

      {reposicaoAberta && (
        <AgendarReposicaoModal
          aula={aula} fisios={fisios} db={db}
          onClose={() => setReposicaoAberta(false)}
          onSave={(payload) => { onAgendarReposicao(payload); setReposicaoAberta(false); }}
        />
      )}
    </Modal>
  );
}

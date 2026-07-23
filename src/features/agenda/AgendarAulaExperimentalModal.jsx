import { useState } from "react";
import { Check } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Modal, Field, Button } from "../../components/ui";
import { HORARIOS_TURNO } from "../../constants";
import { CAPACIDADE_MAXIMA_HORARIO, horarioLotadoData } from "../../utils/ocupacao";

// modal "Aula Experimental": agenda a data/horário da primeira aula de um aluno que
// ainda não tem plano — a única aula que pode ser criada manualmente na Agenda (ver
// utils/aulas.js:criarAulaExperimental). Mesmo padrão de escolha de data/horário do
// AgendarReposicaoModal, só que aqui não parte de nenhuma aula existente.
export function AgendarAulaExperimentalModal({ aluno, fisios, db, onClose, onSave }) {
  const [data, setData] = useState("");
  const [horario, setHorario] = useState("");
  const [profissionalId, setProfissionalId] = useState("");
  const [observacao, setObservacao] = useState("");

  const lotado = data && horario && horarioLotadoData(db, data, horario);
  const podeSalvar = data && horario && !lotado;

  function salvar() {
    if (!podeSalvar) return;
    onSave({ data, horario, profissionalId: profissionalId || undefined, observacao });
  }

  return (
    <Modal title={`Aula experimental · ${aluno.nome}`} onClose={onClose} width={480}>
      <div className="ss-grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
        <Field label="Data">
          <input type="date" className="ss-input" style={inputStyle} value={data} onChange={(e) => setData(e.target.value)} />
        </Field>
        <Field label="Horário">
          <select
            className="ss-input"
            style={{ ...inputStyle, borderColor: lotado ? C.danger : undefined }}
            value={horario}
            onChange={(e) => setHorario(e.target.value)}
          >
            <option value="">Selecionar...</option>
            <optgroup label="Manhã">
              {HORARIOS_TURNO.manha.map((h) => {
                const cheio = h !== horario && data && horarioLotadoData(db, data, h);
                return <option key={h} value={h} disabled={cheio}>{h}{cheio ? " (lotado)" : ""}</option>;
              })}
            </optgroup>
            <optgroup label="Tarde / Noite">
              {HORARIOS_TURNO.tarde.map((h) => {
                const cheio = h !== horario && data && horarioLotadoData(db, data, h);
                return <option key={h} value={h} disabled={cheio}>{h}{cheio ? " (lotado)" : ""}</option>;
              })}
            </optgroup>
          </select>
          {lotado && (
            <p style={{ fontSize: 11, color: C.danger, marginTop: 4 }}>
              Esse horário já está lotado ({CAPACIDADE_MAXIMA_HORARIO}/{CAPACIDADE_MAXIMA_HORARIO}) nessa data — escolha outro dia ou horário.
            </p>
          )}
        </Field>
      </div>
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
          placeholder="Combinado com o aluno, restrições, etc."
        />
      </Field>
      <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
        <Button variant="secondary" onClick={onClose} full>Cancelar</Button>
        <Button onClick={salvar} icon={Check} full disabled={!podeSalvar}>Salvar</Button>
      </div>
    </Modal>
  );
}

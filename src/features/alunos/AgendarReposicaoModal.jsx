import { useState } from "react";
import { Check } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Modal, Field, Button } from "../../components/ui";
import { HORARIOS_TURNO } from "../../constants";
import { formatDateBR } from "../../utils/date";
import { CAPACIDADE_MAXIMA_HORARIO, horarioLotadoData } from "../../utils/ocupacao";

// modal "Agendar reposição": pedida a partir de uma aula desmarcada específica (`aula`) no
// Histórico de Aulas — sempre vinculada a essa origem (ver utils/aulas.js:criarReposicao),
// nunca uma reposição solta. Mesmo padrão de escolha de nova data/horário já usado no
// fluxo de reposição da Agenda (ver OcorrenciaModal.jsx).
export function AgendarReposicaoModal({ aula, fisios, db, onClose, onSave }) {
  const [novaData, setNovaData] = useState("");
  const [novoHorario, setNovoHorario] = useState("");
  const [profissionalId, setProfissionalId] = useState(aula.profissionalId || "");
  const [observacao, setObservacao] = useState("");

  const lotado = novaData && novoHorario && horarioLotadoData(db, novaData, novoHorario);
  const podeSalvar = novaData && novoHorario && !lotado;

  function salvar() {
    if (!podeSalvar) return;
    onSave({ novaData, novoHorario, profissionalId: profissionalId || undefined, observacao });
  }

  return (
    <Modal title={`Agendar reposição · aula de ${formatDateBR(aula.data)}`} onClose={onClose} width={480}>
      <div className="ss-grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
        <Field label="Nova data">
          <input type="date" className="ss-input" style={inputStyle} value={novaData} onChange={(e) => setNovaData(e.target.value)} />
        </Field>
        <Field label="Novo horário">
          <select
            className="ss-input"
            style={{ ...inputStyle, borderColor: lotado ? C.danger : undefined }}
            value={novoHorario}
            onChange={(e) => setNovoHorario(e.target.value)}
          >
            <option value="">Selecionar...</option>
            <optgroup label="Manhã">
              {HORARIOS_TURNO.manha.map((h) => {
                const cheio = h !== novoHorario && novaData && horarioLotadoData(db, novaData, h);
                return <option key={h} value={h} disabled={cheio}>{h}{cheio ? " (lotado)" : ""}</option>;
              })}
            </optgroup>
            <optgroup label="Tarde / Noite">
              {HORARIOS_TURNO.tarde.map((h) => {
                const cheio = h !== novoHorario && novaData && horarioLotadoData(db, novaData, h);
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
          placeholder="Observações sobre a reposição, se necessário."
        />
      </Field>
      <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
        <Button variant="secondary" onClick={onClose} full>Cancelar</Button>
        <Button onClick={salvar} icon={Check} full disabled={!podeSalvar}>Salvar</Button>
      </div>
    </Modal>
  );
}

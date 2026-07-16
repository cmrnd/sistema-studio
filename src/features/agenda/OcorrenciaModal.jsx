import { useState } from "react";
import { Check } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Modal, Field, Button } from "../../components/ui";
import { formatDateBR } from "../../utils/date";

// modal da Agenda: registrar OU editar um desmarque/reposição de uma aula fixa.
// em modo de edição (quando `initial` é passado), aluno/horário ficam fixos —
// só dá pra mudar o tipo, a nova data/horário e as observações. `preSelecionado`
// é usado ao clicar direto num bloco da timeline: só define o valor inicial do
// aluno/horário no modo de registro, o dropdown continua editável.
export function OcorrenciaModal({ data, alunosOpcoes, initial, preSelecionado, onClose, onSave }) {
  const isEdicao = !!initial;
  const [alunoId, setAlunoId] = useState(initial?.alunoId ?? preSelecionado?.alunoId ?? alunosOpcoes[0]?.alunoId ?? "");
  const [horario, setHorario] = useState(initial?.horario ?? preSelecionado?.horario ?? alunosOpcoes[0]?.horario ?? "");
  const [tipo, setTipo] = useState(initial?.tipo ?? "desmarcada");
  const [novaData, setNovaData] = useState(initial?.novaData ?? "");
  const [novoHorario, setNovoHorario] = useState(initial?.novoHorario ?? "");
  const [obs, setObs] = useState(initial?.obs ?? "");

  const itemSelecionado = isEdicao
    ? { alunoId, horario }
    : alunosOpcoes.find((o) => o.alunoId === alunoId && o.horario === horario);

  function salvar() {
    if (!itemSelecionado) return;
    onSave({
      key: isEdicao ? initial.exceptionKey : `${data}_${alunoId}_${horario}`,
      alunoId, tipo, obs,
      novaData: tipo === "reposicao" ? novaData : undefined,
      novoHorario: tipo === "reposicao" ? novoHorario : undefined,
    });
  }

  return (
    <Modal title={`${isEdicao ? "Editar" : "Registrar"} ocorrência · ${formatDateBR(data)}`} onClose={onClose}>
      <Field label="Aluno / horário">
        {isEdicao ? (
          <div style={{ ...inputStyle, background: C.bg, color: C.inkSoft }}>{initial.alunoNome} — {initial.horario}</div>
        ) : (
          <select className="ss-input" style={inputStyle} value={`${alunoId}|${horario}`} onChange={(e) => { const [a, h] = e.target.value.split("|"); setAlunoId(a); setHorario(h); }}>
            {alunosOpcoes.map((o) => (
              <option key={o.key} value={`${o.alunoId}|${o.horario}`}>{o.alunoNome} — {o.horario}</option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Tipo de ocorrência">
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" onClick={() => setTipo("desmarcada")} style={{ flex: 1, padding: "9px", borderRadius: 8, border: `1px solid ${tipo === "desmarcada" ? C.danger : C.border}`, background: tipo === "desmarcada" ? C.dangerSoft : "#fff", color: tipo === "desmarcada" ? C.danger : C.ink, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Desmarcar</button>
          <button type="button" onClick={() => setTipo("reposicao")} style={{ flex: 1, padding: "9px", borderRadius: 8, border: `1px solid ${tipo === "reposicao" ? C.accent : C.border}`, background: tipo === "reposicao" ? C.accentSoft : "#fff", color: tipo === "reposicao" ? C.accentDark : C.ink, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Repor em outra data</button>
        </div>
      </Field>
      {tipo === "reposicao" && (
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}>
            <Field label="Nova data">
              <input type="date" className="ss-input" style={inputStyle} value={novaData} onChange={(e) => setNovaData(e.target.value)} />
            </Field>
          </div>
          <div style={{ flex: 1 }}>
            <Field label="Novo horário">
              <input type="time" className="ss-input" style={inputStyle} value={novoHorario} onChange={(e) => setNovoHorario(e.target.value)} />
            </Field>
          </div>
        </div>
      )}
      <Field label="Observações">
        <textarea className="ss-input" style={{ ...inputStyle, minHeight: 64, resize: "vertical" }} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Motivo, combinado com o aluno, etc." />
      </Field>
      <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
        <Button variant="secondary" onClick={onClose} full>Cancelar</Button>
        <Button onClick={salvar} icon={Check} full disabled={tipo === "reposicao" && (!novaData || !novoHorario)}>Salvar</Button>
      </div>
    </Modal>
  );
}

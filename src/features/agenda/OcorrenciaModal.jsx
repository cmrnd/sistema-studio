import { useState } from "react";
import { Check } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Modal, Field, Button } from "../../components/ui";
import { HORARIOS_TURNO, PRESENCA_STATUS } from "../../constants";
import { formatDateBR } from "../../utils/date";
import { CAPACIDADE_MAXIMA_HORARIO, horarioLotadoData } from "../../utils/ocupacao";

// as duas únicas opções que a Agenda decide (e sincroniza automaticamente pra
// tela Presenças) — usa os mesmos ids/cores de PRESENCA_STATUS, nunca duplicados.
const OPCOES_MOTIVO_DESMARQUE = [
  { id: "desmarcou", label: "Aluno desmarcou" },
  { id: "studio_desmarcou", label: "Studio desmarcou" },
];

// modal da Agenda: registrar OU editar um desmarque/reposição de uma aula fixa.
// em modo de edição (quando `initial` é passado), aluno/horário ficam fixos —
// só dá pra mudar o tipo, a nova data/horário e as observações. `preSelecionado`
// é usado ao clicar direto num bloco da timeline: só define o valor inicial do
// aluno/horário no modo de registro, o dropdown continua editável.
export function OcorrenciaModal({ data, alunosOpcoes, initial, preSelecionado, fisios, db, onClose, onSave, onLimparPresenca }) {
  const isEdicao = !!initial;
  // regra de negócio (reposição): uma aula de reposição não pode gerar outra
  // reposição — cada aula original só pode ser reagendada uma vez. `origemReposicao`
  // vem marcado na exceção assim que ela vira reposição pela primeira vez (ver
  // AgendaView.salvarOcorrencia) e nunca é desfeito, mesmo que depois seja
  // desmarcada — essa trava vale tanto editando pelo bloco de destino (reposição)
  // quanto pela própria aula original (que continua "desmarcada" na sua data).
  const bloqueiaPorOrigemReposicao = !!initial?.origemReposicao;
  const [alunoId, setAlunoId] = useState(initial?.alunoId ?? preSelecionado?.alunoId ?? alunosOpcoes[0]?.alunoId ?? "");
  const [horario, setHorario] = useState(initial?.horario ?? preSelecionado?.horario ?? alunosOpcoes[0]?.horario ?? "");
  const [tipo, setTipo] = useState(initial?.tipo ?? "desmarcada");
  const [motivoDesmarque, setMotivoDesmarque] = useState(initial?.motivoDesmarque ?? "desmarcou");
  const [novaData, setNovaData] = useState(initial?.novaData ?? "");
  const [novoHorario, setNovoHorario] = useState(initial?.novoHorario ?? "");
  const [obs, setObs] = useState(initial?.obs ?? "");
  const [obsReposicao, setObsReposicao] = useState(initial?.obsReposicao ?? "");
  const [fisioterapeutaId, setFisioterapeutaId] = useState(
    initial?.fisioterapeutaId ?? preSelecionado?.responsavelFisioPadrao ?? alunosOpcoes[0]?.responsavelFisioPadrao ?? ""
  );

  const itemSelecionado = isEdicao
    ? { alunoId, horario, key: initial.key }
    : alunosOpcoes.find((o) => o.alunoId === alunoId && o.horario === horario);

  // regra de negócio (Presenças é a fonte única da verdade): uma aula já marcada
  // como Presença na tela Presenças é considerada concluída — não dá pra desmarcar
  // nem criar reposição a partir dela por aqui. A única forma de mudar isso é a
  // exceção administrativa abaixo (Remover presença), nunca o fluxo normal.
  const presencaStatusAtual = isEdicao ? initial?.presencaStatus : itemSelecionado?.presencaStatus;
  const bloqueiaPorPresenca = presencaStatusAtual === "presenca";
  const bloqueiaReposicao = bloqueiaPorOrigemReposicao || bloqueiaPorPresenca;

  // regra global de capacidade máxima (ver utils/ocupacao.js): nenhum horário pode
  // passar de CAPACIDADE_MAXIMA_HORARIO alunos, então uma reposição não pode
  // aterrissar num horário que já esteja lotado naquela data específica.
  const novoHorarioLotado = tipo === "reposicao" && novaData && novoHorario && horarioLotadoData(db, novaData, novoHorario, initial?.exceptionKey);

  function salvar() {
    if (!itemSelecionado) return;
    onSave({
      key: isEdicao ? initial.exceptionKey : `${data}_${alunoId}_${horario}`,
      alunoId, horario, tipo, obs, obsReposicao, fisioterapeutaId: fisioterapeutaId || undefined, motivoDesmarque,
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

      {bloqueiaPorPresenca ? (
        <>
          <div style={{ padding: "12px 14px", background: C.bg, borderRadius: 10, marginBottom: 14 }}>
            <p style={{ fontSize: 12.5, color: C.ink, margin: 0, fontWeight: 600 }}>Presença já registrada</p>
            <p style={{ fontSize: 12, color: C.inkSoft, margin: "6px 0 0" }}>
              Essa aula foi marcada como Presença na tela Presenças e está considerada concluída — não é possível desmarcar nem criar reposição a partir dela por aqui.
            </p>
          </div>
          <button
            type="button"
            onClick={() => itemSelecionado?.key && onLimparPresenca?.(itemSelecionado.key)}
            style={{ width: "100%", padding: "9px", borderRadius: 8, border: `1px solid ${C.border}`, background: "#fff", color: C.inkSoft, fontSize: 12.5, fontWeight: 600, cursor: "pointer", marginBottom: 6 }}
          >
            Remover presença (exceção administrativa)
          </button>
          <p style={{ fontSize: 11, color: C.inkSoft, marginBottom: 14 }}>
            Use apenas em situações excepcionais (ex.: imprevisto grave do aluno mesmo após o comparecimento). Isso libera novamente desmarcar ou reagendar essa aula.
          </p>
          <Button variant="secondary" onClick={onClose} full>Fechar</Button>
        </>
      ) : (
        <>
          <Field label="Tipo de ocorrência">
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={() => setTipo("desmarcada")} style={{ flex: 1, padding: "9px", borderRadius: 8, border: `1px solid ${tipo === "desmarcada" ? C.danger : C.border}`, background: tipo === "desmarcada" ? C.dangerSoft : "#fff", color: tipo === "desmarcada" ? C.danger : C.ink, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Desmarcar</button>
              <button
                type="button"
                onClick={() => !bloqueiaReposicao && setTipo("reposicao")}
                disabled={bloqueiaReposicao}
                title={bloqueiaReposicao ? "Esta aula já é uma reposição e não pode ser reagendada novamente." : undefined}
                style={{
                  flex: 1, padding: "9px", borderRadius: 8, fontSize: 13, fontWeight: 600,
                  border: `1px solid ${bloqueiaReposicao ? C.border : tipo === "reposicao" ? C.accent : C.border}`,
                  background: bloqueiaReposicao ? C.borderSoft : tipo === "reposicao" ? C.accentSoft : "#fff",
                  color: bloqueiaReposicao ? C.inkSoft : tipo === "reposicao" ? C.accentDark : C.ink,
                  cursor: bloqueiaReposicao ? "not-allowed" : "pointer", opacity: bloqueiaReposicao ? 0.7 : 1,
                }}
              >
                Reposição
              </button>
            </div>
            {bloqueiaPorOrigemReposicao && (
              <p style={{ fontSize: 11.5, color: C.inkSoft, marginTop: 6 }}>
                Esta aula já é uma reposição e não pode ser reagendada novamente — só é possível desmarcá-la (aula perdida).
              </p>
            )}
          </Field>
          {tipo === "desmarcada" ? (
            <Field label="Quem desmarcou?">
              <div style={{ display: "flex", gap: 8 }}>
                {OPCOES_MOTIVO_DESMARQUE.map((o) => {
                  const cfg = PRESENCA_STATUS.find((s) => s.id === o.id);
                  const ativo = motivoDesmarque === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setMotivoDesmarque(o.id)}
                      style={{
                        flex: 1, padding: "9px", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer",
                        border: `1px solid ${ativo ? cfg.color : C.border}`,
                        background: ativo ? cfg.bg : "#fff",
                        color: ativo ? cfg.color : C.ink,
                      }}
                    >
                      {o.label}
                    </button>
                  );
                })}
              </div>
              <p style={{ fontSize: 11.5, color: C.inkSoft, marginTop: 6 }}>
                Esse status é sincronizado automaticamente pra tela Presenças — não precisa registrar de novo por lá.
              </p>
            </Field>
          ) : (
            // "Quem desmarcou?" pertence só ao momento em que a aula original é
            // desmarcada — a reposição não repete essa pergunta, só mostra o que já
            // foi registrado, como consulta (sem edição aqui).
            <div style={{ padding: "12px 14px", background: C.bg, borderRadius: 10, marginBottom: 14 }}>
              <p style={{ fontSize: 12.5, fontWeight: 600, color: C.ink, margin: 0 }}>
                Reposição da aula de {formatDateBR(data)}
              </p>
              <p style={{ fontSize: 12, color: C.inkSoft, margin: "6px 0 0" }}>
                Cancelamento: {OPCOES_MOTIVO_DESMARQUE.find((o) => o.id === motivoDesmarque)?.label}
                {obs && <> · Motivo: {obs}</>}
              </p>
            </div>
          )}
          {tipo === "reposicao" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
              <Field label="Nova data">
                <input type="date" className="ss-input" style={inputStyle} value={novaData} disabled={bloqueiaReposicao} onChange={(e) => setNovaData(e.target.value)} />
              </Field>
              <Field label="Novo horário">
                <select
                  className="ss-input"
                  style={{ ...inputStyle, borderColor: novoHorarioLotado ? C.danger : undefined }}
                  value={novoHorario}
                  disabled={bloqueiaReposicao}
                  onChange={(e) => setNovoHorario(e.target.value)}
                >
                  <option value="">Selecionar...</option>
                  {novoHorario && !HORARIOS_TURNO.manha.includes(novoHorario) && !HORARIOS_TURNO.tarde.includes(novoHorario) && (
                    <option value={novoHorario}>{novoHorario}</option>
                  )}
                  <optgroup label="Manhã">
                    {HORARIOS_TURNO.manha.map((h) => {
                      const cheio = h !== novoHorario && novaData && horarioLotadoData(db, novaData, h, initial?.exceptionKey);
                      return <option key={h} value={h} disabled={cheio}>{h}{cheio ? " (lotado)" : ""}</option>;
                    })}
                  </optgroup>
                  <optgroup label="Tarde / Noite">
                    {HORARIOS_TURNO.tarde.map((h) => {
                      const cheio = h !== novoHorario && novaData && horarioLotadoData(db, novaData, h, initial?.exceptionKey);
                      return <option key={h} value={h} disabled={cheio}>{h}{cheio ? " (lotado)" : ""}</option>;
                    })}
                  </optgroup>
                </select>
                {novoHorarioLotado && (
                  <p style={{ fontSize: 11, color: C.danger, marginTop: 4 }}>
                    Esse horário já está lotado ({CAPACIDADE_MAXIMA_HORARIO}/{CAPACIDADE_MAXIMA_HORARIO}) nessa data — escolha outro dia ou horário.
                  </p>
                )}
              </Field>
            </div>
          )}
          <Field label="Fisioterapeuta responsável">
            <select className="ss-input" style={inputStyle} value={fisioterapeutaId} onChange={(e) => setFisioterapeutaId(e.target.value)}>
              <option value="">Nenhum</option>
              {fisios.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
            </select>
          </Field>
          <Field label="Observações">
            {tipo === "reposicao" ? (
              <textarea
                className="ss-input" style={{ ...inputStyle, minHeight: 64, resize: "vertical" }}
                value={obsReposicao} onChange={(e) => setObsReposicao(e.target.value)}
                placeholder="Observações sobre a reposição, se necessário."
              />
            ) : (
              <textarea
                className="ss-input" style={{ ...inputStyle, minHeight: 64, resize: "vertical" }}
                value={obs} onChange={(e) => setObs(e.target.value)}
                placeholder="Motivo, combinado com o aluno, etc."
              />
            )}
          </Field>
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
            <Button variant="secondary" onClick={onClose} full>Cancelar</Button>
            <Button onClick={salvar} icon={Check} full disabled={tipo === "reposicao" && (!novaData || !novoHorario || novoHorarioLotado)}>Salvar</Button>
          </div>
        </>
      )}
    </Modal>
  );
}
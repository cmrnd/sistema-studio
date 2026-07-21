import { useState } from "react";
import { Check } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Modal, Field, Button, SearchSelect } from "../../components/ui";
import { HORARIOS_TURNO, PRESENCA_STATUS } from "../../constants";
import { formatDateBR } from "../../utils/date";
import { uid } from "../../utils/id";
import { CAPACIDADE_MAXIMA_HORARIO, horarioLotadoData } from "../../utils/ocupacao";

// as duas únicas opções que a Agenda decide (e sincroniza automaticamente pra
// tela Presenças) — usa os mesmos ids/cores de PRESENCA_STATUS, nunca duplicados.
const OPCOES_MOTIVO_DESMARQUE = [
  { id: "desmarcou", label: "Aluno desmarcou" },
  { id: "studio_desmarcou", label: "Studio desmarcou" },
];

// modal da Agenda: registrar OU editar um desmarque/reposição. "Desmarcar" continua
// ligado a uma aula fixa que ocorre no dia selecionado (`aulasFixasDoDia`); já
// "Reposição" é uma ação independente — qualquer aluno com créditos disponíveis
// pode agendar em qualquer data/horário livre, sem depender de ter aula hoje (ver
// utils/ocorrencias.js). Em modo de edição (`initial` passado), aluno/tipo ficam
// fixos — só dá pra mudar a nova data/horário e as observações. `preSelecionado`
// é usado ao clicar direto num bloco da timeline: só define o valor inicial do
// aluno/horário no modo de registro, a busca continua editável.
export function OcorrenciaModal({ data, aulasFixasDoDia, initial, preSelecionado, fisios, db, onClose, onSave, onLimparPresenca }) {
  const isEdicao = !!initial;
  const isAvulsa = isEdicao ? !!initial.avulsa : true; // reposição criada aqui é sempre avulsa
  // regra de negócio (reposição): uma aula de reposição vinda de uma aula fixa
  // não pode gerar outra reposição — cada aula original só pode ser reagendada
  // uma vez. `origemReposicao` vem marcado na exceção assim que ela vira
  // reposição pela primeira vez (ver utils/ocorrencias.js) e nunca é desfeito,
  // mesmo que depois seja desmarcada — essa trava vale tanto editando pelo bloco
  // de destino (reposição) quanto pela própria aula original (que continua
  // "desmarcada" na sua data).
  const bloqueiaPorOrigemReposicao = !!initial?.origemReposicao;

  const [alunoId, setAlunoId] = useState(initial?.alunoId ?? preSelecionado?.alunoId ?? "");
  // desambiguação de horário (só quando o aluno tem >1 aula fixa hoje) — guarda
  // junto o alunoId a que se refere, pra "esquecer" a escolha sem precisar de
  // efeito quando o aluno selecionado muda (ver `horarioManual` derivado abaixo).
  const [horarioManualState, setHorarioManualState] = useState({ alunoId: "", horario: "" });
  const horarioManual = horarioManualState.alunoId === alunoId ? horarioManualState.horario : "";
  function setHorarioManual(horario) { setHorarioManualState({ alunoId, horario }); }
  const [tipo, setTipo] = useState(initial?.tipo ?? "desmarcada");
  const [motivoDesmarque, setMotivoDesmarque] = useState(initial?.motivoDesmarque ?? "desmarcou");
  const [novaData, setNovaData] = useState(initial?.novaData ?? "");
  const [novoHorario, setNovoHorario] = useState(initial?.novoHorario ?? "");
  const [obs, setObs] = useState(initial?.obs ?? "");
  const [obsReposicao, setObsReposicao] = useState(initial?.obsReposicao ?? "");
  const [fisioterapeutaId, setFisioterapeutaId] = useState(
    initial?.fisioterapeutaId ?? preSelecionado?.responsavelFisioPadrao ?? ""
  );

  const alunoSelecionado = db.alunos.find((a) => a.id === alunoId);
  const alunosAtivos = db.alunos.filter((a) => a.status === "ativo");
  // busca de aluno: "Desmarcar" mostra qualquer aluno cadastrado (facilita achar
  // quem procura); "Reposição" só mostra quem tem crédito disponível.
  const candidatosBusca = tipo === "reposicao"
    ? alunosAtivos.filter((a) => (a.reposicoesDisponiveis || 0) > 0)
    : alunosAtivos;

  // aulas fixas desse aluno no dia selecionado — usadas só pra resolver/
  // desambiguar o horário do fluxo de Desmarcar.
  const aulasHojeDoAluno = aulasFixasDoDia.filter((a) => a.alunoId === alunoId);
  const horarioDesmarcar = aulasHojeDoAluno.length === 1 ? aulasHojeDoAluno[0].horario : horarioManual;
  const itemDesmarcar = aulasHojeDoAluno.find((a) => a.horario === horarioDesmarcar) || null;

  const semAulaHoje = !isEdicao && !!alunoId && aulasHojeDoAluno.length === 0;
  const semCredito = !isEdicao && !!alunoId && (alunoSelecionado?.reposicoesDisponiveis || 0) <= 0;
  const desmarcarDesabilitado = semAulaHoje;
  const reposicaoDesabilitada = isEdicao ? bloqueiaPorOrigemReposicao : semCredito;

  // regra de negócio (Presenças é a fonte única da verdade): uma aula já marcada
  // como Presença na tela Presenças é considerada concluída — não dá pra
  // desmarcar a partir dela por aqui. Só se aplica ao alvo do Desmarcar (uma
  // reposição avulsa nova nunca tem presença prévia, por não ter aula de origem).
  const presencaAlvo = tipo === "desmarcada"
    ? (isEdicao ? initial?.presencaStatus : itemDesmarcar?.presencaStatus)
    : (isEdicao ? initial?.presencaStatus : null);
  const bloqueiaPorPresenca = presencaAlvo === "presenca";

  // regra global de capacidade máxima (ver utils/ocupacao.js): nenhum horário pode
  // passar de CAPACIDADE_MAXIMA_HORARIO alunos, então uma reposição não pode
  // aterrissar num horário que já esteja lotado naquela data específica.
  const novoHorarioLotado = tipo === "reposicao" && novaData && novoHorario && horarioLotadoData(db, novaData, novoHorario, initial?.exceptionKey);

  function salvar() {
    if (isEdicao) {
      onSave({
        key: initial.exceptionKey, avulsa: isAvulsa, alunoId: initial.alunoId, horario: initial.horario,
        tipo, obs, obsReposicao, fisioterapeutaId: fisioterapeutaId || undefined, motivoDesmarque,
        novaData: tipo === "reposicao" ? novaData : undefined,
        novoHorario: tipo === "reposicao" ? novoHorario : undefined,
      });
      return;
    }
    if (tipo === "reposicao") {
      if (!alunoId || semCredito || !novaData || !novoHorario || novoHorarioLotado) return;
      onSave({
        key: uid(`reposicao_${alunoId}`), avulsa: true, alunoId, horario: undefined,
        tipo: "reposicao", obs: "", obsReposicao, fisioterapeutaId: fisioterapeutaId || undefined,
        motivoDesmarque: undefined, novaData, novoHorario,
      });
      return;
    }
    if (!itemDesmarcar) return;
    onSave({
      // usa a chave/horário de origem que getAulasDoDia já devolve — nunca o
      // horário exibido (`horarioDesmarcar`), que pode ser diferente do
      // original quando a aula já foi movida no dia via drag-and-drop
      // ("horario_alterado", ver utils/ocorrencias.js). Usar o exibido criaria
      // uma exceção duplicada em vez de substituir a de horário alterado.
      key: itemDesmarcar.exceptionKey, avulsa: false, alunoId, horario: itemDesmarcar.horarioOriginal,
      tipo: "desmarcada", obs, obsReposicao, fisioterapeutaId: fisioterapeutaId || undefined, motivoDesmarque,
      novaData: undefined, novoHorario: undefined,
    });
  }

  return (
    <Modal title={`${isEdicao ? "Editar" : "Registrar"} ocorrência · ${formatDateBR(data)}`} onClose={onClose}>
      <Field label="Aluno">
        {isEdicao ? (
          <div style={{ ...inputStyle, background: C.bg, color: C.inkSoft }}>
            {initial.alunoNome}{isAvulsa ? ` — reposição avulsa` : ` — ${initial.horario}`}
          </div>
        ) : (
          <SearchSelect
            value={alunoId}
            selectedLabel={alunoSelecionado?.nome}
            onChange={setAlunoId}
            options={candidatosBusca.map((a) => ({
              value: a.id, label: a.nome,
              hint: tipo === "reposicao" ? `${a.reposicoesDisponiveis || 0} crédito(s)` : undefined,
            }))}
            placeholder="Buscar aluno pelo nome..."
            emptyText={tipo === "reposicao" ? "Nenhum aluno com reposições disponíveis." : "Nenhum aluno encontrado."}
          />
        )}
      </Field>

      {!isEdicao && tipo === "desmarcada" && aulasHojeDoAluno.length > 1 && (
        <Field label="Horário">
          <div style={{ display: "flex", gap: 8 }}>
            {aulasHojeDoAluno.map((a) => (
              <button
                key={a.horario}
                type="button"
                onClick={() => setHorarioManual(a.horario)}
                style={{
                  flex: 1, padding: "9px", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer",
                  border: `1px solid ${horarioDesmarcar === a.horario ? C.accent : C.border}`,
                  background: horarioDesmarcar === a.horario ? C.accentSoft : "#fff",
                  color: horarioDesmarcar === a.horario ? C.accentDark : C.ink,
                }}
              >
                {a.horario}
              </button>
            ))}
          </div>
        </Field>
      )}

      {!isEdicao && (
        <Field label="Tipo de ocorrência">
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={() => !desmarcarDesabilitado && setTipo("desmarcada")}
              disabled={desmarcarDesabilitado}
              title={desmarcarDesabilitado ? "Este aluno não possui aula fixa neste dia — nada para desmarcar." : undefined}
              style={{
                flex: 1, padding: "9px", borderRadius: 8, fontSize: 13, fontWeight: 600,
                border: `1px solid ${desmarcarDesabilitado ? C.border : tipo === "desmarcada" ? C.danger : C.border}`,
                background: desmarcarDesabilitado ? C.borderSoft : tipo === "desmarcada" ? C.dangerSoft : "#fff",
                color: desmarcarDesabilitado ? C.inkSoft : tipo === "desmarcada" ? C.danger : C.ink,
                cursor: desmarcarDesabilitado ? "not-allowed" : "pointer", opacity: desmarcarDesabilitado ? 0.7 : 1,
              }}
            >
              Desmarcar
            </button>
            <button
              type="button"
              onClick={() => !reposicaoDesabilitada && setTipo("reposicao")}
              disabled={reposicaoDesabilitada}
              title={reposicaoDesabilitada ? "Este aluno não possui reposições disponíveis." : undefined}
              style={{
                flex: 1, padding: "9px", borderRadius: 8, fontSize: 13, fontWeight: 600,
                border: `1px solid ${reposicaoDesabilitada ? C.border : tipo === "reposicao" ? C.accent : C.border}`,
                background: reposicaoDesabilitada ? C.borderSoft : tipo === "reposicao" ? C.accentSoft : "#fff",
                color: reposicaoDesabilitada ? C.inkSoft : tipo === "reposicao" ? C.accentDark : C.ink,
                cursor: reposicaoDesabilitada ? "not-allowed" : "pointer", opacity: reposicaoDesabilitada ? 0.7 : 1,
              }}
            >
              Reposição
            </button>
          </div>
        </Field>
      )}
      {isEdicao && !isAvulsa && (
        <Field label="Tipo de ocorrência">
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" onClick={() => setTipo("desmarcada")} style={{ flex: 1, padding: "9px", borderRadius: 8, border: `1px solid ${tipo === "desmarcada" ? C.danger : C.border}`, background: tipo === "desmarcada" ? C.dangerSoft : "#fff", color: tipo === "desmarcada" ? C.danger : C.ink, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Desmarcar</button>
            <button
              type="button"
              onClick={() => !bloqueiaPorOrigemReposicao && setTipo("reposicao")}
              disabled={bloqueiaPorOrigemReposicao}
              title={bloqueiaPorOrigemReposicao ? "Esta aula já é uma reposição e não pode ser reagendada novamente." : undefined}
              style={{
                flex: 1, padding: "9px", borderRadius: 8, fontSize: 13, fontWeight: 600,
                border: `1px solid ${bloqueiaPorOrigemReposicao ? C.border : tipo === "reposicao" ? C.accent : C.border}`,
                background: bloqueiaPorOrigemReposicao ? C.borderSoft : tipo === "reposicao" ? C.accentSoft : "#fff",
                color: bloqueiaPorOrigemReposicao ? C.inkSoft : tipo === "reposicao" ? C.accentDark : C.ink,
                cursor: bloqueiaPorOrigemReposicao ? "not-allowed" : "pointer", opacity: bloqueiaPorOrigemReposicao ? 0.7 : 1,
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
      )}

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
            onClick={() => (isEdicao ? initial?.key : itemDesmarcar?.key) && onLimparPresenca?.(isEdicao ? initial.key : itemDesmarcar.key)}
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
          ) : isAvulsa ? (
            <div style={{ padding: "12px 14px", background: C.bg, borderRadius: 10, marginBottom: 14 }}>
              <p style={{ fontSize: 12.5, fontWeight: 600, color: C.ink, margin: 0 }}>Reposição avulsa</p>
              <p style={{ fontSize: 12, color: C.inkSoft, margin: "6px 0 0" }}>
                Consome 1 crédito de reposição de {alunoSelecionado?.nome || initial?.alunoNome}
                {" "}(saldo atual: {alunoSelecionado?.reposicoesDisponiveis ?? "—"}).
              </p>
            </div>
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
            <div className="ss-grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
              <Field label="Nova data">
                <input type="date" className="ss-input" style={inputStyle} value={novaData} disabled={!isAvulsa && bloqueiaPorOrigemReposicao} onChange={(e) => setNovaData(e.target.value)} />
              </Field>
              <Field label="Novo horário">
                <select
                  className="ss-input"
                  style={{ ...inputStyle, borderColor: novoHorarioLotado ? C.danger : undefined }}
                  value={novoHorario}
                  disabled={!isAvulsa && bloqueiaPorOrigemReposicao}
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
            <Button
              onClick={salvar}
              icon={Check}
              full
              disabled={
                isEdicao
                  ? (tipo === "reposicao" && (!novaData || !novoHorario || novoHorarioLotado))
                  : tipo === "reposicao"
                    ? (!alunoId || semCredito || !novaData || !novoHorario || novoHorarioLotado)
                    : (!alunoId || !itemDesmarcar)
              }
            >
              Salvar
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
}

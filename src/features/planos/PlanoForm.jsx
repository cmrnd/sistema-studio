import { useState } from "react";
import { FileText, Copy, Check } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Modal, Field, Button } from "../../components/ui";
import { DIAS_SEMANA, DIAS_SEMANA_ABREV, HORARIOS_OFICIAIS, TIPOS_PLANO, FREQUENCIA_SEMANAL } from "../../constants";
import { toISO } from "../../utils/date";
import { uid } from "../../utils/id";
import { horarioPlanoLotado } from "../../utils/ocupacao";
import { calcularDataFimPlano, getStatusPlanoExibicao } from "../../utils/planos";
import { gerarTextoPlano } from "./gerarTextoPlano";

// modal "Novo plano": tipo de plano (com data de término sugerida automaticamente),
// frequência, dias da semana com um horário próprio cada, profissional padrão e valor —
// ao salvar, essas escolhas são a fonte usada pra gerar automaticamente todas as aulas
// previstas do período (ver utils/aulas.js:gerarAulasPlano). `alunoFixo` é passado
// quando o formulário é aberto de dentro da Ficha do Aluno (aba Planos): o aluno já
// vem definido e o campo de seleção não aparece.
export function PlanoForm({ alunos, planos, fisios, alunoFixo, onClose, onSave }) {
  const [alunoId, setAlunoId] = useState(alunoFixo?.id || alunos[0]?.id || "");
  const [tipoPlano, setTipoPlano] = useState(TIPOS_PLANO[0].id);
  const [dataInicio, setDataInicioState] = useState(toISO(new Date()));
  const [dataFim, setDataFim] = useState(calcularDataFimPlano(TIPOS_PLANO[0].id, toISO(new Date())));
  const [frequenciaSemanal, setFrequenciaSemanal] = useState(FREQUENCIA_SEMANAL[0].id);
  const [horariosSemana, setHorariosSemana] = useState([]);
  const [profissionalPadraoId, setProfissionalPadraoId] = useState("");
  const [valorMensal, setValorMensal] = useState(280);
  const [textoGerado, setTextoGerado] = useState(null);
  const [copiado, setCopiado] = useState(false);

  const aluno = alunoFixo || alunos.find((a) => a.id === alunoId);

  // o Studio trabalha só com uma modalidade (Pilates) — não faz sentido um aluno ter mais
  // de um plano ativo ao mesmo tempo, então bloqueia a criação enquanto já existir um
  // (ver utils/planos.js:getStatusPlanoExibicao); cancelar o plano atual continua sendo
  // uma ação da aba Planos, não daqui.
  const hojeISO = toISO(new Date());
  const jaTemPlanoAtivo = planos.some((p) => p.alunoId === alunoId && getStatusPlanoExibicao(p, hojeISO) === "ativo");

  // tipo de plano define a duração (ver utils/planos.js:calcularDataFimPlano) — muda a
  // sugestão de término automaticamente; "personalizado" não sugere nada, fica por
  // conta do preenchimento manual. Em ambos os casos o campo continua editável.
  function mudarTipoPlano(tipo) {
    setTipoPlano(tipo);
    const sugestao = calcularDataFimPlano(tipo, dataInicio);
    if (sugestao) setDataFim(sugestao);
  }
  function mudarDataInicio(valor) {
    setDataInicioState(valor);
    const sugestao = calcularDataFimPlano(tipoPlano, valor);
    if (sugestao) setDataFim(sugestao);
  }

  function alternarDia(dia) {
    setHorariosSemana((prev) => {
      if (prev.some((h) => h.diaSemana === dia)) return prev.filter((h) => h.diaSemana !== dia);
      return [...prev, { diaSemana: dia, horario: HORARIOS_OFICIAIS[0] }].sort((a, b) => a.diaSemana - b.diaSemana);
    });
  }
  function atualizarHorarioDia(dia, horario) {
    setHorariosSemana((prev) => prev.map((h) => (h.diaSemana === dia ? { ...h, horario } : h)));
  }

  // pares dia+horário, dentre os escolhidos, que já estão com 4 alunos (regra global de
  // capacidade — ver utils/ocupacao.js) — bloqueia o salvamento; cada dia pode ter um
  // horário diferente, então a checagem é por par, não só por dia.
  const diasLotados = horariosSemana.filter((h) => horarioPlanoLotado(planos, alunos, h.diaSemana, h.horario)).map((h) => h.diaSemana);
  const podeGerar = !!alunoId && horariosSemana.length > 0 && !!dataFim && diasLotados.length === 0 && !jaTemPlanoAtivo;

  function gerar() {
    const nomeProfissional = fisios.find((f) => f.id === profissionalPadraoId)?.nome;
    const form = { tipoPlano, dataInicio, dataFim, frequenciaSemanal, horariosSemana, valorMensal, profissionalNome: nomeProfissional };
    setTextoGerado(gerarTextoPlano(form, aluno));
  }

  function copiar() {
    navigator.clipboard?.writeText(textoGerado || "");
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1500);
  }

  function salvarPlano() {
    onSave({
      id: uid("pl"), alunoId, tipoPlano, dataInicio, dataFim, frequenciaSemanal,
      horariosSemana, profissionalPadraoId: profissionalPadraoId || null,
      valorMensal: Number(valorMensal), status: "ativo",
    });
  }

  return (
    <Modal title="Novo plano" onClose={onClose} width={560}>
      {!textoGerado ? (
        <>
          {!alunoFixo && (
            <Field label="Aluno">
              <select className="ss-input" style={inputStyle} value={alunoId} onChange={(e) => setAlunoId(e.target.value)}>
                {alunos.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
              </select>
            </Field>
          )}

          {jaTemPlanoAtivo && (
            <p style={{ fontSize: 12, color: C.danger, marginTop: alunoFixo ? 0 : -8, marginBottom: 14 }}>
              {aluno?.nome} já tem um plano ativo — cancele o plano atual na aba Planos antes de criar um novo.
            </p>
          )}

          <Field label="Tipo do plano">
            <select className="ss-input" style={inputStyle} value={tipoPlano} onChange={(e) => mudarTipoPlano(e.target.value)}>
              {TIPOS_PLANO.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </Field>

          <div className="ss-grid-3" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0 10px" }}>
            <Field label="Valor mensal (R$)"><input type="number" className="ss-input" style={inputStyle} value={valorMensal} onChange={(e) => setValorMensal(e.target.value)} /></Field>
            <Field label="Início"><input type="date" className="ss-input" style={inputStyle} value={dataInicio} onChange={(e) => mudarDataInicio(e.target.value)} /></Field>
            <Field label="Término"><input type="date" className="ss-input" style={inputStyle} value={dataFim || ""} onChange={(e) => setDataFim(e.target.value)} /></Field>
          </div>
          {tipoPlano === "personalizado" && !dataFim && (
            <p style={{ fontSize: 11, color: C.danger, marginTop: -8, marginBottom: 12 }}>
              Plano personalizado: informe a data de término manualmente.
            </p>
          )}

          <Field label="Frequência semanal">
            <select className="ss-input" style={inputStyle} value={frequenciaSemanal} onChange={(e) => setFrequenciaSemanal(e.target.value)}>
              {FREQUENCIA_SEMANAL.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </Field>

          <Field label="Dias da semana">
            <div style={{ display: "flex", gap: 6 }}>
              {DIAS_SEMANA_ABREV.map((label, dia) => {
                const ativo = horariosSemana.some((h) => h.diaSemana === dia);
                const lotado = ativo && diasLotados.includes(dia);
                return (
                  <button
                    key={dia}
                    type="button"
                    onClick={() => alternarDia(dia)}
                    style={{
                      flex: 1, padding: "8px 0", borderRadius: 8, fontSize: 12.5, fontWeight: 600, cursor: "pointer",
                      border: `1px solid ${lotado ? C.danger : ativo ? C.accent : C.border}`,
                      background: lotado ? C.dangerSoft : ativo ? C.accentSoft : "#fff",
                      color: lotado ? C.danger : ativo ? C.accentDark : C.ink,
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </Field>

          {horariosSemana.length === 0 ? (
            <p style={{ fontSize: 12, color: C.inkSoft, marginTop: -6, marginBottom: 14 }}>Selecione ao menos um dia da semana.</p>
          ) : (
            <div style={{ marginBottom: 14 }}>
              {horariosSemana.map((h) => {
                const lotado = diasLotados.includes(h.diaSemana);
                return (
                  <div key={h.diaSemana} style={{ marginBottom: 6 }}>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <span style={{ flex: 1.4, fontSize: 13 }}>{DIAS_SEMANA[h.diaSemana]}</span>
                      <select
                        style={{ ...inputStyle, flex: 1, borderColor: lotado ? C.danger : undefined }}
                        value={h.horario}
                        onChange={(e) => atualizarHorarioDia(h.diaSemana, e.target.value)}
                      >
                        {HORARIOS_OFICIAIS.map((op) => <option key={op} value={op}>{op}</option>)}
                      </select>
                    </div>
                    {lotado && (
                      <p style={{ fontSize: 11, color: C.danger, margin: "3px 0 0" }}>
                        Esse horário já está lotado (4/4) nesse dia — escolha outro dia ou horário.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <Field label="Profissional padrão">
            <select className="ss-input" style={inputStyle} value={profissionalPadraoId} onChange={(e) => setProfissionalPadraoId(e.target.value)}>
              <option value="">Nenhum</option>
              {fisios.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
            </select>
          </Field>

          <Button onClick={gerar} icon={FileText} full disabled={!podeGerar}>Gerar texto do contrato</Button>
        </>
      ) : (
        <>
          <textarea readOnly className="ss-input ss-mono" style={{ ...inputStyle, minHeight: 280, fontSize: 11.5, resize: "vertical", background: C.bg }} value={textoGerado} />
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <Button variant="secondary" icon={Copy} onClick={copiar} full>{copiado ? "Copiado!" : "Copiar texto"}</Button>
            <Button icon={Check} onClick={salvarPlano} full>Salvar plano</Button>
          </div>
        </>
      )}
    </Modal>
  );
}

import { useState } from "react";
import { Plus, X, Check } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Modal, Field, Button } from "../../components/ui";
import { MODALIDADES, DIAS_SEMANA, HORARIOS_OFICIAIS, ANAMNESE_PERGUNTAS } from "../../constants";
import { toISO } from "../../utils/date";
import { uid } from "../../utils/id";
import { CAPACIDADE_MAXIMA_HORARIO, getOcupacaoHorarioFixo } from "../../utils/ocupacao";

const ANAMNESE_VAZIA = {
  jaPraticouPilates: "", regiaoDor: "", intensidadeDor: "", tempoDor: "", pioraDor: "", melhoraDor: "",
  condicaoSaude: "", restricaoMedica: "", objetivoPilates: "", comoConheceuStudio: "",
};

// título de seção dentro do cadastro — só usado neste formulário, que agora tem
// campos demais pra ficar solto sem agrupamento (dados pessoais, anamnese, plano).
function Secao({ titulo, children }) {
  return (
    <div style={{ marginTop: 20, marginBottom: 14 }}>
      <h4 className="ss-display" style={{ fontSize: 13, fontWeight: 700, color: C.ink, marginBottom: 12, paddingBottom: 8, borderBottom: `1px solid ${C.borderSoft}` }}>
        {titulo}
      </h4>
      {children}
    </div>
  );
}

// modal de cadastro/edição de aluno — dados pessoais, anamnese (pré-cadastro) e
// plano/aulas fixas. `alunos` (todos os alunos já cadastrados) vem de fora só pra
// checar a capacidade máxima de cada horário fixo (regra global — ver
// utils/ocupacao.js) antes de salvar.
export function AlunoForm({ initial, alunos = [], onSave, onClose }) {
  // merge (não substituição): um aluno cadastrado antes desta mudança não tem
  // cep/cpf/profissao/anamnese — se `initial` simplesmente sobrescrevesse o
  // objeto de defaults inteiro (como `initial || {...}` fazia antes), esses
  // campos ficariam `undefined` e o form.anamnese.campo quebraria a tela.
  const [form, setForm] = useState({
    nome: "", dataNascimento: "", telefone: "", email: "", cep: "", endereco: "", cpf: "", profissao: "",
    dataMatricula: toISO(new Date()), status: "ativo", modalidade: MODALIDADES[0],
    instrutor: "", responsavelFisio: "", observacoes: "", aulasFixas: [], reposicoesDisponiveis: 0,
    anamnese: ANAMNESE_VAZIA,
    ...initial,
  });

  function set(field, value) { setForm((f) => ({ ...f, [field]: value })); }
  function setAnamnese(campo, valor) { setForm((f) => ({ ...f, anamnese: { ...f.anamnese, [campo]: valor } })); }
  function addAulaFixa() { setForm((f) => ({ ...f, aulasFixas: [...f.aulasFixas, { id: uid("af"), diaSemana: 1, horario: "08:00", duracao: 50 }] })); }
  function updateAulaFixa(id, patch) { setForm((f) => ({ ...f, aulasFixas: f.aulasFixas.map((af) => (af.id === id ? { ...af, ...patch } : af)) })); }
  function removeAulaFixa(id) { setForm((f) => ({ ...f, aulasFixas: f.aulasFixas.filter((af) => af.id !== id) })); }

  // nenhuma aula fixa pode ficar num horário já lotado (regra global de capacidade
  // máxima) — barra o salvamento como última garantia, além de já desabilitar as
  // opções lotadas em cada seletor de horário abaixo.
  const temHorarioLotado = form.aulasFixas.some(
    (af) => getOcupacaoHorarioFixo(alunos, af.diaSemana, af.horario, form.id) >= CAPACIDADE_MAXIMA_HORARIO
  );

  function salvar() {
    if (!form.nome.trim() || temHorarioLotado) return;
    onSave(form);
  }

  return (
    <Modal title={initial ? "Editar aluno" : "Cadastro de aluno"} onClose={onClose} width={620}>
      <Secao titulo="Dados pessoais">
        <div className="ss-grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
          <Field label="Nome completo"><input className="ss-input" style={inputStyle} value={form.nome} onChange={(e) => set("nome", e.target.value)} /></Field>
          <Field label="Data de nascimento"><input type="date" className="ss-input" style={inputStyle} value={form.dataNascimento} onChange={(e) => set("dataNascimento", e.target.value)} /></Field>
          <Field label="Telefone / WhatsApp"><input className="ss-input" style={inputStyle} value={form.telefone} onChange={(e) => set("telefone", e.target.value)} /></Field>
          <Field label="E-mail"><input className="ss-input" style={inputStyle} value={form.email} onChange={(e) => set("email", e.target.value)} /></Field>
          <Field label="CEP"><input className="ss-input" style={inputStyle} value={form.cep} onChange={(e) => set("cep", e.target.value)} /></Field>
          <Field label="CPF"><input className="ss-input" style={inputStyle} value={form.cpf} onChange={(e) => set("cpf", e.target.value)} /></Field>
        </div>
        <Field label="Endereço"><input className="ss-input" style={inputStyle} value={form.endereco} onChange={(e) => set("endereco", e.target.value)} /></Field>
        <Field label="Profissão"><input className="ss-input" style={inputStyle} value={form.profissao} onChange={(e) => set("profissao", e.target.value)} /></Field>
      </Secao>

      <Secao titulo="Formulário de Anamnese">
        {ANAMNESE_PERGUNTAS.map((p) => {
          const valor = form.anamnese[p.campo];
          return (
            <Field key={p.campo} label={p.label}>
              {p.tipo === "toggle" ? (
                <div style={{ display: "flex", gap: 8 }}>
                  {["Sim", "Não"].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnamnese(p.campo, opt)}
                      style={{
                        flex: 1, padding: "9px", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer",
                        border: `1px solid ${valor === opt ? C.accent : C.border}`,
                        background: valor === opt ? C.accentSoft : "#fff",
                        color: valor === opt ? C.accentDark : C.ink,
                      }}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : p.tipo === "numero" ? (
                <input
                  type="number" min="0" max="10" className="ss-input" style={inputStyle}
                  value={valor} onChange={(e) => setAnamnese(p.campo, e.target.value)}
                />
              ) : p.tipo === "textarea" ? (
                <textarea
                  className="ss-input" style={{ ...inputStyle, minHeight: 56, resize: "vertical" }}
                  value={valor} onChange={(e) => setAnamnese(p.campo, e.target.value)}
                />
              ) : (
                <input className="ss-input" style={inputStyle} value={valor} onChange={(e) => setAnamnese(p.campo, e.target.value)} />
              )}
            </Field>
          );
        })}
      </Secao>

      <Secao titulo="Plano e horários">
        <div className="ss-grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
          <Field label="Data de matrícula"><input type="date" className="ss-input" style={inputStyle} value={form.dataMatricula} onChange={(e) => set("dataMatricula", e.target.value)} /></Field>
          <Field label="Status">
            <select className="ss-input" style={inputStyle} value={form.status} onChange={(e) => set("status", e.target.value)}>
              <option value="ativo">Ativo</option>
              <option value="inativo">Inativo</option>
            </select>
          </Field>
          <Field label="Modalidade">
            <select className="ss-input" style={inputStyle} value={form.modalidade} onChange={(e) => set("modalidade", e.target.value)}>
              {MODALIDADES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Field>
          <Field label="Instrutor(a)"><input className="ss-input" style={inputStyle} value={form.instrutor} onChange={(e) => set("instrutor", e.target.value)} /></Field>
        </div>
        <Field label="Responsável fisio (se aplicável)">
          <select className="ss-input" style={inputStyle} value={form.responsavelFisio || ""} onChange={(e) => set("responsavelFisio", e.target.value || null)}>
            <option value="">Nenhum</option>
            <option value="thais">Thais</option>
            <option value="juliana">Juliana</option>
          </select>
        </Field>
        <Field label="Reposições disponíveis">
          <input
            type="number" min="0" className="ss-input" style={inputStyle}
            value={form.reposicoesDisponiveis ?? 0}
            onChange={(e) => set("reposicoesDisponiveis", Math.max(0, Number(e.target.value) || 0))}
          />
        </Field>

        <div style={{ marginTop: 4, marginBottom: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: C.inkSoft }}>Aulas fixas</span>
            <button onClick={addAulaFixa} type="button" style={{ background: "none", border: "none", color: C.accent, cursor: "pointer", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
              <Plus size={13} /> adicionar
            </button>
          </div>
          {form.aulasFixas.length === 0 && <p style={{ fontSize: 12, color: C.inkSoft }}>Nenhuma aula fixa cadastrada.</p>}
          {form.aulasFixas.map((af) => {
            // capacidade máxima do horário (regra global — ver utils/ocupacao.js):
            // desabilita no seletor os horários já com 4 alunos nesse dia da semana,
            // exceto o que essa própria linha já ocupa (senão travaria a própria edição).
            const lotadoAgora = getOcupacaoHorarioFixo(alunos, af.diaSemana, af.horario, form.id) >= CAPACIDADE_MAXIMA_HORARIO;
            return (
              <div key={af.id} style={{ marginBottom: 6 }}>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <select style={{ ...inputStyle, flex: 1.4 }} value={af.diaSemana} onChange={(e) => updateAulaFixa(af.id, { diaSemana: Number(e.target.value) })}>
                    {DIAS_SEMANA.map((d, i) => <option key={i} value={i}>{d}</option>)}
                  </select>
                  <select
                    style={{ ...inputStyle, flex: 1, borderColor: lotadoAgora ? C.danger : undefined }}
                    value={af.horario}
                    onChange={(e) => updateAulaFixa(af.id, { horario: e.target.value })}
                  >
                    {!HORARIOS_OFICIAIS.includes(af.horario) && <option value={af.horario}>{af.horario}</option>}
                    {HORARIOS_OFICIAIS.map((h) => {
                      const cheio = h !== af.horario && getOcupacaoHorarioFixo(alunos, af.diaSemana, h, form.id) >= CAPACIDADE_MAXIMA_HORARIO;
                      return <option key={h} value={h} disabled={cheio}>{h}{cheio ? " (lotado)" : ""}</option>;
                    })}
                  </select>
                  <button type="button" onClick={() => removeAulaFixa(af.id)} style={{ background: "none", border: "none", color: C.danger, cursor: "pointer", padding: 6 }}><X size={15} /></button>
                </div>
                {lotadoAgora && (
                  <p style={{ fontSize: 11, color: C.danger, margin: "3px 0 0" }}>
                    Esse horário já está lotado ({CAPACIDADE_MAXIMA_HORARIO}/{CAPACIDADE_MAXIMA_HORARIO}) — escolha outro dia ou horário.
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <Field label="Observações / ficha clínica">
          <textarea className="ss-input" style={{ ...inputStyle, minHeight: 64, resize: "vertical" }} value={form.observacoes} onChange={(e) => set("observacoes", e.target.value)} />
        </Field>
      </Secao>

      <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
        <Button variant="secondary" onClick={onClose} full>Cancelar</Button>
        <Button onClick={salvar} icon={Check} full disabled={!form.nome.trim() || temHorarioLotado}>Salvar</Button>
      </div>
    </Modal>
  );
}

import { useState } from "react";
import { Check } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Modal, Field, Button } from "../../components/ui";
import { MODALIDADES, ANAMNESE_PERGUNTAS } from "../../constants";
import { toISO } from "../../utils/date";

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

// modal de cadastro/edição de aluno — dados pessoais, anamnese (pré-cadastro) e dados do
// plano. Dias/horário das aulas e capacidade máxima por horário agora vivem no plano
// (ver features/planos/PlanoForm.jsx), não mais aqui.
export function AlunoForm({ initial, onSave, onClose }) {
  // merge (não substituição): um aluno cadastrado antes desta mudança não tem
  // cep/cpf/profissao/anamnese — se `initial` simplesmente sobrescrevesse o
  // objeto de defaults inteiro (como `initial || {...}` fazia antes), esses
  // campos ficariam `undefined` e o form.anamnese.campo quebraria a tela.
  const [form, setForm] = useState({
    nome: "", dataNascimento: "", telefone: "", email: "", cep: "", endereco: "", cpf: "", profissao: "",
    dataMatricula: toISO(new Date()), status: "ativo", modalidade: MODALIDADES[0],
    instrutor: "", responsavelFisio: "", observacoes: "",
    anamnese: ANAMNESE_VAZIA,
    ...initial,
  });

  function set(field, value) { setForm((f) => ({ ...f, [field]: value })); }
  function setAnamnese(campo, valor) { setForm((f) => ({ ...f, anamnese: { ...f.anamnese, [campo]: valor } })); }

  function salvar() {
    if (!form.nome.trim()) return;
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
        <Field label="Observações / ficha clínica">
          <textarea className="ss-input" style={{ ...inputStyle, minHeight: 64, resize: "vertical" }} value={form.observacoes} onChange={(e) => set("observacoes", e.target.value)} />
        </Field>
      </Secao>

      <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
        <Button variant="secondary" onClick={onClose} full>Cancelar</Button>
        <Button onClick={salvar} icon={Check} full disabled={!form.nome.trim()}>Salvar</Button>
      </div>
    </Modal>
  );
}

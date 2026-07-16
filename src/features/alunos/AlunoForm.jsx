import { useState } from "react";
import { Plus, X, Check } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Modal, Field, Button } from "../../components/ui";
import { MODALIDADES, DIAS_SEMANA, HORARIOS_OFICIAIS } from "../../constants";
import { toISO } from "../../utils/date";
import { uid } from "../../utils/id";

// modal de cadastro/edição de aluno (dados pessoais + aulas fixas)
export function AlunoForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState(initial || {
    nome: "", dataNascimento: "", telefone: "", email: "", endereco: "",
    dataMatricula: toISO(new Date()), status: "ativo", modalidade: MODALIDADES[0],
    instrutor: "", responsavelFisio: "", observacoes: "", aulasFixas: [],
  });

  function set(field, value) { setForm((f) => ({ ...f, [field]: value })); }
  function addAulaFixa() { setForm((f) => ({ ...f, aulasFixas: [...f.aulasFixas, { id: uid("af"), diaSemana: 1, horario: "08:00", duracao: 50 }] })); }
  function updateAulaFixa(id, patch) { setForm((f) => ({ ...f, aulasFixas: f.aulasFixas.map((af) => (af.id === id ? { ...af, ...patch } : af)) })); }
  function removeAulaFixa(id) { setForm((f) => ({ ...f, aulasFixas: f.aulasFixas.filter((af) => af.id !== id) })); }

  function salvar() {
    if (!form.nome.trim()) return;
    onSave(form);
  }

  return (
    <Modal title={initial ? "Editar aluno" : "Cadastro de aluno"} onClose={onClose} width={560}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
        <Field label="Nome completo"><input className="ss-input" style={inputStyle} value={form.nome} onChange={(e) => set("nome", e.target.value)} /></Field>
        <Field label="Data de nascimento"><input type="date" className="ss-input" style={inputStyle} value={form.dataNascimento} onChange={(e) => set("dataNascimento", e.target.value)} /></Field>
        <Field label="Telefone"><input className="ss-input" style={inputStyle} value={form.telefone} onChange={(e) => set("telefone", e.target.value)} /></Field>
        <Field label="E-mail"><input className="ss-input" style={inputStyle} value={form.email} onChange={(e) => set("email", e.target.value)} /></Field>
      </div>
      <Field label="Endereço"><input className="ss-input" style={inputStyle} value={form.endereco} onChange={(e) => set("endereco", e.target.value)} /></Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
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

      <div style={{ marginTop: 4, marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <span style={{ fontSize: 12.5, fontWeight: 600, color: C.inkSoft }}>Aulas fixas</span>
          <button onClick={addAulaFixa} type="button" style={{ background: "none", border: "none", color: C.accent, cursor: "pointer", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
            <Plus size={13} /> adicionar
          </button>
        </div>
        {form.aulasFixas.length === 0 && <p style={{ fontSize: 12, color: C.inkSoft }}>Nenhuma aula fixa cadastrada.</p>}
        {form.aulasFixas.map((af) => (
          <div key={af.id} style={{ display: "flex", gap: 6, marginBottom: 6, alignItems: "center" }}>
            <select style={{ ...inputStyle, flex: 1.4 }} value={af.diaSemana} onChange={(e) => updateAulaFixa(af.id, { diaSemana: Number(e.target.value) })}>
              {DIAS_SEMANA.map((d, i) => <option key={i} value={i}>{d}</option>)}
            </select>
            <select style={{ ...inputStyle, flex: 1 }} value={af.horario} onChange={(e) => updateAulaFixa(af.id, { horario: e.target.value })}>
              {!HORARIOS_OFICIAIS.includes(af.horario) && <option value={af.horario}>{af.horario}</option>}
              {HORARIOS_OFICIAIS.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
            <button type="button" onClick={() => removeAulaFixa(af.id)} style={{ background: "none", border: "none", color: C.danger, cursor: "pointer", padding: 6 }}><X size={15} /></button>
          </div>
        ))}
      </div>

      <Field label="Observações / ficha clínica">
        <textarea className="ss-input" style={{ ...inputStyle, minHeight: 64, resize: "vertical" }} value={form.observacoes} onChange={(e) => set("observacoes", e.target.value)} />
      </Field>

      <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
        <Button variant="secondary" onClick={onClose} full>Cancelar</Button>
        <Button onClick={salvar} icon={Check} full>Salvar</Button>
      </div>
    </Modal>
  );
}

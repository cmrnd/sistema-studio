import { useState } from "react";
import { Check } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Modal, Field, Button, StatusBadge } from "../../components/ui";
import { MODALIDADES, ANAMNESE_PERGUNTAS, RESPONSAVEIS_FISIO } from "../../constants";
import { toISO, formatDateBR } from "../../utils/date";
import { getNomePlano, getStatusPlanoExibicao } from "../../utils/planos";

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

// modal de cadastro/edição de aluno — dados pessoais, anamnese (pré-cadastro) e dados da
// matrícula. Plano é assunto só da aba Planos (ver features/alunos/PlanosTab.jsx /
// features/planos/PlanoForm.jsx): criar ou cancelar um plano não acontece por aqui —
// este formulário só mostra o histórico de planos do aluno como consulta (ativo/
// encerrado/cancelado), pra não duplicar em dois lugares a mesma ação.
export function AlunoForm({ initial, planos = [], onSave, onClose }) {
  // merge (não substituição): um aluno cadastrado antes desta mudança não tem
  // cep/cpf/profissao/anamnese — se `initial` simplesmente sobrescrevesse o
  // objeto de defaults inteiro (como `initial || {...}` fazia antes), esses
  // campos ficariam `undefined` e o form.anamnese.campo quebraria a tela.
  const [form, setForm] = useState({
    nome: "", dataNascimento: "", telefone: "", email: "", cep: "", endereco: "", cpf: "", profissao: "",
    dataMatricula: toISO(new Date()), status: "ativo", modalidade: MODALIDADES[0],
    responsavelFisio: "", observacoes: "",
    anamnese: ANAMNESE_VAZIA,
    ...initial,
  });

  const hojeISO = toISO(new Date());
  // histórico de planos do aluno, só consulta (mais recente primeiro) — igual à lista da
  // aba Planos (ver PlanosTab.jsx), só que sem o botão "Novo plano" nem seleção: aqui é
  // só pra saber se ele está com plano ativo ou não sem precisar trocar de tela.
  const planosDoAluno = initial
    ? planos.filter((p) => p.alunoId === initial.id).sort((a, b) => b.dataInicio.localeCompare(a.dataInicio))
    : [];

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

      <Secao titulo="Matrícula">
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
        </div>
        <Field label="Responsável fisio (se aplicável)">
          <select className="ss-input" style={inputStyle} value={form.responsavelFisio || ""} onChange={(e) => set("responsavelFisio", e.target.value || null)}>
            <option value="">Nenhum</option>
            {RESPONSAVEIS_FISIO.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </Field>
        <Field label="Observações / ficha clínica">
          <textarea className="ss-input" style={{ ...inputStyle, minHeight: 64, resize: "vertical" }} value={form.observacoes} onChange={(e) => set("observacoes", e.target.value)} />
        </Field>
      </Secao>

      {initial && (
        <Secao titulo="Plano">
          {planosDoAluno.length === 0 ? (
            <p style={{ fontSize: 12, color: C.inkSoft, margin: 0 }}>Nenhum plano cadastrado ainda.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              {planosDoAluno.map((p) => (
                <div key={p.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "9px 11px", borderRadius: 9, background: C.bg }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: C.ink }}>{getNomePlano(p)}</span>
                  <span className="ss-mono" style={{ fontSize: 11.5, color: C.inkSoft }}>{formatDateBR(p.dataInicio)} — {formatDateBR(p.dataFim)}</span>
                  <StatusBadge status={getStatusPlanoExibicao(p, hojeISO)} />
                </div>
              ))}
            </div>
          )}
          <p style={{ fontSize: 11.5, color: C.inkSoft, marginTop: 10, marginBottom: 0 }}>
            Criar ou cancelar um plano se faz pela aba Planos.
          </p>
        </Secao>
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
        <Button variant="secondary" onClick={onClose} full>Cancelar</Button>
        <Button onClick={salvar} icon={Check} full disabled={!form.nome.trim()}>Salvar</Button>
      </div>
    </Modal>
  );
}

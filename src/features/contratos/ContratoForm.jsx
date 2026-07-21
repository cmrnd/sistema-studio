import { useState } from "react";
import { FileText, Copy, Check } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Modal, Field, Button } from "../../components/ui";
import { toISO } from "../../utils/date";
import { uid } from "../../utils/id";
import { gerarTextoContrato } from "./gerarTextoContrato";

// modal "Gerar novo contrato": preenche dados, gera o texto e permite copiar/salvar
export function ContratoForm({ alunos, onClose, onSave }) {
  const [alunoId, setAlunoId] = useState(alunos[0]?.id || "");
  const [planoNome, setPlanoNome] = useState("Plano Mensal - 2x semana");
  const [valorMensal, setValorMensal] = useState(420);
  const [dataInicio, setDataInicio] = useState(toISO(new Date()));
  const [dataFim, setDataFim] = useState("");
  const [textoGerado, setTextoGerado] = useState(null);
  const [copiado, setCopiado] = useState(false);

  const aluno = alunos.find((a) => a.id === alunoId);

  function gerar() {
    const form = { planoNome, valorMensal, dataInicio, dataFim: dataFim || null };
    setTextoGerado(gerarTextoContrato(form, aluno));
  }

  function copiar() {
    navigator.clipboard?.writeText(textoGerado || "");
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1500);
  }

  function salvarContrato() {
    onSave({ id: uid("ct"), alunoId, planoNome, valorMensal: Number(valorMensal), dataInicio, dataFim: dataFim || null, status: "ativo" });
  }

  return (
    <Modal title="Gerar novo contrato" onClose={onClose} width={560}>
      {!textoGerado ? (
        <>
          <Field label="Aluno">
            <select className="ss-input" style={inputStyle} value={alunoId} onChange={(e) => setAlunoId(e.target.value)}>
              {alunos.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
            </select>
          </Field>
          <Field label="Nome do plano"><input className="ss-input" style={inputStyle} value={planoNome} onChange={(e) => setPlanoNome(e.target.value)} /></Field>
          <div className="ss-grid-3" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0 10px" }}>
            <Field label="Valor mensal (R$)"><input type="number" className="ss-input" style={inputStyle} value={valorMensal} onChange={(e) => setValorMensal(e.target.value)} /></Field>
            <Field label="Início"><input type="date" className="ss-input" style={inputStyle} value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} /></Field>
            <Field label="Fim (opcional)"><input type="date" className="ss-input" style={inputStyle} value={dataFim} onChange={(e) => setDataFim(e.target.value)} /></Field>
          </div>
          <Button onClick={gerar} icon={FileText} full>Gerar texto do contrato</Button>
        </>
      ) : (
        <>
          <textarea readOnly className="ss-input ss-mono" style={{ ...inputStyle, minHeight: 280, fontSize: 11.5, resize: "vertical", background: C.bg }} value={textoGerado} />
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <Button variant="secondary" icon={Copy} onClick={copiar} full>{copiado ? "Copiado!" : "Copiar texto"}</Button>
            <Button icon={Check} onClick={salvarContrato} full>Salvar contrato</Button>
          </div>
        </>
      )}
    </Modal>
  );
}

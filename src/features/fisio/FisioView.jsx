import { useState } from "react";
import { HeartPulse } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Card, SectionTitle, StatusBadge, EmptyState } from "../../components/ui";
import { getIdade } from "../../utils/date";

// tela "Fisio": alunos sob acompanhamento clínico de cada fisioterapeuta, com observações editáveis
export function FisioView({ db, setDb, loggedUser }) {
  const podeTrocarAba = loggedUser.papel === "admin";
  const [aba, setAba] = useState(loggedUser.papel === "fisio" ? loggedUser.id : "thais");
  const alunosDaFisio = db.alunos.filter((a) => a.responsavelFisio === aba);

  function salvarObs(alunoId, texto) {
    setDb((prev) => ({ ...prev, alunos: prev.alunos.map((a) => (a.id === alunoId ? { ...a, observacoes: texto } : a)) }));
  }

  return (
    <div className="ss-fade">
      <SectionTitle subtitle="Alunos sob acompanhamento clínico, por profissional responsável.">Fisio</SectionTitle>

      {podeTrocarAba && (
        <div style={{ display: "flex", gap: 4, background: C.borderSoft, borderRadius: 9, padding: 3, marginBottom: 16, width: "fit-content" }}>
          {["thais", "juliana"].map((id) => (
            <button key={id} onClick={() => setAba(id)} style={{ padding: "7px 18px", borderRadius: 7, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600, background: aba === id ? "#fff" : "transparent", color: aba === id ? C.ink : C.inkSoft, textTransform: "capitalize" }}>{id}</button>
          ))}
        </div>
      )}

      {alunosDaFisio.length === 0 ? (
        <Card><EmptyState icon={HeartPulse} text="Nenhum aluno sob responsabilidade nesta lista ainda." /></Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {alunosDaFisio.map((a) => (
            <Card key={a.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{a.nome}</div>
                  <div style={{ fontSize: 11.5, color: C.inkSoft }}>{a.modalidade} · {getIdade(a.dataNascimento)} anos</div>
                </div>
                <StatusBadge status={a.status} />
              </div>
              <textarea
                className="ss-input"
                style={{ ...inputStyle, minHeight: 56, resize: "vertical", fontSize: 12.5 }}
                defaultValue={a.observacoes}
                placeholder="Observações clínicas..."
                onBlur={(e) => salvarObs(a.id, e.target.value)}
              />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

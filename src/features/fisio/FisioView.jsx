import { useState } from "react";
import { HeartPulse, Search, Check } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Card, SectionTitle, StatusBadge, EmptyState, Button } from "../../components/ui";
import { getIdade, formatDateBR } from "../../utils/date";
import { adicionarAnotacaoClinica } from "../../utils/anotacoesClinicas";
import { RESPONSAVEIS_FISIO } from "../../constants";

// histórico de anotações clínicas de um aluno + campo pra adicionar uma nova — cada nota
// é permanente (só adiciona, nunca edita as antigas); a data/autor de cada uma só existe
// aqui (ver utils/anotacoesClinicas.js), o texto em si também sobe pro campo
// `observacoes` do cadastro (Alunos/Ficha do Aluno), sem a metadata.
function AnotacoesClinicas({ aluno, loggedUser, onAdicionar }) {
  const [texto, setTexto] = useState("");
  const notas = [...(aluno.anotacoesFisio || [])].reverse();

  function salvar() {
    if (!texto.trim()) return;
    onAdicionar(aluno.id, texto.trim());
    setTexto("");
  }

  return (
    <div>
      {notas.length === 0 ? (
        <p style={{ fontSize: 12, color: C.inkSoft, margin: "0 0 10px" }}>Nenhuma anotação registrada ainda.</p>
      ) : (
        <div className="ss-scroll" style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 220, overflowY: "auto", marginBottom: 10 }}>
          {notas.map((nota) => (
            <div key={nota.id} style={{ padding: "8px 10px", background: C.bg, borderRadius: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 3 }}>
                <span className="ss-mono" style={{ fontSize: 10.5, fontWeight: 700, color: C.accentDark }}>{formatDateBR(nota.data)}</span>
                <span style={{ fontSize: 10.5, color: C.inkSoft }}>{nota.autorNome}</span>
              </div>
              <p style={{ fontSize: 12.5, color: C.ink, margin: 0, whiteSpace: "pre-wrap" }}>{nota.texto}</p>
            </div>
          ))}
        </div>
      )}
      <textarea
        className="ss-input"
        style={{ ...inputStyle, minHeight: 56, resize: "vertical", fontSize: 12.5 }}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Nova anotação clínica..."
      />
      <div style={{ marginTop: 8 }}>
        <Button variant="secondary" icon={Check} onClick={salvar} disabled={!texto.trim()}>Salvar</Button>
      </div>
    </div>
  );
}

// tela "Fisio": alunos sob acompanhamento clínico de cada fisioterapeuta, com busca por
// nome e histórico de anotações datadas por aluno.
export function FisioView({ db, setDb, loggedUser }) {
  const podeTrocarAba = loggedUser.papel === "admin";
  const [aba, setAba] = useState(loggedUser.papel === "fisio" ? loggedUser.id : "thais");
  const [busca, setBusca] = useState("");
  // aba "ambas" (ver constants.js:RESPONSAVEIS_FISIO) mostra só quem é dividido entre as
  // duas; nas abas "thais"/"juliana" os alunos "ambas" continuam aparecendo junto (é
  // aluno dela também), já que uma fisio logada não tem como trocar de aba pra achá-los
  // em outro lugar (ver `podeTrocarAba` acima).
  const alunosDaFisio = db.alunos
    .filter((a) => (aba === "ambas" ? a.responsavelFisio === "ambas" : a.responsavelFisio === aba || a.responsavelFisio === "ambas"))
    .filter((a) => !busca || a.nome.toLowerCase().includes(busca.toLowerCase()));

  function adicionarNota(alunoId, texto) {
    setDb((prev) => adicionarAnotacaoClinica(prev, alunoId, { texto, autorId: loggedUser.id, autorNome: loggedUser.nome }));
  }

  return (
    <div className="ss-fade">
      <SectionTitle subtitle="Alunos sob acompanhamento clínico, por profissional responsável.">Evolução dos pacientes</SectionTitle>

      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
        {podeTrocarAba && (
          <div style={{ display: "flex", gap: 4, background: C.borderSoft, borderRadius: 9, padding: 3, flexShrink: 0, flexWrap: "wrap" }}>
            {RESPONSAVEIS_FISIO.map((r) => (
              <button key={r.id} onClick={() => setAba(r.id)} style={{ padding: "7px 18px", borderRadius: 7, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", background: aba === r.id ? "#fff" : "transparent", color: aba === r.id ? C.ink : C.inkSoft }}>{r.label}</button>
            ))}
          </div>
        )}
        <div style={{ position: "relative", flex: "1 1 220px", minWidth: 200, maxWidth: 320 }}>
          <Search size={14} color={C.inkSoft} style={{ position: "absolute", left: 11, top: 11 }} />
          <input className="ss-input" style={{ ...inputStyle, paddingLeft: 32 }} placeholder="Buscar aluno..." value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
      </div>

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
              <AnotacoesClinicas aluno={a} loggedUser={loggedUser} onAdicionar={adicionarNota} />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

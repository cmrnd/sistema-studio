import { useState } from "react";
import { Search, UserPlus, Users } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Card, Button, SectionTitle, StatusBadge, Badge, EmptyState } from "../../components/ui";
import { uid } from "../../utils/id";
import { FichaAluno } from "./FichaAluno";
import { AlunoForm } from "./AlunoForm";

// tela "Alunos": lista com busca/filtro; abre a ficha ou o formulário de cadastro
export function AlunosView({ db, setDb }) {
  const [filtro, setFiltro] = useState("ativo");
  const [busca, setBusca] = useState("");
  const [selecionadoId, setSelecionadoId] = useState(null);
  const [formAberto, setFormAberto] = useState(false);
  const [editando, setEditando] = useState(null);

  const alunosFiltrados = db.alunos.filter((a) => {
    if (filtro !== "todos" && a.status !== filtro) return false;
    if (busca && !a.nome.toLowerCase().includes(busca.toLowerCase())) return false;
    return true;
  });

  const alunoSelecionado = db.alunos.find((a) => a.id === selecionadoId);

  function salvarAluno(form) {
    setDb((prev) => {
      if (form.id) {
        return { ...prev, alunos: prev.alunos.map((a) => (a.id === form.id ? { ...a, ...form } : a)) };
      }
      const novo = { ...form, id: uid("al"), historicoReposicoes: [] };
      return { ...prev, alunos: [...prev.alunos, novo] };
    });
    setFormAberto(false);
    setEditando(null);
  }

  const fisios = db.users.filter((u) => u.papel === "fisio");

  if (alunoSelecionado) {
    return (
      <>
        <FichaAluno
          aluno={alunoSelecionado}
          contratos={db.contratos}
          fisios={fisios}
          db={db}
          onBack={() => setSelecionadoId(null)}
          onEdit={() => setEditando(alunoSelecionado)}
        />
        {editando && <AlunoForm initial={editando} alunos={db.alunos} onClose={() => setEditando(null)} onSave={salvarAluno} />}
      </>
    );
  }

  return (
    <div className="ss-fade">
      <SectionTitle subtitle="Histórico completo, cadastro e status de todos os alunos do studio.">Alunos</SectionTitle>

      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "relative", flex: "1 1 260px", minWidth: 200, maxWidth: 360 }}>
          <Search size={14} color={C.inkSoft} style={{ position: "absolute", left: 11, top: 11 }} />
          <input className="ss-input" style={{ ...inputStyle, paddingLeft: 32 }} placeholder="Buscar aluno..." value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <div style={{ display: "flex", gap: 4, background: C.borderSoft, borderRadius: 9, padding: 3, flexShrink: 0 }}>
          {[["todos", "Todos"], ["ativo", "Ativos"], ["inativo", "Inativos"]].map(([v, l]) => (
            <button key={v} onClick={() => setFiltro(v)} style={{ padding: "6px 12px", borderRadius: 7, border: "none", cursor: "pointer", fontSize: 12.5, fontWeight: 600, whiteSpace: "nowrap", background: filtro === v ? "#fff" : "transparent", color: filtro === v ? C.ink : C.inkSoft }}>{l}</button>
          ))}
        </div>
        <Button icon={UserPlus} onClick={() => setFormAberto(true)}>Novo aluno</Button>
      </div>

      <Card style={{ padding: 0, overflow: "hidden" }}>
        {alunosFiltrados.length === 0 ? (
          <div style={{ padding: 20 }}><EmptyState icon={Users} text="Nenhum aluno encontrado." /></div>
        ) : (
          alunosFiltrados.map((a, idx) => (
            <div
              key={a.id}
              onClick={() => setSelecionadoId(a.id)}
              className="ss-row"
              style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", cursor: "pointer", borderBottom: idx < alunosFiltrados.length - 1 ? `1px solid ${C.borderSoft}` : "none" }}
            >
              <div style={{ width: 32, height: 32, borderRadius: "50%", background: C.sageSoft, color: "#3F4A3D", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 12 }}>
                {a.nome.slice(0, 2).toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: C.ink }}>{a.nome}</div>
                <div style={{ fontSize: 11.5, color: C.inkSoft }}>{a.modalidade} · {a.instrutor || "sem instrutor"}</div>
              </div>
              {a.responsavelFisio && <Badge tone="accent">Fisio: {a.responsavelFisio === "thais" ? "Thais" : "Juliana"}</Badge>}
              {a.reposicoesDisponiveis > 0 && <Badge tone="sage">{a.reposicoesDisponiveis} reposição(ões)</Badge>}
              <StatusBadge status={a.status} />
            </div>
          ))
        )}
      </Card>

      {formAberto && <AlunoForm alunos={db.alunos} onClose={() => setFormAberto(false)} onSave={salvarAluno} />}
    </div>
  );
}

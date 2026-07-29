import { uid } from "./id";
import { toISO } from "./date";

// adiciona uma nova anotação clínica ao histórico da tela Fisio (ver
// features/fisio/FisioView.jsx) — cada nota é permanente (só adiciona, nunca edita ou
// apaga uma já existente, tipo um prontuário). O texto também sobe pro campo
// `observacoes` do cadastro do aluno (ver AlunoForm.jsx/FichaAluno.jsx), que continua
// sendo só texto corrido; a data e o autor de cada nota individual ficam guardados
// apenas em `anotacoesFisio`, exclusivo desta tela.
export function adicionarAnotacaoClinica(db, alunoId, { texto, autorId, autorNome }) {
  const nova = { id: uid("nota"), data: toISO(new Date()), autorId, autorNome, texto };
  return {
    ...db,
    alunos: db.alunos.map((a) => (a.id !== alunoId ? a : {
      ...a,
      anotacoesFisio: [...(a.anotacoesFisio || []), nova],
      observacoes: a.observacoes ? `${a.observacoes}\n${texto}` : texto,
    })),
  };
}

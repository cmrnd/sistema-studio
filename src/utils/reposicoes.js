import { podeGerarReposicao } from "./aulas";
import { getPlanoAtual } from "./planos";
import { parseISO } from "./date";

const UM_DIA_MS = 86400000;

// a lista da tela Reposições só mostra quem tem MAIS DE UMA reposição pendente
// (ou seja, 2 ou mais) — quem tem só uma não precisa de prioridade na marcação
export const MINIMO_REPOSICOES_LISTA = 2;

// quantas reposições cada aluno ativo tem pendentes + o prazo do plano atual dele, pra
// tela Alunos > Reposições. "Reposição pendente" = aula que pode gerar reposição e
// ainda não tem uma vinculada (mesma regra da Agenda — ver utils/aulas.js:podeGerarReposicao).
//
// Integração futura: a tela só depende do formato de cada linha abaixo, não de
// `db.aulas`/`db.planos`. Quando o banco existir, esta função pode virar uma consulta
// (ex: uma view agrupada por aluno) que devolve as mesmas linhas, e a tela não muda.
//
// Formato de cada linha:
//   { alunoId, nome, pendentes, planoId, planoDataFim, diasParaFimPlano }
//   (planoId/planoDataFim/diasParaFimPlano = null quando o aluno não tem plano)
export function getReposicoesPendentesPorAluno(db, hojeISO) {
  const pendentesPorAluno = new Map();
  db.aulas.forEach((aula) => {
    if (podeGerarReposicao(aula)) pendentesPorAluno.set(aula.alunoId, (pendentesPorAluno.get(aula.alunoId) || 0) + 1);
  });

  return db.alunos
    .filter((aluno) => aluno.status === "ativo" && (pendentesPorAluno.get(aluno.id) || 0) >= MINIMO_REPOSICOES_LISTA)
    .map((aluno) => {
      const plano = getPlanoAtual(db.planos, aluno.id, hojeISO);
      const dataFim = plano?.dataFim || null;
      return {
        alunoId: aluno.id,
        nome: aluno.nome,
        pendentes: pendentesPorAluno.get(aluno.id),
        planoId: plano?.id || null,
        planoDataFim: dataFim,
        diasParaFimPlano: dataFim ? Math.round((parseISO(dataFim) - parseISO(hojeISO)) / UM_DIA_MS) : null,
      };
    });
}

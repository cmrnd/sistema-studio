import { getAulasDoDia } from "./agenda";

// regra global: nenhum horário do Studio pode passar de 4 alunos ao mesmo tempo —
// vale pra qualquer funcionalidade que crie uma ocorrência (cadastro de aluno,
// Agenda, reposição, futuras telas), não só a Agenda. Centralizado aqui pra não
// duplicar a regra em cada tela e facilitar trocar por uma consulta real (API/
// banco) no futuro sem mexer em quem chama.
export const CAPACIDADE_MAXIMA_HORARIO = 4;

// true quando a ocorrência efetivamente ocupa uma vaga naquele horário — Desmarcou
// e Studio Desmarcou liberam a vaga automaticamente (o aluno deixou de ocupar
// aquele horário, mesmo que a ocorrência continue no histórico); todos os demais
// status (Pendente — ainda sem definição —, Presença, Falta, Desmarcou Última
// Hora) e toda Reposição continuam ocupando normalmente.
export function ocupaVaga(presencaStatus) {
  return presencaStatus !== "desmarcou" && presencaStatus !== "studio_desmarcou";
}

// vagas ocupadas num horário específico, dentro de uma lista de aulas já
// carregada (ex.: o retorno de getAulasDoDia) — separado de getOcupacaoData
// pra quem já tem essa lista em mãos (ex.: drag-and-drop na Agenda) não
// precisar rebuscar getAulasDoDia a cada checagem. `exceptionKeyIgnorada`
// exclui a própria exceção sendo movida/editada da contagem — senão, mover
// (ou reabrir) uma ocorrência sem trocar de horário se contaria como "lotando"
// o próprio horário que ela mesma já ocupa.
export function contarOcupacaoEmAulas(aulas, horario, exceptionKeyIgnorada) {
  return aulas.filter((a) => a.horario === horario && ocupaVaga(a.presencaStatus) && a.exceptionKey !== exceptionKeyIgnorada).length;
}

export function horarioLotadoEmAulas(aulas, horario, exceptionKeyIgnorada) {
  return contarOcupacaoEmAulas(aulas, horario, exceptionKeyIgnorada) >= CAPACIDADE_MAXIMA_HORARIO;
}

// vagas ocupadas numa data+horário específicos (aulas fixas do dia + reposições
// que caem nessa data) — usado antes de criar qualquer ocorrência pontual num dia
// já existente na Agenda (ex.: escolher a nova data/horário de uma reposição).
export function getOcupacaoData(db, dateISO, horario, exceptionKeyIgnorada) {
  if (!dateISO || !horario) return 0;
  return contarOcupacaoEmAulas(getAulasDoDia(db, dateISO), horario, exceptionKeyIgnorada);
}

export function horarioLotadoData(db, dateISO, horario, exceptionKeyIgnorada) {
  return getOcupacaoData(db, dateISO, horario, exceptionKeyIgnorada) >= CAPACIDADE_MAXIMA_HORARIO;
}

// vagas ocupadas por um horário FIXO recorrente (dia da semana + horário) — usado
// no cadastro/edição de aluno, onde ainda não existe uma data específica pra
// consultar exceções. Conta só alunos ativos; `alunoIdIgnorado` exclui o próprio
// aluno sendo editado, pra não bloquear a edição de um horário que ele já ocupa.
export function getOcupacaoHorarioFixo(alunos, diaSemana, horario, alunoIdIgnorado) {
  return alunos
    .filter((a) => a.status === "ativo" && a.id !== alunoIdIgnorado)
    .reduce((total, a) => total + (a.aulasFixas || []).filter((af) => af.diaSemana === diaSemana && af.horario === horario).length, 0);
}

export function horarioFixoLotado(alunos, diaSemana, horario, alunoIdIgnorado) {
  return getOcupacaoHorarioFixo(alunos, diaSemana, horario, alunoIdIgnorado) >= CAPACIDADE_MAXIMA_HORARIO;
}
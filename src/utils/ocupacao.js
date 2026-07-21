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

// vagas ocupadas numa data+horário específicos (aulas fixas do dia + reposições
// que caem nessa data) — usado antes de criar qualquer ocorrência pontual num dia
// já existente na Agenda (ex.: escolher a nova data/horário de uma reposição).
// `exceptionKeyIgnorada` exclui a própria exceção sendo editada da contagem —
// senão, reabrir uma reposição já existente sem trocar a data/horário se contaria
// como "lotando" o próprio horário que ela mesma já ocupa.
export function getOcupacaoData(db, dateISO, horario, exceptionKeyIgnorada) {
  if (!dateISO || !horario) return 0;
  return getAulasDoDia(db, dateISO)
    .filter((a) => a.horario === horario && ocupaVaga(a.presencaStatus) && a.exceptionKey !== exceptionKeyIgnorada)
    .length;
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
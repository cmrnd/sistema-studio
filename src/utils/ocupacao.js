import { getAulasDoDia } from "./agenda";

// regra global: nenhum horário do Studio pode passar de 4 alunos ao mesmo tempo —
// vale pra qualquer funcionalidade que crie uma ocorrência (cadastro de contrato,
// Agenda, reposição, futuras telas), não só a Agenda. Centralizado aqui pra não
// duplicar a regra em cada tela e facilitar trocar por uma consulta real (API/
// banco) no futuro sem mexer em quem chama.
export const CAPACIDADE_MAXIMA_HORARIO = 4;

// true quando a aula efetivamente ocupa uma vaga naquele horário — Desmarcou e Studio
// Desmarcou liberam a vaga automaticamente (o aluno deixou de ocupar aquele horário,
// mesmo que a aula continue no histórico); todos os demais status (Agendada, Presença,
// Falta, Desmarcou Última Hora) continuam ocupando normalmente.
export function ocupaVaga(status) {
  return status !== "desmarcou" && status !== "studio_desmarcou";
}

// vagas ocupadas num horário específico, dentro de uma lista de aulas já carregada (ex.:
// o retorno de getAulasDoDia) — separado de getOcupacaoData pra quem já tem essa lista em
// mãos (ex.: drag-and-drop na Agenda) não precisar rebuscar getAulasDoDia a cada checagem.
// `aulaIdIgnorada` exclui a própria aula sendo movida/editada da contagem — senão, mover
// (ou reabrir) uma aula sem trocar de horário se contaria como "lotando" o próprio
// horário que ela mesma já ocupa.
export function contarOcupacaoEmAulas(aulas, horario, aulaIdIgnorada) {
  return aulas.filter((a) => a.horario === horario && ocupaVaga(a.status) && a.id !== aulaIdIgnorada).length;
}

export function horarioLotadoEmAulas(aulas, horario, aulaIdIgnorada) {
  return contarOcupacaoEmAulas(aulas, horario, aulaIdIgnorada) >= CAPACIDADE_MAXIMA_HORARIO;
}

// vagas ocupadas numa data+horário específicos (todas as aulas reais daquele dia) — usado
// antes de criar qualquer aula pontual num dia já existente na Agenda (ex.: escolher a
// nova data/horário de uma reposição).
export function getOcupacaoData(db, dateISO, horario, aulaIdIgnorada) {
  if (!dateISO || !horario) return 0;
  return contarOcupacaoEmAulas(getAulasDoDia(db, dateISO), horario, aulaIdIgnorada);
}

export function horarioLotadoData(db, dateISO, horario, aulaIdIgnorada) {
  return getOcupacaoData(db, dateISO, horario, aulaIdIgnorada) >= CAPACIDADE_MAXIMA_HORARIO;
}

// vagas ocupadas por um horário FIXO recorrente (dia da semana + horário), a partir dos
// PLANOS ativos — usado no cadastro/edição de plano, onde ainda não existe uma data
// específica pra consultar aulas geradas. Cada plano pode ter um horário diferente por
// dia (`plano.horariosSemana`), então checa o par dia+horário, não um horário único.
// Conta só alunos ativos; `planoIdIgnorado` exclui o próprio plano sendo editado, pra
// não bloquear a edição de um horário que ele já ocupa.
export function getOcupacaoHorarioPlano(planos, alunos, diaSemana, horario, planoIdIgnorado) {
  return planos.filter((p) => {
    if (p.status !== "ativo" || p.id === planoIdIgnorado) return false;
    if (!p.horariosSemana?.some((h) => h.diaSemana === diaSemana && h.horario === horario)) return false;
    return alunos.find((a) => a.id === p.alunoId)?.status === "ativo";
  }).length;
}

export function horarioPlanoLotado(planos, alunos, diaSemana, horario, planoIdIgnorado) {
  return getOcupacaoHorarioPlano(planos, alunos, diaSemana, horario, planoIdIgnorado) >= CAPACIDADE_MAXIMA_HORARIO;
}

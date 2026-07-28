import { getIdade } from "./date";
import { HORARIOS_DIA } from "../constants";

// alunos que fazem aniversário hoje (usado no Dashboard)
export function getAniversariantesHoje(alunos, hojeISO) {
  const [, mm, dd] = hojeISO.split("-");
  return alunos
    .filter((a) => a.dataNascimento && a.dataNascimento.split("-")[1] === mm && a.dataNascimento.split("-")[2] === dd)
    .map((a) => ({ ...a, idade: getIdade(a.dataNascimento) }));
}

// nome de um usuário (fisio responsável por uma aula), a partir do id gravado nela;
// usado só para exibição.
function nomeUsuario(db, userId) {
  return db.users.find((u) => u.id === userId)?.nome;
}

// enriquece uma aula "crua" de `db.aulas` com os dados do aluno/reposição pra exibição —
// usado tanto por getAulasDoDia quanto por qualquer outro lugar que precise abrir uma
// aula específica fora do contexto "aulas de um dia" (ex.: busca de aluno na Agenda, ver
// features/agenda/OcorrenciaModal.jsx).
export function enriquecerAula(db, a) {
  const aluno = db.alunos.find((al) => al.id === a.alunoId);
  const origem = a.origemAulaId ? db.aulas.find((o) => o.id === a.origemAulaId) : null;
  const reposicao = a.reposicaoId ? db.aulas.find((r) => r.id === a.reposicaoId) : null;
  return {
    ...a,
    key: a.id,
    alunoNome: aluno?.nome || "Aluno removido",
    modalidade: aluno?.modalidade,
    instrutor: aluno?.instrutor,
    responsavelFisioPadrao: aluno?.responsavelFisio,
    profissionalNome: nomeUsuario(db, a.profissionalId),
    origemData: origem?.data,
    reposicaoData: reposicao?.data,
    reposicaoHorario: reposicao?.horario,
  };
}

// monta a lista de aulas de um dia direto de `db.aulas` (fonte única da verdade: cada
// aula é um registro real, gerado a partir do contrato — ver utils/aulas.js), enriquecida
// com os dados do aluno pra exibição na Agenda/Presenças. Aulas de reposição já são
// aulas normais como qualquer outra (mesma coleção), só carregam `origemAulaId` apontando
// pra aula que as originou.
export function getAulasDoDia(db, dateISO) {
  return db.aulas
    .filter((a) => a.data === dateISO)
    .map((a) => enriquecerAula(db, a))
    .sort((a, b) => (a.horario || "").localeCompare(b.horario || ""));
}

// todas as aulas futuras (a partir de hoje) de um aluno, mais recentes primeiro na
// busca — usado pelo botão "+ ocorrência" da Agenda pra achar rapidamente a aula de um
// aluno sem precisar navegar dia a dia pelo calendário (ver OcorrenciaModal.jsx).
export function getAulasFuturasDoAluno(db, alunoId, hojeISO) {
  return db.aulas
    .filter((a) => a.alunoId === alunoId && a.data >= hojeISO)
    .map((a) => enriquecerAula(db, a))
    .sort((a, b) => a.data.localeCompare(b.data) || (a.horario || "").localeCompare(b.horario || ""));
}

// TODAS as aulas de um aluno (qualquer data, passada ou futura) — usado pra achar aulas
// elegíveis a reposição na busca por aluno (ver OcorrenciaModal.jsx): a aula "desmarcada"
// pode ter sido cancelada num dia que já passou (o dia da aula em si já ficou pra trás,
// só a reposição é que ainda está em aberto), então filtrar por "só futuras" (ver
// getAulasFuturasDoAluno) esconderia justamente as aulas que mais precisam de reposição.
export function getAulasDoAluno(db, alunoId) {
  return db.aulas
    .filter((a) => a.alunoId === alunoId)
    .map((a) => enriquecerAula(db, a))
    .sort((a, b) => a.data.localeCompare(b.data) || (a.horario || "").localeCompare(b.horario || ""));
}

// conta quantas aulas com presença registrada um aluno já teve — usado só pelo card
// "Resumo" da Ficha do Aluno (ver utils/relatorio.js para o resto dos contadores).
export function contarAulasRealizadas(db, alunoId) {
  return db.aulas.filter((a) => a.alunoId === alunoId && a.status === "presenca").length;
}

// agrupa uma lista de aulas (ex: retorno de getAulasDoDia) nos períodos "dia" e "noite"
// do estúdio, no estilo Google Agenda; aulas fora dos horários oficiais caem em "noite"
// por padrão para nunca desaparecer da tela.
export function agruparAulasPorPeriodo(aulas) {
  const dia = aulas.filter((a) => HORARIOS_DIA.includes(a.horario));
  const noite = aulas.filter((a) => !HORARIOS_DIA.includes(a.horario));
  return { dia, noite };
}

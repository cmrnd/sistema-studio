import { parseISO, toISO } from "./date";
import { uid } from "./id";
import { STATUS_ELEGIVEL_REPOSICAO } from "../constants";

const UM_DIA_MS = 86400000;

// gera uma aula "pendente" para cada data entre o início e o término do plano que caia
// em algum dos dias contratados — cada dia pode ter seu próprio horário
// (`plano.horariosSemana`, ver features/planos/PlanoForm.jsx). É a fonte de todo o
// histórico de aulas do aluno (ver HistoricoAulasCard.jsx). Todo plano tem `dataFim`
// (auto-calculada ou preenchida manualmente — ver utils/planos.js), então não existe
// geração "em aberto"/rolante: a lista é sempre finita e conhecida no momento do salvar.
export function gerarAulasPlano(plano) {
  if (!plano.horariosSemana?.length || !plano.dataFim) return [];
  const porDia = new Map(plano.horariosSemana.map((h) => [h.diaSemana, h.horario]));
  const limite = parseISO(plano.dataFim);
  const aulas = [];
  for (let cursor = parseISO(plano.dataInicio); cursor <= limite; cursor = new Date(cursor.getTime() + UM_DIA_MS)) {
    const horario = porDia.get(cursor.getDay());
    if (horario) {
      aulas.push({
        id: uid("aula"), alunoId: plano.alunoId, planoId: plano.id,
        data: toISO(cursor), horario, status: "pendente",
        profissionalId: plano.profissionalPadraoId || null, observacao: "",
      });
    }
  }
  return aulas;
}

// mescla aulas recém-geradas no db sem duplicar quem já existe — a identidade de uma
// aula gerada é plano + data (nunca o horário, que pode ter sido ajustado manualmente
// no dia via moverHorarioMesmoDia).
function mesclarAulasGeradas(existentes, geradas) {
  const chaves = new Set(existentes.map((a) => `${a.planoId}_${a.data}`));
  const novas = geradas.filter((a) => !chaves.has(`${a.planoId}_${a.data}`));
  return novas.length ? [...existentes, ...novas] : existentes;
}

// garante que todo plano ativo tenha suas aulas previstas geradas — chamado ao carregar
// o db (ver DbContext.jsx) e ao salvar um plano novo (ver PlanosView.jsx/PlanosTab.jsx),
// pra nunca precisar cadastrar uma aula manualmente. Idempotente: repetir não duplica nada.
export function garantirAulasGeradas(db) {
  const aulas = (db.planos || [])
    .filter((p) => p.status === "ativo")
    .reduce((acc, p) => mesclarAulasGeradas(acc, gerarAulasPlano(p)), db.aulas || []);
  return aulas === db.aulas ? db : { ...db, aulas };
}

export function atualizarStatusAula(db, aulaId, status) {
  return { ...db, aulas: db.aulas.map((a) => (a.id === aulaId ? { ...a, status } : a)) };
}

export function atualizarAula(db, aulaId, patch) {
  return { ...db, aulas: db.aulas.map((a) => (a.id === aulaId ? { ...a, ...patch } : a)) };
}

// desmarca uma ou várias aulas de uma vez (ver features/agenda/OcorrenciaModal.jsx,
// ação "Desmarcar") — útil tanto pra uma única aula quanto quando um aluno vai ficar
// ausente por um período (ex.: viagem), sem repetir o processo aula por aula. O status
// vira "desmarcada" e continua assim até a reposição ser de fato agendada (ver
// criarReposicao) — só a aula NOVA criada ali nasce com status "Reposição"; a original
// nunca muda de status, só ganha o vínculo `reposicaoId`.
export function desmarcarAulas(db, aulaIds) {
  const idsSet = new Set(aulaIds);
  return { ...db, aulas: db.aulas.map((a) => (idsSet.has(a.id) ? { ...a, status: "desmarcada" } : a)) };
}

// aula elegível a gerar reposição: status de desmarque, ainda sem reposição vinculada, e
// ela mesma não é já uma reposição de outra aula — trava a regra "nunca reposição de
// reposição" (ver constants.js:STATUS_ELEGIVEL_REPOSICAO).
export function podeGerarReposicao(aula) {
  return STATUS_ELEGIVEL_REPOSICAO.includes(aula.status) && !aula.reposicaoId && !aula.origemAulaId;
}

// reverte uma ou várias aulas desmarcadas de volta pro estado "pendente" — desfaz o
// desmarque (ver desmarcarAulas) pra quando o aluno muda de ideia (ex.: desmarcou o mês
// inteiro por causa de uma viagem que acabou não acontecendo) e o horário ainda está
// livre. Só reverte quem ainda é elegível a gerar reposição (mesma regra de
// podeGerarReposicao): se a aula já ganhou uma reposição vinculada (`reposicaoId`), essa
// reposição já é uma aula própria e independente — reverter aqui não mexe nela, então
// simplesmente ignora a aula original nesse caso (fica como estava).
export function reverterDesmarque(db, aulaIds) {
  const idsSet = new Set(aulaIds);
  return {
    ...db,
    aulas: db.aulas.map((a) => (idsSet.has(a.id) && podeGerarReposicao(a) ? { ...a, status: "pendente" } : a)),
  };
}

// cria a aula de reposição vinculada à aula original (origemAulaId) e marca a original
// com a referência de volta (reposicaoId) — uma vez setado, a origem nunca mais aparece
// como elegível em podeGerarReposicao (trava de unicidade: 1 reposição por aula). A
// reposição herda o mesmo `planoId` da origem: nunca mistura aulas de planos diferentes.
// Nasce com status "reposicao" (não "pendente"): é assim que a Agenda distingue uma aula
// de reposição de uma aula normal do plano até ela acontecer (ver PresencasView.jsx).
export function criarReposicao(db, { origemAulaId, novaData, novoHorario, profissionalId, observacao }) {
  const origem = db.aulas.find((a) => a.id === origemAulaId);
  if (!origem || !podeGerarReposicao(origem)) return db;
  const novaAula = {
    id: uid("aula"), alunoId: origem.alunoId, planoId: origem.planoId,
    data: novaData, horario: novoHorario, status: "reposicao",
    profissionalId: profissionalId || null, observacao: observacao || "",
    origemAulaId: origem.id,
  };
  return {
    ...db,
    aulas: [
      ...db.aulas.map((a) => (a.id === origemAulaId ? { ...a, reposicaoId: novaAula.id } : a)),
      novaAula,
    ],
  };
}

// true se o aluno já tem qualquer aula no sistema (de qualquer plano, ou uma
// experimental anterior) — usado pra travar a aula experimental (ver
// criarAulaExperimental): ela só pode ser a primeira aula do aluno.
export function alunoTeveAlgumaAula(db, alunoId) {
  return db.aulas.some((a) => a.alunoId === alunoId);
}

// cria a aula experimental de um aluno — a única aula que pode ser agendada manualmente
// na Agenda em vez de vir de um plano (ver features/agenda/OcorrenciaModal.jsx,
// ação "Aula Experimental"): quando alguém chega no Studio pedindo informação, é
// oferecida uma aula avulsa pra conhecer o Pilates antes de fechar um plano. Não tem
// `planoId` porque ainda não existe nenhum plano nesse momento — o chamador já garante
// (via alunoTeveAlgumaAula) que essa é a primeira aula do aluno.
export function criarAulaExperimental(db, { alunoId, data, horario, profissionalId, observacao }) {
  const novaAula = {
    id: uid("aula"), alunoId, planoId: null, experimental: true,
    data, horario, status: "pendente",
    profissionalId: profissionalId || null, observacao: observacao || "",
  };
  return { ...db, aulas: [...db.aulas, novaAula] };
}

// move uma aula pra outro horário do MESMO dia (drag-and-drop na Agenda) — só se aplica a
// aulas ainda "pendente" (ver AulaTimelineDia.podeArrastar). Guarda o horário gerado
// originalmente na primeira vez que ela é movida, só para exibição ("originalmente às").
export function moverHorarioMesmoDia(db, aulaId, novoHorario) {
  return {
    ...db,
    aulas: db.aulas.map((a) => {
      if (a.id !== aulaId || a.horario === novoHorario) return a;
      return { ...a, horario: novoHorario, horarioOriginal: a.horarioOriginal || a.horario };
    }),
  };
}

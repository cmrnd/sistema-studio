import { uid } from "./id";

// aplica uma ocorrência (criação ou edição de um desmarque/reposição) sobre o db —
// usado hoje pelo salvar do OcorrenciaModal (ver AgendaView.jsx); pensado para
// também ser chamado, no futuro, por um handler de arrastar-e-soltar na Agenda
// (mover um card de aula para outro horário/data), sem duplicar a lógica de
// escrita de exceções.
export function aplicarOcorrencia(prev, payload) {
  const jaExistia = !!prev.exceptions[payload.key];
  // reposição avulsa (sem aula de origem, ver comentário em utils/agenda.js): a
  // "data" registrada no histórico é a própria data da reposição, já que o
  // primeiro token da chave sintética ("reposicao_...") não é uma data.
  const dataOriginal = payload.avulsa ? payload.novaData : payload.key.split("_")[0];
  // uma vez que uma aula vira reposição, essa marca fica pra sempre nessa
  // exceção — mesmo que depois ela seja desmarcada (aula perdida) — pra impedir
  // reagendar de novo a partir dela (regra: 1 reposição por aula de origem).
  const origemReposicao = prev.exceptions[payload.key]?.origemReposicao || payload.tipo === "reposicao";

  const exceptions = {
    ...prev.exceptions,
    [payload.key]: {
      tipo: payload.tipo, obs: payload.obs, obsReposicao: payload.obsReposicao, novaData: payload.novaData, novoHorario: payload.novoHorario,
      fisioterapeutaId: payload.fisioterapeutaId, origemReposicao, motivoDesmarque: payload.motivoDesmarque,
      avulsa: !!payload.avulsa,
      alunoId: payload.avulsa ? payload.alunoId : undefined,
    },
  };
  // sincronização automática Agenda -> Presenças: Desmarcou/Studio Desmarcou
  // nascem aqui e já ficam prontos na tela Presenças, sem ação adicional da
  // fisio. Reposição avulsa não tem "quem desmarcou" (não há aula original
  // sendo cancelada), então motivoDesmarque vem undefined e nada é sincronizado.
  const presencas = payload.motivoDesmarque
    ? { ...prev.presencas, [payload.key]: payload.motivoDesmarque }
    : prev.presencas;

  const alunos = prev.alunos.map((a) => {
    if (a.id !== payload.alunoId) return a;
    // consome 1 crédito de reposição só na criação (não em cada edição da
    // mesma reposição avulsa, ex.: trocar a nova data/horário depois).
    const creditoAtualizado = payload.avulsa && !jaExistia
      ? Math.max(0, (a.reposicoesDisponiveis || 0) - 1)
      : a.reposicoesDisponiveis;
    // trava de unicidade: cada ocorrência (identificada pela mesma exceptionKey)
    // só pode ter uma linha no histórico. Editar essa ocorrência de novo atualiza
    // essa mesma linha em vez de empilhar um novo registro pra ela.
    const existente = (a.historicoReposicoes || []).find((h) => h.exceptionKey === payload.key);
    const entrada = {
      id: existente?.id ?? uid("hr"), exceptionKey: payload.key,
      data: dataOriginal, horario: payload.horario, tipo: payload.tipo, obs: payload.obs,
      novaData: payload.novaData, novoHorario: payload.novoHorario, fisioterapeutaId: payload.fisioterapeutaId,
    };
    const historico = existente
      ? a.historicoReposicoes.map((h) => (h.exceptionKey === payload.key ? entrada : h))
      : [...(a.historicoReposicoes || []), entrada];
    return { ...a, reposicoesDisponiveis: creditoAtualizado, historicoReposicoes: historico };
  });

  return { ...prev, exceptions, presencas, alunos };
}

// move uma ocorrência pra outro horário do MESMO dia, sem tocar aulasFixas do
// aluno (o horário fixo do cadastro nunca muda) — usado pelo drag-and-drop da
// Agenda (ver AulaTimelineDia.jsx). Diferente de aplicarOcorrencia: não mexe em
// crédito de reposição, histórico ou db.presencas — a chave continua sendo a
// mesma de sempre (identidade = horário fixo original), só o horário exibido
// muda. Se o destino for igual ao horário original, remove a exceção em vez de
// guardar um "alterado" que na prática não mudou nada.
export function aplicarMovimentacaoHorario(prev, { exceptionKey, horarioOriginal, novoHorario }) {
  if (novoHorario === horarioOriginal) {
    const exceptions = { ...prev.exceptions };
    delete exceptions[exceptionKey];
    return { ...prev, exceptions };
  }
  return { ...prev, exceptions: { ...prev.exceptions, [exceptionKey]: { tipo: "horario_alterado", novoHorario } } };
}

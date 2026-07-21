import { parseISO, getIdade } from "./date";
import { HORARIOS_DIA, HORARIOS_NOITE } from "../constants";

// alunos que fazem aniversário hoje (usado no Dashboard)
export function getAniversariantesHoje(alunos, hojeISO) {
  const [, mm, dd] = hojeISO.split("-");
  return alunos
    .filter((a) => a.dataNascimento && a.dataNascimento.split("-")[1] === mm && a.dataNascimento.split("-")[2] === dd)
    .map((a) => ({ ...a, idade: getIdade(a.dataNascimento) }));
}

// as chaves de exceção têm o formato "AAAA-MM-DD_idDoAluno_HH:MM" — como o id
// do aluno pode conter "_" (ex: "al_002"), não dá pra usar split("_") ingênuo;
// a data é sempre o primeiro token e o horário é sempre o último.
function parseExceptionKey(key) {
  const parts = key.split("_");
  const data = parts[0];
  const horario = parts[parts.length - 1];
  const alunoId = parts.slice(1, -1).join("_");
  return { data, alunoId, horario };
}

// nome do fisioterapeuta responsável por uma exceção (desmarque/reposição), a partir
// do id gravado nela; usado só para exibição — o cálculo de pagamento vem depois.
function nomeFisio(db, fisioterapeutaId) {
  return db.users.find((u) => u.id === fisioterapeutaId)?.nome;
}

// monta a lista de aulas de um dia: aulas fixas + desmarques + reposições que caem
// nessa data. `presencaStatus` vem de `db.presencas` (chave = `item.key`) — status
// oficial da aula, registrado só pela tela Presenças (fonte única da verdade); aqui
// só é consumido/exibido, nunca inferido ou recalculado. `motivoDesmarque` (quem
// desmarcou: aluno ou studio, ver AgendaView.salvarOcorrencia) é a exceção a essa
// regra — Desmarcou/Studio Desmarcou nascem na Agenda e são sincronizados direto
// pra `db.presencas`, então já chegam preenchidos quando a fisio abre Presenças.
export function getAulasDoDia(db, dateISO) {
  const dow = parseISO(dateISO).getDay();
  const itens = [];
  db.alunos.filter((a) => a.status === "ativo").forEach((a) => {
    (a.aulasFixas || []).filter((af) => af.diaSemana === dow).forEach((af) => {
      const key = `${dateISO}_${a.id}_${af.horario}`;
      const exc = db.exceptions[key];
      const base = {
        key, exceptionKey: key, alunoId: a.id, alunoNome: a.nome, horario: af.horario, horarioOriginal: af.horario,
        modalidade: a.modalidade, instrutor: a.instrutor, responsavelFisioPadrao: a.responsavelFisio,
      };
      if (exc && (exc.tipo === "desmarcada" || exc.tipo === "reposicao")) {
        // a aula original continua aparecendo na própria data como "desmarcada" —
        // mesmo quando virou uma reposição (exc.tipo === "reposicao") — porque um
        // horário fixo desmarcado não pode sumir da Agenda, só passa a mostrar pra
        // onde foi remarcada (novaData/novoHorario). O bloco de destino (abaixo)
        // é quem aparece como "reposicao" no dia pra onde a aula foi.
        itens.push({
          ...base, status: "desmarcada", obs: exc.obs, obsReposicao: exc.obsReposicao, fisioterapeutaId: exc.fisioterapeutaId,
          fisioterapeutaNome: nomeFisio(db, exc.fisioterapeutaId), origemReposicao: exc.origemReposicao,
          novaData: exc.tipo === "reposicao" ? exc.novaData : undefined,
          novoHorario: exc.tipo === "reposicao" ? exc.novoHorario : undefined,
          motivoDesmarque: exc.motivoDesmarque,
          presencaStatus: db.presencas?.[key] || null,
        });
      } else if (exc && exc.tipo === "horario_alterado") {
        // ajuste pontual do dia (ex.: aluno antecipou/atrasou a aula hoje) — mesma
        // chave de sempre (identidade continua sendo o horário fixo original), só
        // o horário exibido muda. Não mexe em aulasFixas nem em crédito de
        // reposição (ver utils/ocorrencias.js).
        itens.push({ ...base, status: "horario_alterado", horario: exc.novoHorario, presencaStatus: db.presencas?.[key] || null });
      } else {
        itens.push({ ...base, status: "fixa", presencaStatus: db.presencas?.[key] || null });
      }
    });
  });
  Object.entries(db.exceptions).forEach(([key, exc]) => {
    if (exc.tipo === "reposicao" && exc.novaData === dateISO) {
      // reposição avulsa (desacoplada de aula fixa, ver utils/ocorrencias.js): não
      // existe ocorrência de origem, então alunoId vem explícito da própria exceção
      // — nunca de parseExceptionKey, que não sabe separar o sufixo aleatório da
      // chave sintética ("reposicao_alunoId_xxxxx") em data/alunoId/horário.
      const { alunoId, origData, horarioOriginal } = exc.avulsa
        ? { alunoId: exc.alunoId, origData: undefined, horarioOriginal: undefined }
        : (() => { const p = parseExceptionKey(key); return { alunoId: p.alunoId, origData: p.data, horarioOriginal: p.horario }; })();
      const aluno = db.alunos.find((a) => a.id === alunoId);
      if (aluno) {
        const chaveReposicao = key + "_rep";
        itens.push({
          key: chaveReposicao, exceptionKey: key, alunoId, alunoNome: aluno.nome,
          horario: exc.novoHorario || "—", horarioOriginal, modalidade: aluno.modalidade, instrutor: aluno.instrutor,
          responsavelFisioPadrao: aluno.responsavelFisio, status: "reposicao", origemData: origData, obs: exc.obs,
          obsReposicao: exc.obsReposicao, avulsa: !!exc.avulsa,
          novaData: dateISO, novoHorario: exc.novoHorario, fisioterapeutaId: exc.fisioterapeutaId, fisioterapeutaNome: nomeFisio(db, exc.fisioterapeutaId),
          origemReposicao: exc.origemReposicao, motivoDesmarque: exc.motivoDesmarque,
          presencaStatus: db.presencas?.[chaveReposicao] || null,
        });
      }
    }
  });
  return itens.sort((a, b) => (a.horario || "").localeCompare(b.horario || ""));
}

// conta quantas aulas com presença registrada ("presenca") um aluno já teve,
// percorrendo db.presencas — usado só pelo card "Resumo" da Ficha do Aluno.
// cada chave pode ser: a aula de origem ("AAAA-MM-DD_alunoId_horario"), o destino
// de uma reposição ligada a uma origem (mesmo formato + "_rep") ou o destino de
// uma reposição avulsa ("reposicao_alunoId_xxxxx_rep") — só esse último precisa
// olhar a exceção por trás pra descobrir o alunoId, os outros dois já têm o id
// posicionado corretamente pra parseExceptionKey.
export function contarAulasRealizadas(db, alunoId) {
  return Object.entries(db.presencas || {}).filter(([key, status]) => {
    if (status !== "presenca") return false;
    const semSufixo = key.endsWith("_rep") ? key.slice(0, -4) : key;
    const exc = db.exceptions[semSufixo];
    const dono = exc?.avulsa ? exc.alunoId : parseExceptionKey(semSufixo).alunoId;
    return dono === alunoId;
  }).length;
}

// agrupa uma lista de aulas (ex: retorno de getAulasDoDia) nos períodos "dia" e "noite"
// do estúdio, no estilo Google Agenda; aulas fora dos horários oficiais caem em "noite"
// por padrão para nunca desaparecer da tela.
export function agruparAulasPorPeriodo(aulas) {
  const dia = aulas.filter((a) => HORARIOS_DIA.includes(a.horario));
  const noite = aulas.filter((a) => !HORARIOS_DIA.includes(a.horario));
  return { dia, noite };
}

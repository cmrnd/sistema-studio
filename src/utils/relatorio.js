import { AULA_STATUS } from "../constants";
import { formatDateBR } from "./date";
import { getNomePlano } from "./planos";

// monta o resumo estruturado de um plano de um aluno, direto de `db.aulas` (fonte
// única da verdade — ver utils/aulas.js): cada aula do plano vira uma linha do
// histórico, e os totais são contagens reais, não mais estimativas. Pensado pra virar
// uma consulta real (ex.: relatorioService.getPlano(planoId)) quando existir backend —
// por isso já devolve o formato pronto pra tela.
export function getRelatorioPlano(aluno, plano, db) {
  const aulasPlano = plano
    ? [...db.aulas].filter((a) => a.planoId === plano.id).sort((a, b) => a.data.localeCompare(b.data))
    : [];

  const historico = aulasPlano.map((a) => {
    // reposição vinculada a esta aula (quando ela foi desmarcada e já foi reagendada) e,
    // no sentido contrário, a aula de origem (quando esta própria linha É a reposição).
    const reposicao = a.reposicaoId ? db.aulas.find((r) => r.id === a.reposicaoId) : null;
    const origem = a.origemAulaId ? db.aulas.find((o) => o.id === a.origemAulaId) : null;
    return {
      id: a.id,
      data: a.data,
      horario: a.horario || null,
      status: a.status,
      motivo: a.observacao || null,
      origemData: origem?.data || null,
      novaData: reposicao?.data || null,
      novoHorario: reposicao?.horario || null,
    };
  });

  const contagens = {
    presencas: aulasPlano.filter((a) => a.status === "presenca").length,
    faltas: aulasPlano.filter((a) => a.status === "falta").length,
    // "desmarcada" é o status que o desmarque na Agenda já grava (Desmarcou e Studio
    // Desmarcou foram unificados nesse único status — ver constants.js:AULA_STATUS):
    // a aula não vai acontecer e fica pendente até ganhar uma nova data.
    pendentesReposicao: aulasPlano.filter((a) => a.status === "desmarcada").length,
    desmarquesUltimaHora: aulasPlano.filter((a) => a.status === "desmarcou_ultima_hora").length,
    reposicoes: aulasPlano.filter((a) => !!a.origemAulaId).length,
    aulasDisponiveis: aulasPlano.filter((a) => a.status === "pendente").length,
  };

  return {
    aluno: { nome: aluno.nome },
    plano: {
      nome: plano ? getNomePlano(plano) : null,
      dataInicio: plano?.dataInicio ?? null,
      dataFim: plano?.dataFim ?? null,
    },
    resumo: {
      previstas: aulasPlano.length || null,
      realizadas: plano ? contagens.presencas : null,
      restantes: plano ? contagens.aulasDisponiveis : null,
    },
    historico,
    contagens,
  };
}

const LINHA = "----------------------------------------";

// versão em texto simples do relatório, pronta para copiar e enviar ao aluno
// (WhatsApp, e-mail etc.) — futura exportação em PDF pode reaproveitar os
// mesmos dados de `getRelatorioPlano`, só trocando a formatação de saída.
export function gerarTextoRelatorioPlano(relatorio) {
  const { aluno, plano, resumo, historico, contagens } = relatorio;

  const linhasHistorico = historico.length === 0
    ? ["Nenhuma aula registrada no plano atual."]
    : historico.map((h) => {
        const label = AULA_STATUS.find((s) => s.id === h.status)?.label || h.status;
        const partes = [`${formatDateBR(h.data)}${h.horario ? ` ${h.horario}` : ""} — ${label}`];
        if (h.origemData) partes.push(`  Reposição referente à aula de ${formatDateBR(h.origemData)}`);
        if (h.novaData) partes.push(`  → reposição agendada para ${formatDateBR(h.novaData)} ${h.novoHorario || ""}`.trimEnd());
        if (h.motivo) partes.push(`  Observação: ${h.motivo}`);
        return partes.join("\n");
      });

  return `RELATÓRIO DO PLANO ATUAL
${LINHA}
Aluno: ${aluno.nome}
Plano: ${plano.nome || "sem plano ativo"}
Início: ${plano.dataInicio ? formatDateBR(plano.dataInicio) : "—"}
Término: ${plano.dataFim ? formatDateBR(plano.dataFim) : "prazo indeterminado"}

RESUMO DO PLANO
${LINHA}
Aulas previstas: ${resumo.previstas ?? "—"}
Aulas realizadas: ${resumo.realizadas ?? "—"}
Aulas restantes: ${resumo.restantes ?? "—"}

HISTÓRICO CRONOLÓGICO
${LINHA}
${linhasHistorico.join("\n")}

RESUMO FINAL
${LINHA}
Presenças: ${contagens.presencas ?? "—"}
Faltas: ${contagens.faltas ?? "—"}
Aguardando reposição: ${contagens.pendentesReposicao ?? "—"}
Desmarcações de última hora: ${contagens.desmarquesUltimaHora ?? "—"}
Reposições realizadas: ${contagens.reposicoes ?? "—"}
Aulas ainda disponíveis: ${contagens.aulasDisponiveis ?? "—"}`;
}

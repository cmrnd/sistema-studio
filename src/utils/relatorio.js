import { PRESENCA_STATUS } from "../constants";
import { formatDateBR } from "./date";

// combina os status de presença (Presença/Falta/Desmarcou/...) com "Reposição" —
// que vem do histórico de reposições/desmarques da Agenda, não da tela Presenças —
// num único vocabulário de exibição pro relatório do plano.
export const STATUS_RELATORIO = [
  ...PRESENCA_STATUS,
  { id: "reposicao", label: "Reposição", color: "#1D7A74", bg: "#DCEEEC" },
];

// monta o resumo estruturado do plano atual de um aluno, a partir do que já existe
// no sistema (aluno + contrato ativo). Pensado pra virar uma consulta real (ex.:
// relatorioService.getPlanoAtual(alunoId)) quando existir backend — por isso já
// devolve o formato pronto pra tela, com os totais calculados aqui, não espalhados
// pelo componente.
//
// Presença/falta e a duração exata do plano (aulas realizadas/restantes) ainda não
// têm uma fonte de dados persistida no sistema — a tela Presenças hoje só guarda o
// status em memória (ver comentário em PresencasView.jsx), não no banco — por isso
// esses campos vêm como `null` em vez de um número inventado, até essa integração
// existir. Desmarques e reposições já são reais: vêm do histórico do aluno.
export function getRelatorioPlano(aluno, contrato) {
  const historico = [...(aluno.historicoReposicoes || [])]
    .sort((a, b) => a.data.localeCompare(b.data))
    .map((h) => ({
      id: h.id,
      data: h.data,
      // entradas antigas (seed ou registradas antes desta versão) podem não ter
      // o horário salvo — nesse caso a tela mostra "—" em vez de quebrar.
      horario: h.horario || null,
      status: h.tipo === "reposicao" ? "reposicao" : "desmarcou",
      motivo: h.obs || null,
      novaData: h.tipo === "reposicao" ? h.novaData : null,
      novoHorario: h.tipo === "reposicao" ? h.novoHorario : null,
    }));

  return {
    aluno: { nome: aluno.nome },
    plano: {
      nome: contrato?.planoNome ?? null,
      dataInicio: contrato?.dataInicio ?? null,
      dataFim: contrato?.dataFim ?? null,
    },
    resumo: {
      previstas: contrato?.totalAulas ?? null,
      realizadas: null,
      restantes: null,
    },
    historico,
    contagens: {
      presencas: null,
      faltas: null,
      desmarques: historico.filter((h) => h.status === "desmarcou").length,
      desmarquesUltimaHora: null,
      studioDesmarcou: null,
      reposicoes: historico.filter((h) => h.status === "reposicao").length,
      aulasDisponiveis: null,
    },
  };
}

const LINHA = "----------------------------------------";

// versão em texto simples do relatório, pronta para copiar e enviar ao aluno
// (WhatsApp, e-mail etc.) — futura exportação em PDF pode reaproveitar os
// mesmos dados de `getRelatorioPlano`, só trocando a formatação de saída.
export function gerarTextoRelatorioPlano(relatorio) {
  const { aluno, plano, resumo, historico, contagens } = relatorio;

  const linhasHistorico = historico.length === 0
    ? ["Nenhuma ocorrência registrada no plano atual."]
    : historico.map((h) => {
        const label = STATUS_RELATORIO.find((s) => s.id === h.status)?.label || h.status;
        const partes = [`${formatDateBR(h.data)}${h.horario ? ` ${h.horario}` : ""} — ${label}`];
        if (h.status === "reposicao" && h.novaData) partes.push(`  → remarcada para ${formatDateBR(h.novaData)} ${h.novoHorario || ""}`.trimEnd());
        if (h.motivo) partes.push(`  Motivo: ${h.motivo}`);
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
Desmarcações: ${contagens.desmarques ?? "—"}
Desmarcações de última hora: ${contagens.desmarquesUltimaHora ?? "—"}
Studio desmarcou: ${contagens.studioDesmarcou ?? "—"}
Reposições realizadas: ${contagens.reposicoes ?? "—"}
Aulas ainda disponíveis: ${contagens.aulasDisponiveis ?? "—"}`;
}

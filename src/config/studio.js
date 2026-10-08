// configuração do studio — valores que mudam de um studio para outro. Ainda não
// existe tela de configurações: por enquanto é só editar aqui. Na integração com o
// backend, esses valores passam a vir do cadastro de cada studio no banco.
export const CONFIG_STUDIO = {
  // nome exibido no cabeçalho dos relatórios exportados (tela Dashboard)
  nome: "Pilates Juliana Barros",
  // horário de funcionamento: início e fim da grade do dia no Calendário, com uma
  // linha a cada `intervaloMinutos` (ex: 06:00–22:00 de 60 em 60 min → marcas de
  // 06:00 a 21:00, grade terminando às 22:00). Aula fora disso estende a grade.
  horarioAbertura: "06:00",
  horarioFechamento: "22:00",
  intervaloMinutos: 60,
  // duração de cada aula — define a altura do card na grade (ex: 18:15 ocupa até 19:15).
  // Ainda não existe duração por aula no banco; quando existir, ela substitui este padrão.
  duracaoAulaMinutos: 60,
  // ao arrastar uma aula na grade, o novo horário "encaixa" de quantos em quantos minutos
  passoArrasteMinutos: 15,
  // salário das fisioterapeutas (tela Dashboard): valor pago por aula dada, ou seja,
  // por aula com Presença registrada em Frequência com ela como profissional.
  // VALOR DE EXEMPLO — ajuste para o valor combinado com as profissionais.
  valorAulaFisioterapeuta: 30,
};

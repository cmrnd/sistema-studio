import { Home, Users, HeartPulse, DollarSign, LayoutDashboard } from "lucide-react";

export const DIAS_SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export const DIAS_SEMANA_ABREV = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];
export const MODALIDADES = ["Pilates Aparelhos"];

// perguntas do formulário de anamnese (pré-cadastro do aluno) — única fonte da
// redação exata, reaproveitada tanto no cadastro (AlunoForm) quanto na consulta
// (FichaAluno), pra nunca duplicar (e arriscar divergir) o texto. `tipo` é só um
// hint de widget pro formulário (toggle Sim/Não, número 0-10, texto de uma
// linha ou textarea) — não afeta a pergunta em si.
export const ANAMNESE_PERGUNTAS = [
  { campo: "jaPraticouPilates", label: "Você já praticou Pilates antes?", tipo: "toggle" },
  { campo: "regiaoDor", label: "Em qual região do corpo você sente dor?", tipo: "texto" },
  { campo: "intensidadeDor", label: "Qual a intensidade da dor, de 0 a 10?", tipo: "numero" },
  { campo: "tempoDor", label: "Há quanto tempo essa dor começou?", tipo: "texto" },
  { campo: "pioraDor", label: "O que piora a dor?", tipo: "texto" },
  { campo: "melhoraDor", label: "O que ajuda a melhorar a dor?", tipo: "texto" },
  { campo: "condicaoSaude", label: "Você possui alguma condição de saúde que devemos considerar para o seu atendimento?", tipo: "textarea" },
  { campo: "restricaoMedica", label: "Há alguma restrição médica ou condição importante que não apareceu nas perguntas acima?", tipo: "textarea" },
  { campo: "objetivoPilates", label: "Qual é o seu principal objetivo com o Pilates?", tipo: "textarea" },
  { campo: "comoConheceuStudio", label: "Como você conheceu o Studio?", tipo: "texto" },
];

// horários oficiais de aula do estúdio, usados no agrupamento "dia/noite" da Home e nas opções de aulas fixas
export const HORARIOS_DIA = ["07:00", "08:00", "09:00", "10:00", "11:00"];
export const HORARIOS_NOITE = ["15:00", "16:00", "17:00", "18:15", "19:15", "20:15"];
export const HORARIOS_OFICIAIS = [...HORARIOS_DIA, ...HORARIOS_NOITE];

// turnos usados no seletor da tela Hoje e da tela de Frequência (um período por vez)
export const TURNOS = [
  { id: "manha", label: "Manhã" },
  { id: "tarde", label: "Tarde / Noite" },
];

// horários oficiais por turno usados no seletor de "Novo horário" da reposição
// (OcorrenciaModal). A lista de horários do Calendário não usa mais isto — ela vem
// do horário de funcionamento em config/studio.js. Fixos no front-end nesta etapa; no futuro
// virão do banco de dados — por isso ficam isolados aqui em vez de reaproveitar
// HORARIOS_DIA/HORARIOS_NOITE, que servem outras telas (Alunos, Home) e não devem mudar.
export const HORARIOS_TURNO = {
  manha: ["07:00", "08:00", "09:00", "10:00", "11:00"],
  tarde: ["15:00", "16:00", "17:00", "18:15", "19:15"],
};

// status possíveis de uma aula (db.aulas[].status), na ordem em que aparecem no menu do
// botão — "pendente" é o estado inicial de toda aula gerada a partir do plano: ela já
// nasce "agendada" na prática (o horário existe desde a criação do plano), então o que
// esse status realmente significa é "ainda sem status definitivo, aguardando registro na
// tela Presenças". "Desmarcou" e "Studio Desmarcou" eram dois status separados na Agenda,
// mas os dois sempre significavam a mesma coisa na prática (a aula não vai acontecer e
// fica pendente de reposição) — por isso foram unificados num único status "Desmarcada"
// (ver features/agenda/OcorrenciaModal.jsx). "Desmarcada" é o estado da aula ORIGINAL
// enquanto não existir uma reposição agendada pra ela; "Reposição" é o estado da aula NOVA
// criada quando a reposição é de fato marcada na Agenda (ver utils/aulas.js:criarReposicao)
// — a origem nunca "vira" reposição, ela só ganha um vínculo (`reposicaoId`) pra a aula nova.
// Os demais (Presença/Falta/Desmarcou Última Hora) continuam exclusivos da tela Presenças.
export const AULA_STATUS = [
  { id: "pendente", label: "Pendente", color: "#3B6FA0", bg: "#DDE7F2" },
  { id: "presenca", label: "Presença", color: "#2E7D32", bg: "#E1F0E1" },
  { id: "falta", label: "Falta", color: "#B3261E", bg: "#FBE4E2" },
  { id: "desmarcada", label: "Desmarcada", color: "#B26A00", bg: "#FBEBD2" },
  { id: "reposicao", label: "Reposição", color: "#6A4FB2", bg: "#EAE3F7" },
  { id: "desmarcou_ultima_hora", label: "Desmarcou Última Hora", color: "#8C1D18", bg: "#F6DAD8" },
];

// status de aula elegíveis a gerar reposição (ver utils/aulas.js:criarReposicao) — a
// aula precisa estar cancelada e ainda sem reposição vinculada; Falta nunca gera
// reposição (aula simplesmente perdida).
export const STATUS_ELEGIVEL_REPOSICAO = ["desmarcada", "desmarcou_ultima_hora"];

// fisio responsável por um aluno (cadastro/edição, ver AlunoForm.jsx) — "ambas" existe
// porque Thais e Juliana às vezes dividem o acompanhamento do mesmo aluno; quem tem esse
// valor aparece na lista de responsabilidade das duas na tela Fisio, não só de uma (ver
// features/fisio/FisioView.jsx).
export const RESPONSAVEIS_FISIO = [
  { id: "thais", label: "Thais" },
  { id: "juliana", label: "Juliana" },
  { id: "ambas", label: "Thais e Juliana" },
];

// tipos de plano disponíveis no cadastro (ver features/planos/PlanoForm.jsx) — `meses`
// é usado por utils/planos.js:calcularDataFimPlano pra sugerir a data de término
// automaticamente; "personalizado" não tem duração fixa (`meses: null`), então a data
// de término precisa ser preenchida manualmente.
export const TIPOS_PLANO = [
  { id: "mensal", label: "Mensal", meses: 1 },
  { id: "trimestral", label: "Trimestral", meses: 3 },
  { id: "semestral", label: "Semestral", meses: 6 },
  { id: "anual", label: "Anual", meses: 12 },
  { id: "personalizado", label: "Personalizado", meses: null },
];

// frequência semanal do plano — só informativo/exibição (ver features/planos/PlanoForm.jsx);
// quem efetivamente gera as aulas é `plano.horariosSemana`, não este campo.
export const FREQUENCIA_SEMANAL = [
  { id: "1x", label: "1x por semana" },
  { id: "2x", label: "2x por semana" },
  { id: "3x", label: "3x por semana" },
  { id: "4x", label: "4x por semana" },
  { id: "livre", label: "Livre" },
];

export const FERIADOS = [
  { data: "2026-01-01", nome: "Confraternização Universal" },
  { data: "2026-02-16", nome: "Carnaval" },
  { data: "2026-02-17", nome: "Carnaval" },
  { data: "2026-04-03", nome: "Paixão de Cristo" },
  { data: "2026-04-21", nome: "Tiradentes" },
  { data: "2026-05-01", nome: "Dia do Trabalho" },
  { data: "2026-06-04", nome: "Corpus Christi" },
  { data: "2026-09-07", nome: "Independência do Brasil" },
  { data: "2026-10-12", nome: "Nossa Senhora Aparecida" },
  { data: "2026-11-02", nome: "Finados" },
  { data: "2026-11-15", nome: "Proclamação da República" },
  { data: "2026-11-20", nome: "Consciência Negra" },
  { data: "2026-12-25", nome: "Natal" },
  { data: "2027-01-01", nome: "Confraternização Universal" },
];

const TODOS_OS_PAPEIS = ["admin", "instrutor", "fisio"];

// menu lateral: menus principais (expansíveis) com seus submenus. Cada submenu é
// uma tela — o `id` é o que fica em `view` no App.jsx e no hash da URL
// (ex: #/alunos-presencas). `roles` só simula a visibilidade por perfil no
// front-end; a permissão de verdade vai ser validada no backend na integração.
// Um menu principal some sozinho quando nenhum submenu dele é visível pro papel
// (ver utils/navegacao.js:getMenusDoPapel). Menu sem `itens` (ex: Dashboard) não tem
// submenus: ele mesmo é a tela, com seus próprios `roles`.
export const NAV_MENUS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["admin"] },
  {
    id: "inicio", label: "Agenda", icon: Home,
    itens: [
      { id: "agenda-dia", label: "Hoje", roles: TODOS_OS_PAPEIS },
      { id: "agenda", label: "Calendário", roles: TODOS_OS_PAPEIS },
    ],
  },
  {
    id: "alunos", label: "Alunos", icon: Users,
    itens: [
      { id: "alunos-cadastro", label: "Cadastro de alunos", roles: TODOS_OS_PAPEIS },
      { id: "alunos-presencas", label: "Frequência", roles: TODOS_OS_PAPEIS },
      { id: "alunos-planos", label: "Planos e pacotes", roles: TODOS_OS_PAPEIS },
      { id: "alunos-reposicoes", label: "Reposições", roles: ["admin"] },
    ],
  },
  {
    id: "fisios", label: "Fisioterapeutas", icon: HeartPulse,
    itens: [
      { id: "fisios-cadastro", label: "Lista de fisioterapeutas", roles: TODOS_OS_PAPEIS },
      { id: "fisios-acompanhamento", label: "Evolução dos pacientes", roles: TODOS_OS_PAPEIS },
    ],
  },
  {
    id: "financeiro", label: "Financeiro", icon: DollarSign,
    itens: [
      { id: "financeiro-pagamentos", label: "Mensalidades", roles: ["admin"] },
      { id: "financeiro-contas", label: "Despesas do studio", roles: ["admin"] },
    ],
  },
];

// tela aberta ao entrar no sistema e destino do redirecionamento quando o perfil
// não tem acesso à tela pedida
export const VIEW_PADRAO = "agenda-dia";

export const PAPEL_LABEL = { admin: "Administração", instrutor: "Instrutor(a)", fisio: "Fisioterapeuta" };

// versão bumped a cada mudança de formato do db salvo (localStorage) — assim o
// app descarta dados antigos incompatíveis e recarrega o seed sozinho, sem
// precisar que cada usuário apague o storage manualmente pelo DevTools. v3:
// adiciona `presencas` (status oficial da aula, definido na tela Presenças). v4:
// limpa exceções/presenças/histórico acumulados em testes, pra validar do zero
// as regras novas (sincronização Agenda->Presenças, capacidade máxima de horário).
// v5: adiciona `reposicoesDisponiveis` ao aluno e o esquema de reposição avulsa
// (`exceptions[...].avulsa`/`.alunoId`) — reseed necessário pra os créditos de
// exemplo aparecerem. v6: substitui aulasFixas/exceptions/presencas/
// historicoReposicoes/reposicoesDisponiveis por `db.aulas` (histórico de aulas
// gerado a partir do contrato — ver utils/aulas.js) — mudança incompatível de
// formato, reseed necessário. v7: renomeia `contratos` para `planos` e formaliza
// tipo/frequência/horário-por-dia/profissional padrão (ver utils/planos.js);
// `aula.contratoId` vira `aula.planoId` — reseed necessário. v8: unifica os status
// "desmarcou" e "studio_desmarcou" num único "reposicao" (ver AULA_STATUS) — reseed
// necessário pra não sobrar aula com status antigo que o app não reconhece mais. v9:
// renomeia o status "agendada" para "pendente" (mesmo estado, nome mais fiel ao que
// ele significa: aguardando registro em Presenças) — reseed necessário. v10: separa o
// status único "reposicao" em dois — "desmarcada" (aula original cancelada, sem
// reposição vinculada ainda) e "reposicao" (a aula nova, só quando a reposição é de
// fato agendada) — reseed necessário pra não sobrar aula com o significado antigo de
// "reposicao" (cancelada) misturado com o novo (aula de reposição agendada).
export const STORAGE_KEY = "studio_db_v10";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Edit2, GripVertical } from "lucide-react";
import { C } from "../../theme";
import { Badge, PresencaStatusBadge } from "../../components/ui";
import { AULA_STATUS } from "../../constants";
import { CONFIG_STUDIO } from "../../config/studio";
import { formatDateBR, horarioEmMinutos, minutosEmHorario } from "../../utils/date";
import { getStatusDaAula } from "../../utils/statusDia";
import { CAPACIDADE_MAXIMA_HORARIO, horarioLotadoEmAulas } from "../../utils/ocupacao";

// altura de um intervalo da grade (de `intervaloMinutos` em `intervaloMinutos`, ver
// config/studio.js) — tudo na grade é posicionado em pixels a partir daqui
const ALTURA_INTERVALO = 56;
const LARGURA_HORARIOS = 42;
// largura mínima de uma coluna de aula: com muitas aulas sobrepostas numa tela
// estreita, a grade ganha rolagem horizontal em vez de espremer os cards
const LARGURA_MIN_COLUNA = 120;

const { intervaloMinutos, duracaoAulaMinutos, passoArrasteMinutos } = CONFIG_STUDIO;
const PX_POR_MINUTO = ALTURA_INTERVALO / intervaloMinutos;

// distribui as aulas em colunas, como no Google Agenda: aulas que se sobrepõem no
// tempo (mesmo horário, ou 18:00 e 18:15) ficam lado a lado dividindo a largura;
// aulas que não se sobrepõem a nenhuma outra ocupam a largura toda.
function posicionarAulas(aulas) {
  const itens = aulas
    .map((a, ordem) => {
      const inicio = horarioEmMinutos(a.horario);
      return { a, ordem, inicio, fim: inicio + duracaoAulaMinutos };
    })
    .sort((x, y) => x.inicio - y.inicio || x.ordem - y.ordem);

  const resultado = [];
  let grupo = [];
  let fimDoGrupo = -Infinity;
  function fecharGrupo() {
    const fimPorColuna = [];
    grupo.forEach((item) => {
      let coluna = fimPorColuna.findIndex((fim) => fim <= item.inicio);
      if (coluna === -1) { coluna = fimPorColuna.length; fimPorColuna.push(0); }
      fimPorColuna[coluna] = item.fim;
      item.coluna = coluna;
    });
    grupo.forEach((item) => resultado.push({ ...item, totalColunas: fimPorColuna.length }));
    grupo = [];
  }
  itens.forEach((item) => {
    if (grupo.length > 0 && item.inicio >= fimDoGrupo) fecharGrupo();
    grupo.push(item);
    fimDoGrupo = Math.max(fimDoGrupo, item.fim);
  });
  if (grupo.length > 0) fecharGrupo();
  return resultado;
}

// card de uma aula na grade (duas linhas: aluno + ações; status + horário · modalidade
// · profissional). A altura acompanha a duração da aula. Clicar abre a edição da aula
// (status, profissional, observação e reposição). Os detalhes de reposição ficam no
// tooltip (`titulo`) pra não aumentar o card.
//
// a cor da borda e o badge de status vêm direto de `a.status` (cada aula é um registro
// real — ver utils/aulas.js), sempre presente (toda aula nasce "pendente").
//
// `somenteLeitura` (tela Hoje): sem clique, sem arraste e sem os ícones de ação.
// `ocultarStatusPendente` (tela Hoje): só mostra o badge quando a aula já tem um status
// definitivo, como a tela Hoje sempre fez.
function BlocoAula({ a, style, somenteLeitura, ocultarStatusPendente, onEditar, onIniciarArraste, onFinalizarArraste }) {
  const statusAula = getStatusDaAula(a);
  const cor = statusAula?.color || C.border;
  const ehReposicao = !!a.origemAulaId;
  // só dá pra arrastar uma aula ainda "pendente" (sem status definitivo registrado) —
  // não faz sentido mover uma aula já concluída/desmarcada de horário.
  const podeArrastar = !somenteLeitura && a.status === "pendente";
  const fim = minutosEmHorario(horarioEmMinutos(a.horario) + duracaoAulaMinutos);
  const titulo = [
    `${a.horario} – ${fim}`,
    a.observacao || null,
    ehReposicao && a.origemData ? `reposição da aula de ${formatDateBR(a.origemData)}` : null,
    a.reposicaoData ? `reposição em ${formatDateBR(a.reposicaoData)}${a.reposicaoHorario ? " " + a.reposicaoHorario : ""}` : null,
    a.profissionalNome ? `profissional: ${a.profissionalNome}` : null,
    podeArrastar ? "arraste para mudar o horário de hoje" : null,
  ].filter(Boolean).join(" · ");
  const detalhes = [a.horario, a.modalidade, a.profissionalNome].filter(Boolean).join(" · ");

  return (
    <div
      onClick={somenteLeitura ? undefined : () => onEditar(a)}
      title={titulo}
      className={somenteLeitura ? undefined : "ss-bloco-aula"}
      draggable={podeArrastar}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", a.key);
        onIniciarArraste(a);
      }}
      onDragEnd={() => onFinalizarArraste()}
      // `lineHeight` explícito: sem ele o card herda o line-height fixo de 26px do
      // :root (index.css) e o conteúdo estoura a altura da aula. Conteúdo centralizado
      // na vertical pra ficar alinhado mesmo se a duração da aula mudar.
      style={{
        ...style, position: "absolute", overflow: "hidden", padding: "4px 8px", borderRadius: 8,
        display: "flex", flexDirection: "column", justifyContent: "center", gap: 3, lineHeight: 1.3,
        background: C.bg, borderLeft: `3px solid ${cor}`, cursor: somenteLeitura ? "default" : podeArrastar ? "grab" : "pointer",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
        <div style={{ minWidth: 0, fontSize: 12, fontWeight: 700, color: C.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.alunoNome}</div>
        {!somenteLeitura && (
          <div style={{ display: "flex", alignItems: "center", gap: 3, flexShrink: 0 }}>
            {podeArrastar && <GripVertical size={12} color={C.inkSoft} style={{ cursor: "grab" }} />}
            <Edit2 size={11} color={C.inkSoft} />
          </div>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
        {!(ocultarStatusPendente && a.status === "pendente") && <PresencaStatusBadge status={a.status} options={AULA_STATUS} />}
        {ehReposicao && <Badge tone="accent">Reposição</Badge>}
        <span className="ss-mono" style={{ minWidth: 0, fontSize: 10.5, color: C.inkSoft, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{detalhes}</span>
      </div>
    </div>
  );
}

// grade do dia selecionado no Calendário, no estilo do Google Agenda: cada intervalo
// (ex: 1 hora) tem altura fixa e a aula é posicionada pelo horário real — 18:15
// começa um quarto abaixo da linha das 18:00 e ocupa a duração da aula. A grade vai
// do horário de abertura ao de fechamento (config/studio.js) e se estende sozinha se
// houver aula fora desse intervalo, pra nenhuma aula ficar escondida.
//
// Arrastar uma aula ainda "pendente" e soltar na grade muda o horário dela no MESMO
// dia (ver utils/aulas.js:moverHorarioMesmoDia); o novo horário é a posição do
// ponteiro arredondada de `passoArrasteMinutos` em `passoArrasteMinutos`.
//
// Duplo clique num espaço vazio da grade abre o modal de ocorrência já com esse
// horário (arredondado pra baixo de `passoArrasteMinutos` em `passoArrasteMinutos`).
//
// Ao montar, rola a grade até o horário atual (se `ehHoje`) ou até a primeira aula do
// dia — o AgendaView remonta este componente a cada dia selecionado (`key`).
//
// A tela Hoje (Dashboard.jsx) reaproveita a mesma grade só pra visualizar:
// `somenteLeitura` desliga clique, arraste e duplo clique; `semRolagem` mostra o dia
// inteiro de uma vez, sem barra de rolagem vertical (a página é que rola).
export function AulaTimelineDia({
  aulas, ehHoje, onEditar, onMoverAula, onNovaOcorrencia,
  somenteLeitura = false, ocultarStatusPendente = false, semRolagem = false, textoVazio = "Sem aulas nesta data.",
}) {
  const [itemArrastado, setItemArrastado] = useState(null);
  const [horarioSobrevoado, setHorarioSobrevoado] = useState(null);
  const [erro, setErro] = useState(null);
  const [agora, setAgora] = useState(() => new Date());
  const listaRef = useRef(null);
  const jaRolouRef = useRef(false);

  // atualiza a linha do horário atual a cada minuto (só importa quando o dia é hoje)
  useEffect(() => {
    if (!ehHoje) return;
    const timer = setInterval(() => setAgora(new Date()), 60000);
    return () => clearInterval(timer);
  }, [ehHoje]);

  // limites da grade: expediente do studio, alargado (até o intervalo cheio mais
  // próximo) se alguma aula começar antes da abertura ou terminar depois do fechamento
  const inicios = aulas.map((a) => horarioEmMinutos(a.horario));
  const inicioGrade = Math.floor(Math.min(horarioEmMinutos(CONFIG_STUDIO.horarioAbertura), ...inicios) / intervaloMinutos) * intervaloMinutos;
  const fimGrade = Math.ceil(Math.max(horarioEmMinutos(CONFIG_STUDIO.horarioFechamento), ...inicios.map((m) => m + duracaoAulaMinutos)) / intervaloMinutos) * intervaloMinutos;
  const alturaGrade = (fimGrade - inicioGrade) * PX_POR_MINUTO;
  const topoDe = (minutos) => (minutos - inicioGrade) * PX_POR_MINUTO;

  const marcas = [];
  for (let m = inicioGrade; m < fimGrade; m += intervaloMinutos) marcas.push(m);

  const posicionadas = posicionarAulas(aulas);
  const maxColunas = Math.max(1, ...posicionadas.map((p) => p.totalColunas));

  const agoraMin = agora.getHours() * 60 + agora.getMinutes();
  const mostrarAgora = ehHoje && agoraMin >= inicioGrade && agoraMin <= fimGrade;
  const alvoRolagem = mostrarAgora ? agoraMin - 30 : inicios.length > 0 ? Math.min(...inicios) : null;

  // rola só a grade (nunca a página) até o horário-alvo, uma vez por montagem
  useLayoutEffect(() => {
    if (jaRolouRef.current) return;
    jaRolouRef.current = true;
    if (listaRef.current && alvoRolagem !== null) {
      listaRef.current.scrollTop = Math.max(0, (alvoRolagem - inicioGrade) * PX_POR_MINUTO - 8);
    }
  }, [alvoRolagem, inicioGrade]);

  function iniciarArraste(a) { setItemArrastado(a); setErro(null); }
  function finalizarArraste() { setItemArrastado(null); setHorarioSobrevoado(null); }

  // posição vertical do ponteiro na grade -> horário, encaixado no passo do arraste
  // (`arredondar`: Math.round pro arraste, Math.floor pro duplo clique — clicar em
  // 10:40 marca 10:30, o intervalo onde o clique caiu) e limitado pra aula caber na grade
  function horarioNoPonteiro(e, arredondar = Math.round) {
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
    const minutos = arredondar((inicioGrade + y / PX_POR_MINUTO) / passoArrasteMinutos) * passoArrasteMinutos;
    return minutosEmHorario(Math.min(Math.max(minutos, inicioGrade), fimGrade - duracaoAulaMinutos));
  }

  function soltarEm(h) {
    if (!itemArrastado) return;
    if (h === itemArrastado.horario) { finalizarArraste(); return; }
    if (horarioLotadoEmAulas(aulas, h, itemArrastado.id)) {
      setErro(`Esse horário já está lotado (${CAPACIDADE_MAXIMA_HORARIO}/${CAPACIDADE_MAXIMA_HORARIO}) — escolha outro horário.`);
      finalizarArraste();
      setTimeout(() => setErro(null), 3000);
      return;
    }
    onMoverAula(itemArrastado, h);
    finalizarArraste();
  }

  // prévia de onde a aula vai cair enquanto arrasta: verde se pode soltar, vermelho se lotado
  const lotadoNoSobrevoo = !!itemArrastado && !!horarioSobrevoado && horarioSobrevoado !== itemArrastado.horario
    && horarioLotadoEmAulas(aulas, horarioSobrevoado, itemArrastado.id);

  return (
    <>
      {erro && (
        <div style={{ padding: "8px 10px", marginBottom: 8, borderRadius: 8, background: C.dangerSoft, color: C.danger, fontSize: 12, fontWeight: 600 }}>
          {erro}
        </div>
      )}
      {aulas.length === 0 && (
        <p style={{ fontSize: 12, color: C.inkSoft, margin: "0 0 8px" }}>{textoVazio}</p>
      )}
      {/* área que rola: altura controlada por .ss-agenda-lista (GlobalStyle.jsx) — ocupa o
          resto do card no desktop, tem um teto no mobile. Com `semRolagem` fica sem essa
          classe (altura livre, grade inteira visível); só sobra a rolagem lateral pra
          quando há muitas aulas sobrepostas numa tela estreita. */}
      <div
        ref={listaRef}
        className={semRolagem ? "ss-scroll" : "ss-scroll ss-agenda-lista"}
        style={semRolagem ? { overflowX: "auto", overflowY: "hidden" } : { overflow: "auto" }}
      >
        <div style={{ position: "relative", height: alturaGrade, minWidth: LARGURA_HORARIOS + maxColunas * LARGURA_MIN_COLUNA, margin: "6px 0" }}>
          {marcas.map((m) => (
            <div key={m} style={{ position: "absolute", top: topoDe(m), left: 0, right: 0, borderTop: `1px solid ${C.borderSoft}` }}>
              <span className="ss-mono" style={{ position: "absolute", top: 3, left: 0, fontSize: 10.5, color: C.inkSoft }}>{minutosEmHorario(m)}</span>
            </div>
          ))}
          <div style={{ position: "absolute", top: alturaGrade, left: 0, right: 0, borderTop: `1px solid ${C.borderSoft}` }} />

          {/* coluna das aulas: também é o alvo do arraste (soltar em qualquer altura) —
              em `somenteLeitura` fica sem nenhum handler */}
          <div
            style={{ position: "absolute", top: 0, bottom: 0, left: LARGURA_HORARIOS, right: 0 }}
            {...(somenteLeitura ? {} : {
            onDragOver: (e) => {
              if (!itemArrastado) return;
              e.preventDefault();
              const h = horarioNoPonteiro(e);
              if (h !== horarioSobrevoado) setHorarioSobrevoado(h);
            },
            onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHorarioSobrevoado(null); },
            onDrop: (e) => { e.preventDefault(); soltarEm(horarioNoPonteiro(e)); },
            // duplo clique só no espaço vazio — em cima de um card, o clique já abre a edição dele
            onDoubleClick: (e) => {
              if (!onNovaOcorrencia || e.target.closest(".ss-bloco-aula")) return;
              onNovaOcorrencia(horarioNoPonteiro(e, Math.floor));
            },
            title: "Clique duas vezes para adicionar uma ocorrência",
            })}
          >
            {posicionadas.map(({ a, inicio, coluna, totalColunas }) => (
              <BlocoAula
                key={a.key} a={a} onEditar={onEditar}
                somenteLeitura={somenteLeitura} ocultarStatusPendente={ocultarStatusPendente}
                onIniciarArraste={iniciarArraste} onFinalizarArraste={finalizarArraste}
                style={{
                  top: topoDe(inicio) + 2, height: duracaoAulaMinutos * PX_POR_MINUTO - 4,
                  left: `calc(${(coluna / totalColunas) * 100}% + 2px)`, width: `calc(${100 / totalColunas}% - 4px)`,
                  // a aula sendo arrastada fica transparente pra prévia de destino aparecer
                  opacity: itemArrastado?.id === a.id ? 0.4 : 1,
                }}
              />
            ))}

            {itemArrastado && horarioSobrevoado && (
              <div
                className="ss-mono"
                style={{
                  position: "absolute", left: 2, right: 2, top: topoDe(horarioEmMinutos(horarioSobrevoado)) + 1,
                  height: duracaoAulaMinutos * PX_POR_MINUTO - 3, borderRadius: 8, pointerEvents: "none", zIndex: 2,
                  background: lotadoNoSobrevoo ? C.dangerSoft : C.accentSoft, opacity: 0.85,
                  border: `1px dashed ${lotadoNoSobrevoo ? C.danger : C.accent}`,
                  fontSize: 11, fontWeight: 600, color: C.ink, padding: "4px 8px",
                }}
              >
                {horarioSobrevoado}{lotadoNoSobrevoo ? " · lotado" : ""}
              </div>
            )}

            {/* linha do horário atual, só quando a data selecionada é hoje */}
            {mostrarAgora && (
              <div aria-hidden style={{ position: "absolute", left: 0, right: 0, top: topoDe(agoraMin), height: 0, borderTop: `1.5px solid ${C.accent}`, pointerEvents: "none", zIndex: 3 }}>
                <span style={{ position: "absolute", left: -5, top: -5.5, width: 9, height: 9, borderRadius: "50%", background: C.accent }} />
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

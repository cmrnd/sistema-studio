import { C, FONT_IMPORT } from "../../theme";

// fontes, classes utilitárias (ss-*) e animações usadas em todo o app
export function GlobalStyle() {
  return (
    <style>{`
      ${FONT_IMPORT}
      /* sem isso, inputs com width:100% + padding/borda (padrão de ${"`inputStyle`"})
         ficam mais largos que o container e vazam por cima do elemento vizinho */
      *, *::before, *::after { box-sizing: border-box; }
      .ss-display { font-family: 'Sora', sans-serif; }
      .ss-body { font-family: 'Manrope', sans-serif; }
      .ss-mono { font-family: 'IBM Plex Mono', monospace; }
      .ss-stitch { border-top: 1px dashed ${C.border}; }
      .ss-scroll::-webkit-scrollbar { width: 8px; height: 8px; }
      .ss-scroll::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 8px; }
      .ss-fade { animation: ssFade .18s ease-out; }
      @keyframes ssFade { from { opacity: 0; transform: translateY(2px); } to { opacity: 1; transform: translateY(0); } }
      .ss-input:focus { outline: none; border-color: ${C.accent} !important; box-shadow: 0 0 0 3px ${C.accentSoft}; }
      .ss-btn-accent:hover { background: ${C.accentDark} !important; }
      .ss-row:hover { background: ${C.bg}; }
      .ss-bloco-aula:hover { filter: brightness(0.96); }
      .ss-sidebar-icon-btn:hover { background: rgba(255,255,255,0.1); }

      /* Calendário (AgendaView.jsx) no desktop: a tela ocupa exatamente a altura do
         <main> (100vh menos o padding de 28px em cima e embaixo, ver App.jsx), então a
         página não rola — só a lista de horários (.ss-agenda-lista) e, se não couber,
         o calendário mensal. */
      .ss-agenda-tela { display: flex; flex-direction: column; height: calc(100vh - 56px); }
      .ss-agenda-tela .ss-grid-agenda { flex: 1; min-height: 0; grid-template-rows: minmax(0, 1fr); }
      .ss-agenda-calendario { overflow-y: auto; }
      .ss-agenda-dia { display: flex; flex-direction: column; min-height: 0; }
      .ss-agenda-lista { flex: 1; min-height: 0; }

      /* Calendário em tela estreita (tablet/celular): empilha calendário em cima e
         agenda embaixo, a página volta a rolar, a lista ganha um teto de altura própria
         (pra data continuar fixa no topo dela) e aparece o botão de recolher o calendário.
         Breakpoint maior que o de página porque as duas colunas lado a lado já ficam
         espremidas bem antes do menu lateral virar gaveta. */
      @media (max-width: 1024px) {
        .ss-agenda-tela { height: auto; }
        .ss-agenda-tela .ss-grid-agenda { grid-template-columns: 1fr !important; grid-template-rows: none; }
        .ss-agenda-calendario { overflow-y: visible; width: 100%; max-width: 620px; }
        .ss-agenda-calendario-recolhido { display: none; }
        .ss-agenda-toggle { display: inline-flex !important; }
        .ss-agenda-lista { flex: none; max-height: 70vh; }
      }

      /* breakpoint de página: menu lateral vira gaveta, grids de página colapsam.
         estilo inline não reage a media query, por isso todo layout sensível ao
         viewport precisa de uma classe (ver comentário completo no topo do bloco
         @media abaixo) — o restante do app continua em estilo inline normalmente. */
      @media (max-width: 760px) {
        .ss-grid-dash, .ss-grid-agenda, .ss-grid-ficha { grid-template-columns: 1fr !important; }

        .ss-sidebar {
          position: fixed; inset-block: 0; left: 0; z-index: 60;
          transform: translateX(-100%);
          transition: transform 0.2s ease;
        }
        .ss-sidebar.ss-sidebar-aberta { transform: translateX(0); }
        .ss-sidebar-backdrop { display: block !important; }
        .ss-sidebar-collapse-btn { display: none !important; }
        .ss-mobile-topbar { display: flex !important; }
        .ss-main { padding: 16px !important; }
      }

      /* breakpoint de componente: grids de campos dentro de modais. bem menor que
         o de página porque o modal já encolhe sozinho (Modal.jsx: maxWidth:100%)
         — só precisa colapsar quando a tela em si é de celular. */
      @media (max-width: 480px) {
        .ss-grid-2, .ss-grid-3 { grid-template-columns: 1fr !important; }
      }
    `}</style>
  );
}

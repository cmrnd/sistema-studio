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
      @media (max-width: 760px) {
        .ss-grid-dash, .ss-grid-agenda, .ss-grid-ficha { grid-template-columns: 1fr !important; }
      }
    `}</style>
  );
}

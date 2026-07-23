import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";
import { C } from "../../theme";
import { AULA_STATUS } from "../../constants";

const MENU_WIDTH = 210;

// botão único que abre um menu com as opções passadas em `options` (cada uma com
// id/label/color/bg); ao escolher, o menu fecha e o próprio botão passa a exibir
// a cor/label escolhida. Sem `options`, usa AULA_STATUS (uso original, na tela
// Presenças) — também reaproveitado no Histórico de Aulas da Ficha do Aluno. Mantém a
// interface com um clique em vez de vários botões lado a lado.
//
// O menu é renderizado num portal (position: fixed, calculado via
// getBoundingClientRect) em vez de posicionado dentro da própria linha: assim
// ele nunca fica cortado pelo scroll da lista nem escondido atrás das linhas
// seguintes quando há muitas aulas.
export function StatusPresencaSelect({ value, onChange, options = AULA_STATUS, placeholder = "Status" }) {
  const [aberto, setAberto] = useState(false);
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const menuRef = useRef(null);
  // se o valor atual não está entre as opções selecionáveis (ex.: Presenças esconde
  // "Reposição" do menu, mas uma aula pode já estar nesse status vindo da Agenda),
  // ainda assim mostra o rótulo/cor corretos no botão em vez de aparentar "sem status".
  const atual = options.find((s) => s.id === value) || AULA_STATUS.find((s) => s.id === value);

  function abrir() {
    const r = btnRef.current.getBoundingClientRect();
    const left = Math.min(Math.max(8, r.right - MENU_WIDTH), window.innerWidth - MENU_WIDTH - 8);
    setPos({ top: r.bottom + 4, left });
    setAberto(true);
  }

  useEffect(() => {
    if (!aberto) return;
    function onClickFora(e) {
      if (btnRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setAberto(false);
    }
    function fechar() { setAberto(false); }
    document.addEventListener("mousedown", onClickFora);
    window.addEventListener("scroll", fechar, true);
    window.addEventListener("resize", fechar);
    return () => {
      document.removeEventListener("mousedown", onClickFora);
      window.removeEventListener("scroll", fechar, true);
      window.removeEventListener("resize", fechar);
    };
  }, [aberto]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => (aberto ? setAberto(false) : abrir())}
        className="ss-body"
        style={{
          display: "flex", alignItems: "center", gap: 6, width: "100%", padding: "7px 10px",
          borderRadius: 8, border: `1px solid ${atual ? "transparent" : C.border}`, cursor: "pointer",
          fontSize: 12.5, fontWeight: 600, whiteSpace: "nowrap",
          background: atual ? atual.bg : "#fff", color: atual ? atual.color : C.inkSoft,
        }}
      >
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: atual ? atual.color : C.border, flexShrink: 0 }} />
        <span style={{ flex: 1, textAlign: "left", overflow: "hidden", textOverflow: "ellipsis" }}>{atual ? atual.label : placeholder}</span>
        <ChevronDown size={13} style={{ flexShrink: 0 }} />
      </button>

      {aberto && pos && createPortal(
        <div
          ref={menuRef}
          className="ss-fade"
          style={{
            position: "fixed", top: pos.top, left: pos.left, width: MENU_WIDTH, zIndex: 1000,
            background: "#fff", border: `1px solid ${C.borderSoft}`, borderRadius: 10,
            boxShadow: "0 8px 20px rgba(0,0,0,0.12)", padding: 4,
          }}
        >
          {options.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => { onChange(s.id); setAberto(false); }}
              className="ss-row ss-body"
              style={{
                display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "8px 9px",
                borderRadius: 7, border: "none", background: "transparent", cursor: "pointer",
                fontSize: 12.5, fontWeight: 600, color: C.ink, textAlign: "left",
              }}
            >
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: s.color, flexShrink: 0 }} />
              {s.label}
            </button>
          ))}
        </div>,
        document.body
      )}
    </>
  );
}

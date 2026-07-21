import { useState } from "react";
import { C, inputStyle } from "../../theme";

// combobox simples (busca + sugestões), sem biblioteca externa. `selectedLabel`
// é o texto mostrado quando o campo não está sendo editado — fica desacoplado
// de `options` de propósito, pra continuar mostrando o valor já escolhido mesmo
// que ele deixe de bater com o filtro atual (ex.: trocar o tipo de ocorrência
// muda `options`, mas não deve "apagar" a seleção feita antes da troca).
export function SearchSelect({ value, selectedLabel, onChange, options, placeholder, emptyText = "Nenhum resultado." }) {
  const [query, setQuery] = useState("");
  const [aberto, setAberto] = useState(false);

  const filtradas = query
    ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()))
    : options;

  return (
    <div style={{ position: "relative" }}>
      <input
        className="ss-input"
        style={inputStyle}
        value={aberto ? query : (selectedLabel || "")}
        placeholder={placeholder}
        onFocus={() => { setQuery(""); setAberto(true); }}
        onBlur={() => setAberto(false)}
        onChange={(e) => setQuery(e.target.value)}
      />
      {aberto && (
        <div
          className="ss-scroll"
          style={{
            position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, zIndex: 20,
            maxHeight: 220, overflowY: "auto", background: "#fff", border: `1px solid ${C.border}`,
            borderRadius: 8, boxShadow: "0 4px 14px rgba(0,0,0,0.08)",
          }}
        >
          {filtradas.length === 0 ? (
            <div style={{ padding: "10px 12px", fontSize: 12.5, color: C.inkSoft }}>{emptyText}</div>
          ) : (
            filtradas.map((o) => (
              <div
                key={o.value}
                // onMouseDown (não onClick) + preventDefault: dispara antes do
                // onBlur do input fechar a lista, senão o clique nunca chega a selecionar.
                onMouseDown={(e) => { e.preventDefault(); onChange(o.value); setAberto(false); }}
                style={{
                  display: "flex", justifyContent: "space-between", gap: 8, padding: "9px 12px",
                  fontSize: 13, cursor: "pointer", background: o.value === value ? C.accentSoft : "transparent",
                }}
              >
                <span>{o.label}</span>
                {o.hint && <span className="ss-mono" style={{ fontSize: 11, color: C.inkSoft }}>{o.hint}</span>}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

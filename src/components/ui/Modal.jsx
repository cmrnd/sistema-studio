import { X } from "lucide-react";
import { C } from "../../theme";

// janela sobreposta (popup) usada em todos os formulários/diálogos. `minHeight` é
// opcional — usado quando o conteúdo por si só é baixo demais mas tem algo que
// "cresce" por cima dele (ex.: a lista de sugestões de um SearchSelect), que senão
// ficaria cortada pelo `overflow-y: auto` do próprio modal.
export function Modal({ title, onClose, children, width = 480, minHeight }) {
  return (
    <div
      style={{ position: "fixed", inset: 0, background: "rgba(31,43,36,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 16 }}
      onClick={onClose}
    >
      <div
        className="ss-fade ss-scroll"
        style={{ background: "#fff", borderRadius: 16, width, maxWidth: "100%", minHeight, maxHeight: "88vh", overflowY: "auto", padding: 22 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h3 className="ss-display" style={{ fontSize: 16.5, fontWeight: 700, color: C.ink, margin: 0 }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: C.inkSoft, padding: 4 }}>
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

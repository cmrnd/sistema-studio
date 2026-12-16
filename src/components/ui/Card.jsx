import { C } from "../../theme";

// caixa branca com borda arredondada, base visual de quase toda a UI
export function Card({ children, style, className }) {
  return (
    <div className={className} style={{ background: C.card, border: `1px solid ${C.borderSoft}`, borderRadius: 14, padding: 18, ...style }}>
      {children}
    </div>
  );
}

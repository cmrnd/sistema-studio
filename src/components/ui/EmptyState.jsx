import { C } from "../../theme";

// mensagem exibida quando uma lista está vazia (ex: "Nenhuma aula hoje")
export function EmptyState({ icon: Icon, text }) {
  return (
    <div style={{ textAlign: "center", padding: "28px 10px", color: C.inkSoft }}>
      {Icon && <Icon size={26} style={{ margin: "0 auto 8px", opacity: 0.5 }} />}
      <p className="ss-body" style={{ fontSize: 13 }}>{text}</p>
    </div>
  );
}

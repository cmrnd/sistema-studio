import { C } from "../../theme";

// seletor tipo abas (ex: Manhã / Tarde-Noite) usado na Home e em Presenças;
// options: [{ id, label }]
export function SegmentedControl({ options, value, onChange }) {
  return (
    <div style={{ display: "flex", gap: 4, padding: 3, borderRadius: 9, background: C.bg }}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className="ss-body"
          style={{
            flex: 1, padding: "7px 10px", borderRadius: 7, border: "none", cursor: "pointer",
            fontSize: 12.5, fontWeight: 600, transition: "background .15s, color .15s",
            background: value === o.id ? C.card : "transparent",
            color: value === o.id ? C.ink : C.inkSoft,
            boxShadow: value === o.id ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, viewBox: "0 0 24 24" };

export const IconeLocal = () => (
  <svg {...base} fill="currentColor" stroke="none"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" /></svg>
);
export const IconeCheck = () => (
  <svg {...base} strokeWidth={2.2}><path d="M4 12.5 9.5 18 20 7" /></svg>
);
export const IconePresente = () => (
  <svg {...base} fill="currentColor" stroke="none"><path d="M20 7h-2.2A3 3 0 0 0 12 4.4 3 3 0 0 0 6.2 7H4a1 1 0 0 0-1 1v3a1 1 0 0 0 1 1h7.25V7h1.5v5H20a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1ZM9 7a1.5 1.5 0 1 1 1.5-1.5V7Zm6 0h-1.5V5.5A1.5 1.5 0 1 1 15 7ZM4.5 13.5V20a1 1 0 0 0 1 1h5.75v-7.5Zm8.25 7.5h5.75a1 1 0 0 0 1-1v-6.5h-6.75Z" /></svg>
);

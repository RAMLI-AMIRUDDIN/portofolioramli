/** Daftar batang horizontal satu warna. Label dan angka berupa teks, jadi tetap terbaca tanpa warna (sekaligus berfungsi sebagai tabel). */
export function BarList({ rows, unit, empty = "Belum ada data." }: { rows: { label: string; value: number; note?: string }[]; unit: string; empty?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.some((r) => r.value > 0)) return <p className="muted">{empty}</p>;
  return (
    <table className="bars">
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} title={`${r.label}: ${r.value} ${unit}${r.note ? ` (${r.note})` : ""}`}>
            <th scope="row">{r.label}</th>
            <td className="bars-track" aria-hidden="true">
              <span className="bars-fill" style={{ width: `${(r.value / max) * 100}%`, minWidth: r.value ? 2 : 0 }} />
            </td>
            <td className="bars-val">
              {r.value}
              {r.note && <small>{r.note}</small>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

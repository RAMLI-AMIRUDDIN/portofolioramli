import { requireAdmin } from "@/lib/supabase/server";
import { setInvitationStatus } from "../actions";

type Inv = {
  id: string;
  name: string;
  organization: string | null;
  contact: string;
  event_date: string | null;
  topic: string | null;
  message: string | null;
  status: string;
  created_at: string;
};

function contactHref(c: string) {
  if (c.includes("@")) return `mailto:${c}`;
  const digits = c.replace(/\D/g, "").replace(/^0/, "62");
  return `https://wa.me/${digits}`;
}

export default async function UndanganAdmin() {
  const { supabase } = (await requireAdmin())!;
  const { data } = await supabase.from("invitations").select("*").order("created_at", { ascending: false });
  const list = (data ?? []) as Inv[];
  return (
    <>
      <h1 style={{ fontSize: "2rem", marginBottom: 16 }}>Undangan narasumber</h1>
      {!list.length && <p className="muted">Belum ada undangan. Formulir ada di bagian bawah beranda.</p>}
      <ul className="list">
        {list.map((i) => (
          <li key={i.id}>
            <span className="when">
              {new Date(i.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
              <br />
              <strong style={{ color: i.status === "baru" ? "var(--blue)" : "var(--muted)" }}>{i.status}</strong>
            </span>
            <span className="what">
              <strong>
                {i.name}
                {i.organization && `, ${i.organization}`}
              </strong>
              <span>
                {[i.topic, i.event_date && `tanggal ${i.event_date}`].filter(Boolean).join(", ")}
              </span>
              {i.message && <p style={{ margin: "6px 0" }}>{i.message}</p>}
              <span style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
                <a className="btn btn-blue btn-small" href={contactHref(i.contact)} target="_blank" rel="noopener">
                  Balas ke {i.contact}
                </a>
                {["dibalas", "selesai"].map((s) => (
                  <form key={s} action={setInvitationStatus}>
                    <input type="hidden" name="id" value={i.id} />
                    <input type="hidden" name="status" value={s} />
                    <button className="btn btn-ghost btn-small" disabled={i.status === s}>
                      Tandai {s}
                    </button>
                  </form>
                ))}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

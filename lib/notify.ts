import "server-only";

/**
 * Email pemberitahuan ke pengelola lewat Resend. Aktif hanya bila RESEND_API_KEY
 * dan NOTIFY_EMAIL diisi di Vercel. Kegagalan email tidak pernah menggagalkan proses utama.
 */
export async function notifyOwner(subject: string, lines: (string | null | undefined)[]) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFY_EMAIL;
  if (!key || !to) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.NOTIFY_FROM || "Portofolio <onboarding@resend.dev>",
        to: [to],
        subject,
        text: lines.filter((l) => l !== null && l !== undefined).join("\n"),
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // diabaikan
  }
}

export function panelUrl(path: string) {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  return site ? `${site}${path}` : null;
}

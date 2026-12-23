import "server-only";

/**
 * The email list lives in Brevo, which sends the confirmation and welcome emails, handles
 * unsubscribes and reports opens and clicks. Nothing is stored here. The signup form appears
 * only once all three settings exist (docs/EMAIL.md).
 */
const API = "https://api.brevo.com/v3";

const settings = () => ({
  key: process.env.BREVO_API_KEY ?? "",
  list: Number(process.env.BREVO_LIST_ID ?? 0),
  template: Number(process.env.BREVO_DOI_TEMPLATE_ID ?? 0),
});

export const emailEnabled = () => {
  const s = settings();
  return Boolean(s.key && s.list > 0 && s.template > 0);
};

/** Sends the "please confirm" email. The address joins the list only when its owner clicks. */
export async function requestSubscription(email: string, redirectionUrl: string): Promise<boolean> {
  const s = settings();
  if (!emailEnabled()) return false;
  try {
    const res = await fetch(`${API}/contacts/doubleOptinConfirmation`, {
      method: "POST",
      headers: { "api-key": s.key, "Content-Type": "application/json" },
      body: JSON.stringify({ email, includeListIds: [s.list], templateId: s.template, redirectionUrl }),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** People on the list (confirmed). Null when email isn't set up or Brevo can't be reached. */
export async function subscriberCount(): Promise<number | null> {
  const s = settings();
  if (!s.key || !s.list) return null;
  try {
    const res = await fetch(`${API}/contacts/lists/${s.list}`, { headers: { "api-key": s.key }, cache: "no-store" });
    if (!res.ok) return null;
    const d = (await res.json()) as { uniqueSubscribers?: number; totalSubscribers?: number };
    return d.uniqueSubscribers ?? d.totalSubscribers ?? null;
  } catch {
    return null;
  }
}

export const isEmail = (v: string) => v.length <= 200 && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(v);

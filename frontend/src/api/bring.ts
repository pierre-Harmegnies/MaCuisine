export interface BringList {
  listUuid: string;
  name: string;
}

export async function fetchBringLists(email: string, password: string): Promise<BringList[]> {
  const res = await fetch("/api/bring/lists", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail ?? "Erreur Bring!");
  }
  const data = await res.json();
  return data.lists;
}

export async function resolveInvite(
  inviteUrl: string,
  email: string,
  password: string
): Promise<{ listUuid: string; name: string }> {
  const res = await fetch("/api/bring/resolve-invite", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ invite_url: inviteUrl, email, password }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail ?? "Erreur résolution lien");
  }
  return res.json();
}

export async function pushToBring(
  email: string,
  password: string,
  listUuid: string,
  items: { name: string; quantity: number | null; unit: string | null }[]
): Promise<number> {
  const res = await fetch("/api/bring/push", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, list_uuid: listUuid, items }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail ?? "Erreur Bring!");
  }
  const data = await res.json();
  return data.count;
}

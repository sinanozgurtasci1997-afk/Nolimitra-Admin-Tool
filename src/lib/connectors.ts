import "server-only";

const HOSTS = {
  shopify: "https://partners.shopify.com",
  ga4: "https://analyticsdata.googleapis.com",
  meta: "https://graph.facebook.com",
  claude: "https://api.anthropic.com",
  grok: "https://api.x.ai",
} as const;

export type ConnectorFlags = {
  shopify: boolean;
  ga4: boolean;
  meta: boolean;
  claude: boolean;
  grok: boolean;
};

export function connectorFlags(): ConnectorFlags {
  return {
    shopify: Boolean(env("SHOPIFY_PARTNER_TOKEN") && env("SHOPIFY_ORGANIZATION_ID")),
    ga4: Boolean(env("GA4_ACCESS_TOKEN")),
    meta: Boolean(env("META_ACCESS_TOKEN")),
    claude: Boolean(env("ANTHROPIC_API_KEY")),
    grok: Boolean(env("XAI_API_KEY")),
  };
}

function env(name: string): string {
  return process.env[name]?.trim() ?? "";
}

async function readBody(response: Response): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  const length = Number(response.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > 200_000) {
    return { ok: false, error: "Yanıt beklenenden uzundu." };
  }
  const text = await response.text();
  if (text.length > 200_000) return { ok: false, error: "Yanıt beklenenden uzundu." };
  return { ok: true, text };
}

export async function fetchShopifyApps(): Promise<
  { ok: true; apps: { id: string; name: string }[] } | { ok: false; error: string }
> {
  const token = env("SHOPIFY_PARTNER_TOKEN");
  const org = env("SHOPIFY_ORGANIZATION_ID");
  if (!token || !org) return { ok: false, error: "Shopify partner anahtarı bağlı değil." };
  if (!/^\d{1,20}$/.test(org)) return { ok: false, error: "Organizasyon numarası geçersiz." };
  try {
    const response = await fetch(`${HOSTS.shopify}/${org}/api/2025-10/graphql.json`, {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
      headers: {
        "content-type": "application/json",
        "x-shopify-access-token": token,
      },
      body: JSON.stringify({
        query: "query Apps { apps(first: 20) { edges { node { id name } } } }",
      }),
    });
    const body = await readBody(response);
    if (!body.ok) return body;
    if (!response.ok) return { ok: false, error: "Partner hesabına şu an ulaşılamadı." };
    const parsed = JSON.parse(body.text) as {
      data?: { apps?: { edges?: { node?: { id?: string; name?: string } }[] } };
      errors?: { message?: string }[];
    };
    if (parsed.errors?.length) {
      return { ok: false, error: "Partner hesabı yanıt vermedi. Anahtar ve organizasyon numarasını kontrol edin." };
    }
    const apps = (parsed.data?.apps?.edges ?? [])
      .map((edge) => ({
        id: edge.node?.id?.trim() ?? "",
        name: edge.node?.name?.trim() || "Adsız uygulama",
      }))
      .filter((app) => app.id);
    return { ok: true, apps };
  } catch {
    return { ok: false, error: "Partner hesabına şu an ulaşılamadı." };
  }
}

export async function fetchGa4Summary(propertyId: string): Promise<
  { ok: true; sessions: string; users: string } | { ok: false; error: string }
> {
  const token = env("GA4_ACCESS_TOKEN");
  if (!token) return { ok: false, error: "GA4 anahtarı bağlı değil." };
  if (!/^\d{4,20}$/.test(propertyId)) return { ok: false, error: "GA4 mülk numarası geçersiz." };
  try {
    const response = await fetch(
      `${HOSTS.ga4}/v1beta/properties/${propertyId}:runReport`,
      {
        method: "POST",
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(12_000),
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          dateRanges: [{ startDate: "30daysAgo", endDate: "today" }],
          metrics: [{ name: "sessions" }, { name: "totalUsers" }],
        }),
      },
    );
    const body = await readBody(response);
    if (!body.ok) return body;
    if (!response.ok) return { ok: false, error: "GA4 verisi alınamadı." };
    const parsed = JSON.parse(body.text) as {
      rows?: { metricValues?: { value?: string }[] }[];
    };
    const metrics = parsed.rows?.[0]?.metricValues ?? [];
    return {
      ok: true,
      sessions: metrics[0]?.value || "0",
      users: metrics[1]?.value || "0",
    };
  } catch {
    return { ok: false, error: "GA4 verisi alınamadı." };
  }
}

export type RemoteCampaign = {
  externalId: string;
  name: string;
  status: string;
  spend: number;
};

export async function fetchMetaCampaigns(adAccountId: string): Promise<
  { ok: true; campaigns: RemoteCampaign[] } | { ok: false; error: string }
> {
  const token = env("META_ACCESS_TOKEN");
  if (!token) return { ok: false, error: "Meta anahtarı bağlı değil." };
  const account = adAccountId.startsWith("act_") ? adAccountId : `act_${adAccountId}`;
  if (!/^act_\d{4,24}$/.test(account)) return { ok: false, error: "Reklam hesabı numarası geçersiz." };
  const url = new URL(`${HOSTS.meta}/v21.0/${account}/campaigns`);
  url.searchParams.set("fields", "id,name,status");
  url.searchParams.set("limit", "25");
  try {
    const response = await fetch(url, {
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
      headers: { authorization: `Bearer ${token}` },
    });
    const body = await readBody(response);
    if (!body.ok) return body;
    if (!response.ok) return { ok: false, error: "Meta kampanyaları alınamadı." };
    const parsed = JSON.parse(body.text) as {
      data?: { id?: string; name?: string; status?: string }[];
    };
    const campaigns = (parsed.data ?? [])
      .map((row) => ({
        externalId: row.id?.trim() ?? "",
        name: row.name?.trim() || "Adsız kampanya",
        status: row.status?.trim() || "ACTIVE",
        spend: 0,
      }))
      .filter((row) => row.externalId);
    return { ok: true, campaigns };
  } catch {
    return { ok: false, error: "Meta kampanyaları alınamadı." };
  }
}

export async function draftWithModel(input: {
  provider: "claude" | "grok";
  prompt: string;
}): Promise<{ ok: true; text: string } | { ok: false; error: string; missingKey?: boolean }> {
  const system =
    "Sen bir dijital ajansın iç asistanısın. Yalnızca taslak yaz. Reklam hesabına, siteye veya Search Console'a bir şey gönderme. Türkçe, kısa ve uygulanabilir yaz. Uydurma rakam verme.";
  if (input.provider === "claude") {
    const key = env("ANTHROPIC_API_KEY");
    if (!key) return { ok: false, error: "Claude anahtarı bağlı değil.", missingKey: true };
    try {
      const response = await fetch(`${HOSTS.claude}/v1/messages`, {
        method: "POST",
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(25_000),
        headers: {
          "content-type": "application/json",
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: env("ANTHROPIC_MODEL") || "claude-sonnet-4-5",
          max_tokens: 700,
          system,
          messages: [{ role: "user", content: input.prompt }],
        }),
      });
      const body = await readBody(response);
      if (!body.ok) return body;
      if (!response.ok) return { ok: false, error: "Claude taslak üretemedi." };
      const parsed = JSON.parse(body.text) as {
        content?: { type?: string; text?: string }[];
      };
      const text = (parsed.content ?? [])
        .filter((part) => part.type === "text" && part.text)
        .map((part) => part.text)
        .join("\n")
        .trim();
      if (!text) return { ok: false, error: "Claude boş yanıt verdi." };
      return { ok: true, text: text.slice(0, 8000) };
    } catch {
      return { ok: false, error: "Claude taslak üretemedi." };
    }
  }

  const key = env("XAI_API_KEY");
  if (!key) return { ok: false, error: "Grok anahtarı bağlı değil.", missingKey: true };
  try {
    const response = await fetch(`${HOSTS.grok}/v1/chat/completions`, {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: env("XAI_MODEL") || "grok-3",
        max_tokens: 700,
        messages: [
          { role: "system", content: system },
          { role: "user", content: input.prompt },
        ],
      }),
    });
    const body = await readBody(response);
    if (!body.ok) return body;
    if (!response.ok) return { ok: false, error: "Grok taslak üretemedi." };
    const parsed = JSON.parse(body.text) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = parsed.choices?.[0]?.message?.content?.trim() ?? "";
    if (!text) return { ok: false, error: "Grok boş yanıt verdi." };
    return { ok: true, text: text.slice(0, 8000) };
  } catch {
    return { ok: false, error: "Grok taslak üretemedi." };
  }
}

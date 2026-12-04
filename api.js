export const createApi = function createApi({ base = new URL(document.currentScript?.src ?? location.href).pathname.match(/^\/_revisions\/[^/]+(?:\/_working\/[a-f0-9]{64})?/)?.[0] ?? location.pathname.match(/^\/_revisions\/[^/]+(?:\/_working\/[a-f0-9]{64})?/)?.[0] ?? "", transport = (...args) => fetch(...args) } = {}) {
  const params = new URLSearchParams(location.search);
  const debug = params.get("debug") || void 0;
  let id = null;
  let accessToken;
  const post = async (operation2, body = {}) => {
    const response = await transport(`${base}/api/${operation2}`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json", ...accessToken ? { authorization: `Bearer ${accessToken}` } : {} },
      body: JSON.stringify(body)
    });
    const text = await response.text();
    let data2;
    try {
      data2 = JSON.parse(text);
    } catch {
      if (response.ok) throw new Error("Invalid player API response");
    }
    if (!response.ok) throw Object.assign(new Error(typeof data2?.error === "string" ? data2.error : text || response.statusText), { status: response.status });
    return data2;
  };
  return {
    debugRequested: params.has("debug"),
    debugSpec: debug,
    async session() {
      if (typeof location !== "undefined" && location.hostname.endsWith("github.io")) {
        id = STATIC_FALLBACK_SESSION.id;
        accessToken = STATIC_FALLBACK_SESSION.accessToken;
        return STATIC_FALLBACK_SESSION;
      }

      const session = await post("session");
      id = session.id;
      accessToken = session.accessToken;
      return session;
    },
    spin: (bet, { buy, debug: once } = {}) => post("spin", { id, bet, buy, debug: once ?? debug }),
    choose: (optionIds) => post("choose", { id, optionIds })
  };
};


const STATIC_FALLBACK_SESSION = {
  ok: true,
  id: "static-session-1",
  sessionId: "static-session-1",
  accessToken: "static-session-token",
  balance: 10000,
  currency: "RON",
  config: {
    name: "Book of RAF",
    symbols: [],
    modes: [{ id: "base", name: "Tură de noapte", cols: 5, rows: 3, paylines: 20, symbols: [] }],
    featureBuys: [],
    bets: [100, 200, 500, 1000, 2000, 5000, 10000],
    defaultBet: 1000,
  },
};

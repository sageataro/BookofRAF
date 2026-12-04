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
    spin: (bet, { buy, debug: once } = {}) => {
      if (typeof location !== "undefined" && location.hostname.endsWith("github.io")) {
        return Promise.resolve(buildStaticSpinResult(bet));
      }
      return post("spin", { id, bet, buy, debug: once ?? debug });
    },
    choose: (optionIds) => {
      if (typeof location !== "undefined" && location.hostname.endsWith("github.io")) {
        const extra = Math.round(1.5 * (STATIC_FALLBACK_SESSION.config?.defaultBet ?? 100));
        staticBalance += extra;
        return Promise.resolve({
          ok: true,
          balance: staticBalance,
          totalWin: extra,
          pendingChoice: false,
          rounds: [{ mode: "possession", events: [{ type: "bonus-resolve", total: 1.5 }] }],
        });
      }
      return post("choose", { id, optionIds });
    }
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


const STATIC_BONUS_MODES = ["close", "hold", "blackout", "possession", "speciiFM"];
let staticBalance = STATIC_FALLBACK_SESSION.balance;

function buildStaticSpinResult(bet) {
  const safeBet = Number.isFinite(Number(bet)) && Number(bet) > 0 ? Number(bet) : 100;
  staticBalance = Math.max(0, staticBalance - safeBet);

  const roll = Math.random();
  let winMult = 0;
  if (roll < 0.22) winMult = 0.6;
  else if (roll < 0.36) winMult = 1.5;
  else if (roll < 0.43) winMult = 4.0;

  let roundWin = Math.round(winMult * safeBet);
  const rounds = [{ mode: "base", events: [] }];

  const hasBonus = Math.random() < 0.32;
  let pendingChoice = false;

  if (hasBonus) {
    const modeId = STATIC_BONUS_MODES[Math.floor(Math.random() * STATIC_BONUS_MODES.length)];
    const bonusMult = 2 + Math.floor(Math.random() * 5);
    const bonusWin = Math.round(bonusMult * safeBet);
    roundWin += bonusWin;

    const bonusEvents = [
      { type: "mode-enter", modeId, spins: 3 },
      { type: "mode-exit", modeId, totalWin: bonusMult },
      { type: "bonus-resolve", total: bonusMult },
    ];

    if ((modeId === "possession" || modeId === "speciiFM") && Math.random() < 0.55) {
      pendingChoice = true;
      bonusEvents.push({
        type: "choice-requested",
        title: "DECIZIE ÎN TRAFIC",
        prompt: "Alege cum continui momentul special:",
        options: [
          { id: "drift", label: "DRIFT PRIN CURBĂ" },
          { id: "brake", label: "REPLICĂ LA STAȚIE" },
        ],
      });
    }

    rounds.push({ mode: modeId, events: bonusEvents });
  }

  staticBalance += roundWin;
  return {
    ok: true,
    balance: staticBalance,
    totalWin: roundWin,
    pendingChoice,
    rounds,
  };
}

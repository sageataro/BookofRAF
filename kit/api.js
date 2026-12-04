export const createApi = function createApi({ base = new URL(document.currentScript?.src ?? location.href).pathname.match(/^\/_revisions\/[^/]+(?:\/_working\/[a-f0-9]{64})?/)?.[0] ?? location.pathname.match(/^\/_revisions\/[^/]+(?:\/_working\/[a-f0-9]{64})?/)?.[0] ?? "", transport = (...args) => fetch(...args) } = {}) {
  const params = new URLSearchParams(location.search);
  const debug = params.get("debug") || void 0;
  let id = null;
  let accessToken;
  let offlineMode = false;
  let offlineBalance = 10000;

  const symbolIds = ["RAF", "UFO", "DRUNK", "WITCH", "ROCK", "TOMATO", "A", "K", "Q", "J", "LUTON", "POLICE", "CRYSTAL", "NICU"];
  const fallbackConfig = {
    name: "BOOK OF RAF",
    bets: [20, 40, 60, 100, 200, 500, 1000, 2000, 5000, 10000],
    modes: [
      {
        id: "base",
        cols: 5,
        rows: 3,
        symbols: symbolIds,
        accumulators: [],
        presentationReels: { anchor: 0, reels: [] }
      }
    ],
    featureBuys: [],
    symbols: symbolIds.map((symId) => ({
      id: symId,
      role: symId === "RAF" ? "wild" : symId === "UFO" ? "scatter" : ["A", "K", "Q", "J"].includes(symId) ? "low" : "high"
    }))
  };

  const makeOfflineSpin = (bet = 100) => {
    const stake = Math.max(1, Number(bet) || 100);
    const cols = 5, rows = 3;
    const pool = symbolIds;
    const pick = () => pool[Math.floor(Math.random() * pool.length)];
    const cells = Array.from({ length: cols }, () =>
      Array.from({ length: rows }, () => ({ symbol: pick(), value: 0, multiplier: 1, locked: false }))
    );
    const winMult = Math.random() < 0.35 ? [0.5, 1, 1.5, 2, 5][Math.floor(Math.random() * 5)] : 0;
    const payAmount = winMult;
    const totalWin = Math.round(payAmount * stake);
    offlineBalance = Math.max(0, offlineBalance - stake + totalWin);
    const events = [
      { type: "spin-start", modeId: "base", bet: stake },
      {
        type: "board-resolve",
        modeId: "base",
        iteration: 0,
        stops: [0, 0, 0, 0, 0],
        board: { width: cols, height: rows, cols, rows, cells }
      }
    ];
    if (payAmount > 0) {
      events.push({ type: "win", cells: [[0, 1], [1, 1], [2, 1]], payAmount });
    }
    events.push({ type: "spin-settle", modeId: "base", totalWin: payAmount });
    return {
      balance: offlineBalance,
      rounds: [{ mode: "base", events }]
    };
  };

  const post = async (operation2, body = {}) => {
    if (offlineMode) {
      if (operation2 === "session") {
        return { id: "static-session", balance: offlineBalance, config: fallbackConfig };
      }
      if (operation2 === "spin") {
        return makeOfflineSpin(body.bet);
      }
      return { balance: offlineBalance, rounds: [] };
    }
    let response;
    try {
      response = await transport(`${base}/api/${operation2}`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json", ...accessToken ? { authorization: `Bearer ${accessToken}` } : {} },
        body: JSON.stringify(body)
      });
    } catch {
      if (operation2 === "session") {
        offlineMode = true;
        return { id: "static-session", balance: offlineBalance, config: fallbackConfig };
      }
      return makeOfflineSpin(body.bet);
    }
    const text = await response.text();
    let data2;
    try {
      data2 = JSON.parse(text);
    } catch {
      if (response.ok) throw new Error("Invalid player API response");
    }
    if (!response.ok) {
      if (response.status === 404 || response.status === 405 || response.status >= 500) {
        if (operation2 === "session") {
          offlineMode = true;
          return { id: "static-session", balance: offlineBalance, config: fallbackConfig };
        }
        return makeOfflineSpin(body.bet);
      }
      throw Object.assign(new Error(typeof data2?.error === "string" ? data2.error : text || response.statusText), { status: response.status });
    }
    return data2;
  };
  return {
    debugRequested: params.has("debug"),
    debugSpec: debug,
    async session() {
      const session = await post("session");
      id = session.id;
      accessToken = session.accessToken;
      return session;
    },
    spin: (bet, { buy, debug: once } = {}) => post("spin", { id, bet, buy, debug: once ?? debug }),
    choose: (optionIds) => post("choose", { id, optionIds })
  };
};

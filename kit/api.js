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
      { id: "base", cols: 5, rows: 3, symbols: symbolIds, accumulators: [], presentationReels: { anchor: 0, reels: [] } },
      { id: "close", cols: 5, rows: 3, symbols: symbolIds, accumulators: [], presentationReels: { anchor: 0, reels: [] } },
      { id: "hold", cols: 5, rows: 3, symbols: symbolIds, accumulators: [], presentationReels: { anchor: 0, reels: [] } },
      { id: "blackout", cols: 5, rows: 3, symbols: symbolIds, accumulators: [], presentationReels: { anchor: 0, reels: [] } },
      { id: "possession", cols: 5, rows: 3, symbols: symbolIds, accumulators: [], presentationReels: { anchor: 0, reels: [] } }
    ],
    featureBuys: [],
    symbols: symbolIds.map((symId) => ({
      id: symId,
      role: symId === "RAF" ? "wild" : symId === "UFO" ? "scatter" : ["A", "K", "Q", "J"].includes(symId) ? "low" : "high"
    }))
  };

  const bonusModes = ["close", "hold", "blackout", "possession"];
  const paySymbols = symbolIds.filter((sym) => sym !== "RAF" && sym !== "UFO");

  const scoreLine = (coords, boardCells) => {
    const syms = coords.map(([c, r]) => boardCells[c]?.[r]?.symbol);
    if (syms.some((sym) => !sym)) return null;
    const target = syms.find((sym) => sym !== "RAF") || "RAF";
    let runLen = 0;
    for (const sym of syms) {
      if (sym === target || sym === "RAF") runLen += 1;
      else break;
    }
    if (runLen < 3) return null;
    return {
      win: { type: "win", cells: coords.slice(0, runLen), payAmount: 0.5 * (runLen - 2) },
      mult: 0.5 * (runLen - 2)
    };
  };

  const makeOfflineSpin = (bet = 100, { buy } = {}) => {
    const stake = Math.max(1, Number(bet) || 100);
    const cols = 5, rows = 3;
    const pick = () => symbolIds[Math.floor(Math.random() * symbolIds.length)];
    const cells = Array.from({ length: cols }, () =>
      Array.from({ length: rows }, () => ({ symbol: pick(), value: 0, multiplier: 1, locked: false }))
    );

    const dirRoll = Math.random();
    if (dirRoll < 0.22) {
      const col = Math.floor(Math.random() * cols);
      const sym = paySymbols[Math.floor(Math.random() * paySymbols.length)];
      for (let r = 0; r < rows; r++) {
        cells[col][r].symbol = r === 1 && Math.random() < 0.25 ? "RAF" : sym;
      }
    } else if (dirRoll < 0.44) {
      const startCol = Math.floor(Math.random() * 3);
      const up = Math.random() < 0.5;
      const sym = paySymbols[Math.floor(Math.random() * paySymbols.length)];
      const diag = up
        ? [[startCol, 2], [startCol + 1, 1], [startCol + 2, 0]]
        : [[startCol, 0], [startCol + 1, 1], [startCol + 2, 2]];
      diag.forEach(([c, r], idx) => {
        cells[c][r].symbol = idx === 1 && Math.random() < 0.25 ? "RAF" : sym;
      });
    }

    const lines = [];
    for (let r = 0; r < rows; r++) lines.push([0, 1, 2, 3, 4].map((c) => [c, r]));
    for (let c = 0; c < cols; c++) lines.push([0, 1, 2].map((r) => [c, r]));
    for (let c = 0; c <= 2; c++) {
      lines.push([[c, 0], [c + 1, 1], [c + 2, 2]]);
      lines.push([[c, 2], [c + 1, 1], [c + 2, 0]]);
    }

    const winEvents = [];
    let baseMult = 0;
    for (const coords of lines) {
      const hit = scoreLine(coords, cells);
      if (hit) {
        winEvents.push(hit.win);
        baseMult += hit.mult;
      }
    }

    const scatterCount = cells.flat().filter((cell) => cell.symbol === "UFO").length;
    const hasBonus = Boolean(buy) || scatterCount >= 3 || Math.random() < 0.18;

    const baseEvents = [
      { type: "spin-start", modeId: "base", bet: stake },
      {
        type: "board-resolve",
        modeId: "base",
        iteration: 0,
        stops: Array.from({ length: cols }, () => Math.floor(Math.random() * 20)),
        board: { width: cols, height: rows, cols, rows, cells }
      },
      ...winEvents,
      { type: "spin-settle", modeId: "base", totalWin: baseMult }
    ];

    const rounds = [{ mode: "base", events: baseEvents }];
    let totalMult = baseMult;

    if (hasBonus) {
      const modeId = typeof buy === "string" && bonusModes.includes(buy)
        ? buy
        : bonusModes[Math.floor(Math.random() * bonusModes.length)];
      const bonusMult = 2 + Math.floor(Math.random() * 5);
      totalMult += bonusMult;
      rounds.push({
        mode: modeId,
        events: [
          { type: "mode-enter", modeId, spins: 3 },
          { type: "mode-exit", modeId, totalWin: bonusMult },
          { type: "bonus-resolve", total: bonusMult }
        ]
      });
    }

    const totalWinAmount = Math.round(totalMult * stake);
    offlineBalance = Math.max(0, offlineBalance - stake + totalWinAmount);

    return {
      balance: offlineBalance,
      rounds
    };
  };

  const post = async (operation2, body = {}) => {
    if (offlineMode) {
      if (operation2 === "session") {
        return { id: "static-session", balance: offlineBalance, config: fallbackConfig };
      }
      if (operation2 === "spin") {
        return makeOfflineSpin(body.bet, body);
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
      return makeOfflineSpin(body.bet, body);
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

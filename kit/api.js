export const createApi = function createApi({ base = new URL(document.currentScript?.src ?? location.href).pathname.match(/^\/_revisions\/[^/]+(?:\/_working\/[a-f0-9]{64})?/)?.[0] ?? location.pathname.match(/^\/_revisions\/[^/]+(?:\/_working\/[a-f0-9]{64})?/)?.[0] ?? "", transport = (...args) => fetch(...args) } = {}) {
  const params = new URLSearchParams(location.search);
  const debug = params.get("debug") || void 0;
  let id = null;
  let accessToken;
  let offlineMode = false;
  let offlineBalance = 10000;
  let pendingSmen = null;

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
  const paySymbols = symbolIds.filter((sym) => !["RAF", "UFO", "POLICE", "DRUNK", "WITCH", "ROCK", "A", "K", "Q", "J"].includes(sym));

  const scoreLine = (coords, boardCells) => {
    const syms = coords.map(([c, r]) => boardCells[c]?.[r]?.symbol);
    if (syms.some((sym) => !sym)) return null;
    const target = syms.find((sym) => sym !== "RAF") || "RAF";
    if (target !== "RAF" && !paySymbols.includes(target)) return null;
    let runLen = 0;
    for (const sym of syms) {
      if (sym === target || sym === "RAF") runLen += 1;
      else break;
    }
    if (runLen < 3 || Math.random() < 0.62) return null;
    const mult = Number((0.4 * (runLen - 2)).toFixed(2));
    return {
      win: { type: "win", cells: coords.slice(0, runLen), payAmount: mult },
      mult
    };
  };

  const makeOfflineSpin = (bet = 100, { buy } = {}) => {
    const stake = Math.max(1, Number(bet) || 100);
    const cols = 5, rows = 3;
    const spinPool = symbolIds.filter((sym) => sym !== "POLICE");
    const pick = () => spinPool[Math.floor(Math.random() * spinPool.length)];
    const cells = Array.from({ length: cols }, () =>
      Array.from({ length: rows }, () => ({ symbol: pick(), value: 0, multiplier: 1, locked: false }))
    );

    const dirRoll = Math.random();
    if (dirRoll < 0.06) {
      const col = Math.floor(Math.random() * cols);
      const sym = paySymbols[Math.floor(Math.random() * paySymbols.length)];
      for (let r = 0; r < rows; r++) {
        cells[col][r].symbol = r === 1 && Math.random() < 0.2 ? "RAF" : sym;
      }
    } else if (dirRoll < 0.12) {
      const startCol = Math.floor(Math.random() * 3);
      const up = Math.random() < 0.5;
      const sym = paySymbols[Math.floor(Math.random() * paySymbols.length)];
      const diag = up
        ? [[startCol, 2], [startCol + 1, 1], [startCol + 2, 0]]
        : [[startCol, 0], [startCol + 1, 1], [startCol + 2, 2]];
      diag.forEach(([c, r], idx) => {
        cells[c][r].symbol = idx === 1 && Math.random() < 0.2 ? "RAF" : sym;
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
    const hasBonus = Boolean(buy) || scatterCount >= 3 || Math.random() < 0.045;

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
      const totalBonusSpins = 3;
      const bonusEvents = [{ type: "mode-enter", modeId, spins: totalBonusSpins }];
      let bonusRunningMult = 0;

      for (let step = 0; step < totalBonusSpins; step++) {
        const remainingBefore = totalBonusSpins - step;
        const remainingAfter = remainingBefore - 1;
        const bonusCells = Array.from({ length: cols }, () =>
          Array.from({ length: rows }, () => {
            const sym = Math.random() < 0.45
              ? (modeId === "hold" ? "CRYSTAL" : "RAF")
              : (paySymbols.length ? paySymbols[Math.floor(Math.random() * paySymbols.length)] : "RAF");
            const val = sym === "CRYSTAL" || sym === "UFO" ? (step + 1) * 50 : 0;
            return { symbol: sym, value: val, multiplier: step + 1, locked: false };
          })
        );

        // Garantam cel putin o linie de 3+ simboluri pe fiecare rotire de bonus ca sa se vada clar pasul
        const targetRow = step % rows;
        const featuredSym = Math.random() < 0.5 ? "RAF" : (paySymbols.length ? paySymbols[(step + Math.floor(Math.random() * paySymbols.length)) % paySymbols.length] : "RAF");
        for (let c = 0; c < 3; c++) {
          bonusCells[c][targetRow].symbol = c === 1 && Math.random() < 0.35 ? "RAF" : featuredSym;
        }

        const spinLine = [0, 1, 2, 3, 4].map((c) => [c, targetRow]);
        const spinHit = scoreLine(spinLine, bonusCells);
        const stepMult = Number(((spinHit ? spinHit.mult : 0.25) + 0.25 * (step + 1)).toFixed(2));
        bonusRunningMult += stepMult;

        bonusEvents.push({ type: "spin-start", modeId, bet: stake });
        bonusEvents.push({
          type: "state-update",
          namespace: "spin-counter",
          key: modeId,
          oldValue: remainingBefore,
          newValue: remainingAfter
        });
        bonusEvents.push({
          type: "board-resolve",
          modeId,
          iteration: step,
          stops: Array.from({ length: cols }, () => Math.floor(Math.random() * 20)),
          board: { width: cols, height: rows, cols, rows, cells: bonusCells }
        });
        bonusEvents.push(spinHit ? spinHit.win : {
          type: "win",
          cells: [[0, targetRow], [1, targetRow], [2, targetRow]],
          payAmount: stepMult
        });
        bonusEvents.push({ type: "spin-settle", modeId, totalWin: stepMult });
      }

      const bonusMult = Number(bonusRunningMult.toFixed(2));
      totalMult += bonusMult;
      const triggerMeetup = Math.random() < 0.45;
      if (triggerMeetup) {
        bonusEvents.push({
          type: "choice-requested",
          id: "smen-meetup",
          options: [
            { id: "collect", label: "Încasează câștigul" },
            { id: "accept", label: "Acceptă (50/50)" }
          ]
        });
      }
      bonusEvents.push({ type: "mode-exit", modeId, totalWin: bonusMult });
      bonusEvents.push({ type: "bonus-resolve", total: bonusMult });
      rounds.push({
        mode: modeId,
        events: bonusEvents
      });

      const totalWinAmount = Math.round(totalMult * stake);
      offlineBalance = Math.max(0, offlineBalance - stake + totalWinAmount);

      if (triggerMeetup) {
        pendingSmen = { modeId, stake, baseWinAmount: totalWinAmount, bonusMult };
        return {
          balance: offlineBalance,
          pendingChoice: true,
          rounds
        };
      }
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
      if (operation2 === "choose") {
        const chosenId = Array.isArray(body.optionIds) ? body.optionIds[0] : body.optionIds;
        const ctxData = pendingSmen ?? { modeId: "possession", stake: 100, baseWinAmount: 200, bonusMult: 2 };
        pendingSmen = null;
        if (chosenId === "accept") {
          const isCop = Math.random() < 0.5;
          const roadOutcome = isCop ? "4" : "3";
          const delta = isCop
            ? -Math.round(ctxData.baseWinAmount * 0.25)
            : Math.round(ctxData.baseWinAmount);
          offlineBalance = Math.max(0, offlineBalance + delta);
          return {
            balance: offlineBalance,
            totalWin: Math.max(0, ctxData.baseWinAmount + delta),
            rounds: [{
              mode: ctxData.modeId,
              events: [
                { type: "choice-resolved", id: "smen-meetup", optionId: chosenId },
                { type: "state-update", namespace: "plugin-state", key: "roadOutcome", oldValue: "0", newValue: roadOutcome }
              ]
            }]
          };
        }
        return {
          balance: offlineBalance,
          totalWin: ctxData.baseWinAmount,
          rounds: [{
            mode: ctxData.modeId,
            events: [
              { type: "choice-resolved", id: "smen-meetup", optionId: "collect" }
            ]
          }]
        };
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

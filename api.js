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
    spin: async (bet, { buy, debug: once } = {}) => {
      const isStaticHost = typeof location !== "undefined" && (
        location.hostname.endsWith("github.io") ||
        location.hostname === "localhost" ||
        location.hostname === "127.0.0.1" ||
        location.protocol === "file:"
      );
      if (isStaticHost) {
        return buildStaticSpinResult(bet, { buy, debug: once ?? debug });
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


const STATIC_SYMBOLS = [
  { id: "RAF", label: "Bora RAF · Joker", role: "wild", pays: [{ table: { 3: 1, 4: 4, 5: 15 } }] },
  { id: "NICU", label: "Nicu", role: "high", pays: [{ table: { 3: 0.8, 4: 2.5, 5: 9 } }] },
  { id: "CAT", label: "Catalizator", role: "mid", pays: [{ table: { 3: 0.55, 4: 1.8, 5: 7 } }] },
  { id: "E85", label: "Damele de pe E85", role: "mid", pays: [{ table: { 3: 0.4, 4: 1.5, 5: 5 }, anywhere: true }] },
  { id: "WITCH", label: "Vrăjitoarea satului", role: "mid", pays: [{ table: { 3: 0.4, 4: 1.5, 5: 5 } }] },
  { id: "LUTON", label: "Bacău → Luton", role: "mid", pays: [{ table: { 3: 0.35, 4: 1.2, 5: 4 } }] },
  { id: "TOMATO", label: "„Roșiile” din curte", role: "mid", pays: [{ table: { 3: 0.3, 4: 1, 5: 3 } }] },
  { id: "POLICE", label: "Dacia Poliției", role: "mid", pays: [{ table: { 3: 0.25, 4: 0.8, 5: 2.5 } }] },
  { id: "BOTTLE", label: "Tărie de doi lei", role: "low", pays: [{ table: { 3: 0.12, 4: 0.4, 5: 1.2 } }] },
  { id: "A", label: "A", role: "low", pays: [{ table: { 3: 0.2, 4: 0.62, 5: 2 } }] },
  { id: "K", label: "K", role: "low", pays: [{ table: { 3: 0.18, 4: 0.55, 5: 1.8 } }] },
  { id: "Q", label: "Q", role: "low", pays: [{ table: { 3: 0.16, 4: 0.5, 5: 1.6 } }] },
  { id: "J", label: "J", role: "low", pays: [{ table: { 3: 0.14, 4: 0.45, 5: 1.4 } }] },
  { id: "UFO", label: "OZN", role: "special", scatter: true, pays: [] },
  { id: "ROCK", label: "Piatră din Siret", role: "value", pays: [] },
  { id: "CRYSTAL", label: "Cristale 3-CMC", role: "value", pays: [] },
];

const STATIC_SYMBOL_IDS = STATIC_SYMBOLS.map((s) => s.id);

const STATIC_FALLBACK_SESSION = {
  ok: true,
  id: "static-session-1",
  sessionId: "static-session-1",
  accessToken: "static-session-token",
  balance: 10000,
  currency: "RON",
  config: {
    name: "Book of RAF",
    symbols: STATIC_SYMBOLS,
    modes: [
      { id: "base", name: "Tură de noapte", cols: 5, rows: 3, paylines: 20, symbols: STATIC_SYMBOL_IDS },
      { id: "close", name: "Închidere", cols: 5, rows: 3, paylines: 20, symbols: STATIC_SYMBOL_IDS },
      { id: "hold", name: "Energie ciudată", cols: 5, rows: 3, paylines: 20, symbols: STATIC_SYMBOL_IDS },
      { id: "blackout", name: "Noaptea Minții", cols: 5, rows: 3, paylines: 20, symbols: STATIC_SYMBOL_IDS },
      { id: "possession", name: "Nu eu, mașina!", cols: 5, rows: 3, paylines: 20, symbols: STATIC_SYMBOL_IDS },
      { id: "speciiFM", name: "FM Specii", cols: 5, rows: 3, paylines: 20, symbols: STATIC_SYMBOL_IDS },
    ],
    featureBuys: [
      { id: "bonus-close", cost: 25 },
      { id: "bonus-hold", cost: 30 },
      { id: "bonus-blackout", cost: 40 },
    ],
    bets: [100, 200, 500, 1000, 2000, 5000, 10000],
    defaultBet: 1000,
  },
};


const STATIC_BONUS_MODES = ["close", "hold", "blackout", "possession", "speciiFM"];
let staticBalance = STATIC_FALLBACK_SESSION.balance;

function buildStaticSpinResult(bet, opts = {}) {
  const safeBet = Number.isFinite(Number(bet)) && Number(bet) > 0 ? Number(bet) : 100;
  const buyMap = {
    "bonus-close": { mult: 25, mode: "close", winMult: 4.5 },
    "bonus-hold": { mult: 30, mode: "hold", winMult: 6.0 },
    "bonus-blackout": { mult: 40, mode: "blackout", winMult: 8.5 },
  };
  const buySpec = opts?.buy ? buyMap[opts.buy] : null;
  const charge = buySpec ? safeBet * buySpec.mult : safeBet;
  staticBalance = Math.max(0, staticBalance - charge);

  const roll = Math.random();
  let winMult = 0;
  if (roll < 0.22) winMult = 0.6;
  else if (roll < 0.36) winMult = 1.5;
  else if (roll < 0.43) winMult = 4.0;

  const pool = ["WITCH", "LUTON", "TOMATO", "UFO", "ROCK", "CAT", "E85", "RAF", "NICU", "POLICE", "CRYSTAL", "BOTTLE", "A", "K", "Q", "J"];
  const payPool = pool.filter((sym) => sym !== "UFO" && sym !== "ROCK" && sym !== "CRYSTAL");
  const cells = Array.from({ length: 5 }, () =>
    Array.from({ length: 3 }, () => ({ symbol: pool[Math.floor(Math.random() * pool.length)], locked: false }))
  );

  // Boost vertical/diagonal visibility on a portion of spins so directional wins are testable
  const dirRoll = Math.random();
  if (dirRoll < 0.14) {
    const col = Math.floor(Math.random() * 5);
    const sym = payPool[Math.floor(Math.random() * payPool.length)];
    for (let r = 0; r < 3; r++) {
      cells[col][r].symbol = r === 1 && Math.random() < 0.25 ? "RAF" : sym;
    }
  } else if (dirRoll < 0.28) {
    const startCol = Math.floor(Math.random() * 3);
    const up = Math.random() < 0.5;
    const sym = payPool[Math.floor(Math.random() * payPool.length)];
    const diagCoords = up
      ? [[startCol, 2], [startCol + 1, 1], [startCol + 2, 0]]
      : [[startCol, 0], [startCol + 1, 1], [startCol + 2, 2]];
    diagCoords.forEach(([c, r], idx) => {
      cells[c][r].symbol = idx === 1 && Math.random() < 0.25 ? "RAF" : sym;
    });
  }

  function scoreStaticLine(coords, boardCells) {
    const syms = coords.map(([c, r]) => boardCells[c]?.[r]?.symbol);
    if (syms.some((sym) => !sym)) return null;
    const target = syms.find((sym) => sym !== "RAF") || "RAF";
    let runLen = 0;
    for (const sym of syms) {
      if (sym === target || sym === "RAF") runLen += 1;
      else break;
    }
    if (runLen < 3) return null;
    const lineMult = 0.5 * (runLen - 2);
    return {
      win: { type: "win", cells: coords.slice(0, runLen), payAmount: lineMult },
      mult: lineMult,
    };
  }

  const staticLines = [];
  for (let r = 0; r < 3; r++) {
    staticLines.push([0, 1, 2, 3, 4].map((c) => [c, r]));
  }
  for (let c = 0; c < 5; c++) {
    staticLines.push([0, 1, 2].map((r) => [c, r]));
  }
  for (let c = 0; c <= 2; c++) {
    staticLines.push([[c, 0], [c + 1, 1], [c + 2, 2]]);
    staticLines.push([[c, 2], [c + 1, 1], [c + 2, 0]]);
  }

  const lineWins = [];
  for (const coords of staticLines) {
    const hit = scoreStaticLine(coords, cells);
    if (hit) {
      lineWins.push(hit.win);
      winMult += hit.mult;
    }
  }

  const baseEvents = [
    {
      type: "board-resolve",
      iteration: 0,
      stops: Array.from({ length: 5 }, () => Math.floor(Math.random() * 20)),
      board: { width: 5, height: 3, cells },
    },
    ...lineWins,
  ];
  if (hasCombo) {
    baseEvents.push({ type: "symbol-mutate", symbols: ["BLAT_RUN"] });
    baseEvents.push({ type: "prize-resolved", prizeId: "blat-run", amount: 0.65 });
    winMult += 0.65;
  }

  let roundWin = Math.round(winMult * safeBet);
  const rounds = [{ mode: "base", events: baseEvents }];

  const hasBonus = Boolean(buySpec) || Boolean(triggeredMode) || Math.random() < 0.15;
  let pendingChoice = false;

  if (hasBonus) {
    const modeId =
      buySpec?.mode ||
      triggeredMode ||
      STATIC_BONUS_MODES[Math.floor(Math.random() * STATIC_BONUS_MODES.length)];
    const bonusMult = buySpec?.winMult ?? (2 + Math.floor(Math.random() * 5));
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

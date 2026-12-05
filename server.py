import http.server
import json
import os
import random
import socketserver

PORT = 8000
ROOT = os.path.dirname(os.path.abspath(__file__))

TINY_PNG = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
    b"\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\rIDATx\x9cc`\x00"
    b"\x00\x00\x02\x00\x01\xe2!\xbc3\x00\x00\x00\x00IEND\xaeB`\x82"
)

SYMBOLS = [
    {"id": "RAF", "label": "Bora RAF · Joker", "role": "special", "wild": True, "scatter": True, "pays": []},
    {"id": "NICU", "label": "Spray paralizant", "role": "high", "pays": [{"table": {"3": 0.7, "4": 2.5, "5": 9}}]},
    {"id": "POLICE", "label": "Dacia Poliției", "role": "high", "pays": [{"table": {"3": 0.25, "4": 0.8, "5": 2.5}}]},
    {"id": "CRYSTAL", "label": "Cristale 3-CMC", "role": "mid", "pays": [{"table": {"3": 0.9, "4": 3, "5": 12}}]},
    {"id": "WITCH", "label": "Vrăjitoarea satului", "role": "mid", "pays": [{"table": {"3": 0.42, "4": 1.4, "5": 5}}]},
    {"id": "LUTON", "label": "Bacău → Luton", "role": "mid", "pays": [{"table": {"3": 0.35, "4": 1.2, "5": 4}}]},
    {"id": "TOMATO", "label": "„Roșiile” din curte", "role": "mid", "pays": [{"table": {"3": 0.28, "4": 0.9, "5": 3}}]},
    {"id": "CAT", "label": "Catalizator", "role": "mid", "pays": [{"table": {"3": 0.55, "4": 1.8, "5": 7}}]},
    {"id": "E85", "label": "Damele de pe E85", "role": "mid", "pays": [{"table": {"3": 0.4, "4": 1.5, "5": 5}, "anywhere": True}]},
    {"id": "BOTTLE", "label": "Tărie de doi lei", "role": "low", "pays": [{"table": {"3": 0.12, "4": 0.4, "5": 1.2}}]},
    {"id": "A", "label": "A", "role": "low", "pays": [{"table": {"3": 0.2, "4": 0.62, "5": 2}}]},
    {"id": "K", "label": "K", "role": "low", "pays": [{"table": {"3": 0.18, "4": 0.55, "5": 1.8}}]},
    {"id": "Q", "label": "Q", "role": "low", "pays": [{"table": {"3": 0.16, "4": 0.5, "5": 1.6}}]},
    {"id": "J", "label": "J", "role": "low", "pays": [{"table": {"3": 0.14, "4": 0.45, "5": 1.4}}]},
    {"id": "UFO", "label": "OZN", "role": "special", "scatter": True, "pays": []},
    {"id": "ROCK", "label": "Piatră din Siret", "role": "value", "pays": []},
]

SYMBOL_IDS = [s["id"] for s in SYMBOLS]
PAY_MULT = {
    "CRYSTAL": 12,
    "NICU": 9,
    "CAT": 7,
    "WITCH": 5,
    "E85": 5,
    "LUTON": 4,
    "TOMATO": 3,
    "POLICE": 2.5,
    "A": 2,
    "K": 1.8,
    "Q": 1.6,
    "J": 1.4,
    "BOTTLE": 1.2,
    "ROCK": 4.4,
    "RAF": 15,
    "UFO": 10,
}

BONUS_MODES = ["close", "hold", "blackout", "possession", "speciiFM"]

SESSION_STATE = {
    "balance": 10000,
    "currency": "RON",
}


def build_session_payload():
    return {
        "ok": True,
        "id": "local-session-1",
        "sessionId": "local-session-1",
        "accessToken": "local-dev-token",
        "balance": SESSION_STATE["balance"],
        "currency": SESSION_STATE["currency"],
        "config": {
            "name": "Book of RAF",
            "symbols": SYMBOLS,
            "modes": [
                {"id": "base", "name": "Tură de noapte", "cols": 5, "rows": 3, "paylines": 20, "symbols": SYMBOL_IDS},
                {"id": "speciiFM", "name": "Tură de noapte", "cols": 5, "rows": 3, "paylines": 20, "symbols": SYMBOL_IDS},
                {"id": "close", "name": "Întâlniri de gradul trei", "cols": 5, "rows": 3, "paylines": 20, "symbols": SYMBOL_IDS},
                {"id": "hold", "name": "Energie ciudată", "cols": 5, "rows": 3, "paylines": 20, "symbols": SYMBOL_IDS},
                {"id": "blackout", "name": "Noaptea Minții", "cols": 5, "rows": 3, "paylines": 20, "symbols": SYMBOL_IDS},
                {"id": "possession", "name": "Nu eu, mașina!", "cols": 5, "rows": 3, "paylines": 20, "symbols": SYMBOL_IDS},
            ],
            "featureBuys": [
                {"id": "bonus-close", "cost": 25},
                {"id": "bonus-hold", "cost": 30},
                {"id": "bonus-blackout", "cost": 40},
            ],
            "bets": [1, 2, 5, 10, 20, 50, 100],
            "defaultBet": 10,
        },
    }


def _score_line(coords, cells):
    syms = [cells[c][r]["symbol"] for c, r in coords]
    non_wild = [sym for sym in syms if sym != "RAF"]
    target = non_wild[0] if non_wild else "RAF"
    run_len = 0
    for sym in syms:
        if sym == target or sym == "RAF":
            run_len += 1
        else:
            break
    if run_len < 3:
        return None
    mult = PAY_MULT.get(target, 1) * (run_len - 2)
    return {
        "win": {"type": "win", "cells": [[c, r] for c, r in coords[:run_len]], "payAmount": mult},
        "mult": mult,
    }


def evaluate_board(cells):
    # cells[col][row] -> 5 coloane x 3 rânduri
    cols = len(cells)
    rows = len(cells[0]) if cols else 0
    wins = []
    total_mult = 0.0

    lines = []
    for r in range(rows):
        lines.append([(c, r) for c in range(cols)])

    for c in range(cols):
        lines.append([(c, r) for r in range(rows)])

    if cols >= 3 and rows >= 3:
        diag_down = [(i, i) for i in range(min(cols, rows))]
        diag_up = [(i, rows - 1 - i) for i in range(min(cols, rows))]
        lines.extend([diag_down, diag_up])

    for coords in lines:
        scored = _score_line(coords, cells)
        if scored:
            wins.append(scored["win"])
            total_mult += scored["mult"]

    return wins, total_mult


WEIGHTED_POOL = (
    ["WITCH", "LUTON", "TOMATO", "UFO", "ROCK", "CAT", "E85"] * 3
    + ["RAF", "NICU", "POLICE", "CRYSTAL", "BOTTLE"] * 2
    + ["A", "K", "Q", "J"]
)

def make_board(cols=5, rows=3, force_win=False):
    cells = [
        [{"symbol": random.choice(WEIGHTED_POOL), "locked": False} for _ in range(rows)]
        for _ in range(cols)
    ]
    if force_win:
        row = random.randrange(rows)
        sym = random.choice(["RAF", "NICU", "POLICE", "CRYSTAL", "BOTTLE", "E85", "A", "K"])
        match_cols = random.choice([3, 4, 5])
        for c in range(match_cols):
            cells[c][row]["symbol"] = sym
    return cells


def build_spin_result(bet, buy_id=None):
    bet = max(1, int(bet or 10))
    cost = bet
    if buy_id == "bonus-close":
        cost = bet * 25
    elif buy_id == "bonus-hold":
        cost = bet * 30
    elif buy_id == "bonus-blackout":
        cost = bet * 40

    SESSION_STATE["balance"] = max(0, SESSION_STATE["balance"] - cost)

    rounds = []
    total_win_money = 0

    # Runda de bază cu câștig pe ~45% din spin-uri
    base_cells = make_board(5, 3, force_win=(random.random() < 0.45))
    base_wins, base_mult = evaluate_board(base_cells)
    base_win_money = int(round(base_mult * bet))
    total_win_money += base_win_money

    base_events = [
        {
            "type": "board-resolve",
            "iteration": 0,
            "stops": [random.randint(0, 19) for _ in range(5)],
            "board": {"width": 5, "height": 3, "cells": base_cells},
        }
    ] + base_wins

    rounds.append({"mode": "base", "events": base_events})

    # Numără simbolurile speciale de pe tablă pentru declanșarea modurilor din reguli
    flat_syms = [cell["symbol"] for col in base_cells for cell in col]
    ufo_count = flat_syms.count("UFO")
    rock_count = flat_syms.count("ROCK")
    has_raf = "RAF" in flat_syms
    has_cat = "CAT" in flat_syms
    has_crystal = "CRYSTAL" in flat_syms

    bonus_mode = None
    if buy_id == "bonus-close":
        bonus_mode = "close"
    elif buy_id == "bonus-hold":
        bonus_mode = "hold"
    elif buy_id == "bonus-blackout":
        bonus_mode = "blackout"
    elif ufo_count >= 3:
        bonus_mode = "close"
    elif rock_count >= 3:
        bonus_mode = "hold"
    elif has_raf and has_cat and has_crystal:
        bonus_mode = "blackout"
    elif random.random() < 0.15:
        bonus_mode = random.choice(BONUS_MODES)

    if bonus_mode:
        bonus_cells = make_board(5, 3, force_win=True)
        bonus_wins, bonus_mult = evaluate_board(bonus_cells)
        bonus_win_money = int(round(max(bonus_mult, 3) * bet))
        total_win_money += bonus_win_money

        rounds.append({
            "mode": bonus_mode,
            "events": [
                {"type": "mode-enter", "modeId": bonus_mode, "spins": 3},
                {
                    "type": "board-resolve",
                    "iteration": 0,
                    "stops": [random.randint(0, 19) for _ in range(5)],
                    "board": {"width": 5, "height": 3, "cells": bonus_cells},
                },
                *bonus_wins,
                {"type": "mode-exit", "modeId": bonus_mode, "totalWin": bonus_win_money / max(1, bet)},
            ],
        })

    trigger_choice = bonus_mode in ("possession", "speciiFM") and random.random() < 0.55
    if trigger_choice:
        rounds.append({
            "mode": bonus_mode or "possession",
            "events": [
                {
                    "type": "choice-requested",
                    "title": "CONTROL PE VOLAN · RAF",
                    "prompt": "Alege o opțiune înainte de următoarea etapă:",
                    "options": [
                        {"id": "gas", "label": "FULL GAS (Risc + Bonus)"},
                        {"id": "safe", "label": "FRÂNĂ LA LIMITĂ (Câștig sigur)"},
                    ],
                }
            ],
        })

    SESSION_STATE["balance"] += total_win_money

    return {
        "ok": True,
        "balance": SESSION_STATE["balance"],
        "totalWin": total_win_money,
        "pendingChoice": bool(trigger_choice),
        "rounds": rounds,
    }


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def guess_type(self, path):
        if path.endswith(".js") or path.endswith(".mjs"):
            return "application/javascript; charset=utf-8"
        if path.endswith(".woff2"):
            return "font/woff2"
        if path.endswith(".svg"):
            return "image/svg+xml"
        return super().guess_type(path)

    def _send_json(self, payload, status=200):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self):
        content_len = int(self.headers.get("Content-Length", 0) or 0)
        if content_len <= 0:
            return {}
        raw = self.rfile.read(content_len).decode("utf-8", errors="ignore")
        try:
            return json.loads(raw)
        except Exception:
            return {}

    def _handle_custom_routes(self):
        clean_path = self.path.split("?", 1)[0].lstrip("/")

        if (clean_path == "manifest.json" or clean_path.endswith("/manifest.json")) and not os.path.exists(os.path.join(ROOT, clean_path)):
            self._send_json({
                "name": "Book of RAF",
                "short_name": "RAF",
                "start_url": "/",
                "display": "standalone",
                "icons": []
            })
            return True

        if clean_path.endswith("/api/session") or clean_path == "api/session" or "session" in clean_path:
            self._read_json_body()
            self._send_json(build_session_payload())
            return True

        if clean_path.endswith("/api/spin") or clean_path == "api/spin":
            req = self._read_json_body()
            bet = req.get("bet", 10)
            buy_id = req.get("buy")
            self._send_json(build_spin_result(bet, buy_id))
            return True

        if clean_path.startswith("api/"):
            self._read_json_body()
            self._send_json({"ok": True, "balance": SESSION_STATE["balance"]})
            return True

        return False

    def do_POST(self):
        if self._handle_custom_routes():
            return
        self._send_json({"ok": True})

    def do_GET(self):
        if self._handle_custom_routes():
            return

        clean_path = self.path.split("?", 1)[0].lstrip("/")
        full_path = os.path.join(ROOT, clean_path)

        if clean_path == "" or os.path.isdir(full_path) or os.path.exists(full_path):
            return super().do_GET()

        ext = os.path.splitext(clean_path)[1].lower()
        if ext in (".png", ".jpg", ".jpeg", ".webp", ".gif"):
            self.send_response(200)
            self.send_header("Content-Type", "image/png")
            self.send_header("Content-Length", str(len(TINY_PNG)))
            self.end_headers()
            self.wfile.write(TINY_PNG)
            return

        if ext == ".svg":
            svg = b'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"></svg>'
            self.send_response(200)
            self.send_header("Content-Type", "image/svg+xml")
            self.send_header("Content-Length", str(len(svg)))
            self.end_headers()
            self.wfile.write(svg)
            return

        return super().do_GET()

with socketserver.TCPServer(("", PORT), Handler) as httpd:
    print(f"Serving {ROOT} at http://localhost:{PORT} (Ctrl+C to stop)")
    httpd.serve_forever()

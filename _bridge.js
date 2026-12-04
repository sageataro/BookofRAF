(function previewBridge(parentOrigins, revisionId, bundleSha256, base, savedShell, progressive) {
  const artUrl = new URL(location.href);
  if (!["prototype", "stylized"].includes(artUrl.searchParams.get("art"))) {
    artUrl.searchParams.set("art", "stylized");
    history.replaceState(history.state, "", artUrl);
  }
  if (progressive) {
    const mode = artUrl.searchParams.get("art");
    if (mode === "stylized") {
      const map3 = document.createElement("script");
      map3.type = "importmap";
      map3.textContent = JSON.stringify({ imports: { [base + "/kit/player.js"]: base + "/kit/_progressive-player.js" } });
      document.head.append(map3);
    }
  }
  const send = (data2) => {
    for (const origin of parentOrigins) parent.postMessage({ protocol: "slot-studio.preview/v1", revisionId, bundleSha256, ...data2 }, origin);
  };
  const request = window.fetch.bind(window);
  let demoId = new URLSearchParams(location.hash.slice(1)).get("studio-demo");
  let sessionId, demo, result, failed = false, choiceIndex = 0;
  let platform3, connected = false, nextRequest = 0, stagedRevision;
  const pending = /* @__PURE__ */ new Map();
  let connectReady = Promise.resolve(false);
  if (parentOrigins.length && typeof MessageChannel !== "undefined") {
    const channel = new MessageChannel();
    platform3 = channel.port1;
    connectReady = new Promise((resolve3) => {
      const timeout = setTimeout(() => resolve3(false), 2e3);
      platform3.onmessage = ({ data: data2 }) => {
        if (!data2 || data2.protocol !== "slot-studio.platform/v1") return;
        if (data2.type === "connected") {
          connected = true;
          clearTimeout(timeout);
          resolve3(true);
        }
        if (data2.type === "response" && pending.has(data2.id)) {
          const entry = pending.get(data2.id);
          pending.delete(data2.id);
          clearTimeout(entry.timer);
          if (!Number.isInteger(data2.status) || data2.status < 200 || data2.status > 599 || typeof data2.body !== "string" || data2.body.length > 4 * 1024 * 1024) {
            entry.reject(new Error("Invalid platform response"));
            return;
          }
          entry.resolve(new Response(data2.body, { status: data2.status, headers: { "content-type": data2.contentType ?? "application/json", ...data2.sequence ? { "x-preview-sequence": data2.sequence } : {} } }));
        }
        if (data2.type === "prepare-revision" && connected) {
          const target = data2.access;
          const reply = (ok) => platform3.postMessage({ protocol: "slot-studio.platform/v1", type: "revision-result", id: data2.id, ok });
          if (!target || !/^[a-f0-9-]{36}$/.test(target.revisionId) || target.origin !== location.origin || window.__game?.busy || window.__game?.choose || typeof window.__studioPrepareArtwork !== "function") {
            reply(false);
            return;
          }
          const targetBase = "/_revisions/" + target.revisionId;
          Promise.resolve().then(async () => {
            const apply = await window.__studioPrepareArtwork({ from: data2.from, to: target.fingerprints, base: targetBase });
            stagedRevision = { id: data2.id, target, apply };
            reply(true);
          }).catch(() => reply(false));
        }
        if (data2.type === "commit-revision" && connected) {
          let ok = false;
          if (stagedRevision?.id === data2.id) try {
            stagedRevision.apply();
            revisionId = stagedRevision.target.revisionId;
            bundleSha256 = stagedRevision.target.bundleSha256;
            result = void 0;
            ok = true;
          } catch {
          } finally {
            stagedRevision = void 0;
          }
          platform3.postMessage({ protocol: "slot-studio.platform/v1", type: "revision-result", id: data2.id, ok });
        }
        if (data2.type === "run-demo" && connected) startDemo(data2.demo);
        if (data2.type === "return-to-play" && connected) {
          returning = true;
          if (!window.__game?.busy) finishReturn();
          else demoState("playing", "Finishing the current demo round\u2026");
        }
      };
      platform3.start();
      parent.postMessage({ protocol: "slot-studio.platform/v1", type: "connect", revisionId, bundleSha256 }, parentOrigins[0], [channel.port2]);
    });
  }
  const platformRequest = async (operation2, input, init) => {
    if (!connected) await connectReady;
    if (!connected) {
      const url = new URL(typeof input === "string" ? input : input.url ?? input, location.href);
      if (url.origin === location.origin && url.pathname === "/api/" + operation2) {
        const path = base + url.pathname + url.search;
        return request(input instanceof Request ? new Request(location.origin + path, input) : path, init);
      }
      return request(input, init);
    }
    if (pending.size >= 8) throw new Error("Too many platform requests");
    const id = String(++nextRequest);
    const body = JSON.parse(init?.body ?? (input instanceof Request ? await input.clone().text() : "{}"));
    return new Promise((resolve3, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error("Platform request timed out"));
      }, 12e4);
      pending.set(id, { resolve: resolve3, reject, timer });
      platform3.postMessage({ protocol: "slot-studio.platform/v1", type: "request", id, operation: operation2, body });
    });
  };
  const demoState = (state2, message) => send({ type: "demo-state", state: state2, message });
  const fail = (message) => {
    if (!failed) {
      failed = true;
      demoState("error", message);
    }
  };
  let recovery;
  const recoverSession = () => {
    if (recovery) return;
    const doc = window.document;
    recovery = doc.createElement("dialog");
    recovery.setAttribute("aria-labelledby", "preview-recovery-title");
    recovery.setAttribute("aria-describedby", "preview-recovery-description");
    recovery.style.cssText = "background:#171717;color:#fafafa;border:1px solid #525252;border-radius:8px;padding:24px;max-width:360px;font:16px/1.5 system-ui,sans-serif;";
    const title = doc.createElement("h2");
    title.id = "preview-recovery-title";
    title.textContent = "This game is no longer active";
    title.style.cssText = "font-size:20px;margin:0 0 12px;";
    const description = doc.createElement("p");
    description.id = "preview-recovery-description";
    description.textContent = "Other game tabs or reloads have replaced this game. Reload to start a new game. Your previous balance and any unfinished bonus will not carry over.";
    const reload = doc.createElement("button");
    reload.textContent = "Reload game";
    reload.style.cssText = "background:#fafafa;color:#171717;border:0;border-radius:4px;padding:12px 16px;font:inherit;cursor:pointer;";
    reload.addEventListener("click", () => location.reload());
    recovery.addEventListener("cancel", (event) => event.preventDefault());
    recovery.append(title, description, reload);
    doc.body.append(recovery);
    recovery.showModal();
    reload.focus();
  };
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === "string" ? input : input.url ?? input, location.href);
    const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    const operation2 = url.origin === location.origin && method === "POST" && ["session", "spin", "choose"].find((name) => url.pathname === "/api/" + name || url.pathname === base + "/api/" + name);
    if (demoId && !connected && operation2 === "spin") {
      const body = JSON.parse(init?.body ?? (input instanceof Request ? await input.clone().text() : "{}"));
      init = { ...init, body: JSON.stringify({ ...body, demoId }) };
    }
    const response = operation2 ? await platformRequest(operation2, input, init) : await request(input, init);
    if (!operation2) return response;
    try {
      if (response.status === 401) send({ type: "expired" });
      if (response.status === 404 && response.headers.get("x-preview-error") === "invalid_session" && !connected) recoverSession();
      if (!response.ok) {
        if (demoId) {
          const message = await response.clone().text();
          fail(["The game definition changed. Re-author this demo before replaying it.", "This demo requires an authored deterministic recipe.", "The demo recipe could not execute. Check its definition and decisions.", "Demo finished. Run it again from Studio."].includes(message) ? message : "Demo request failed.");
        }
      } else {
        const body = await response.clone().json();
        if (operation2 === "session") {
          sessionId = body.id;
          demo = body.config?.studioDemo;
          if (demoId && !connected) await selectStandaloneDemo(demoId);
        } else {
          result = body;
          const header = response.headers.get("x-preview-sequence");
          const sequence = header !== null && /^\d+$/.test(header) ? Number(header) : NaN;
          if (!Number.isSafeInteger(sequence) || sequence < 0) throw new Error("inspection");
          send({ type: "round", event: { sequence, revisionId, bundleSha256, sessionId, demoId, result: body } });
          if (demoId) demoState("playing", "Playing demo\u2026");
        }
      }
    } catch {
      send({ type: "error", kind: "inspection" });
      if (demoId) fail("The game could not play this demo.");
    }
    return response;
  };
  const locationOf = (value) => {
    try {
      const url = new URL(value, location.href);
      return url.origin === location.origin && /^[/a-zA-Z0-9_.-]{1,160}$/.test(url.pathname) ? url.pathname : void 0;
    } catch {
      return void 0;
    }
  };
  addEventListener("error", (event) => {
    const resource = event.target && event.target !== window;
    send({
      type: "error",
      kind: resource ? "resource" : event.error?.name === "SyntaxError" ? "syntax" : "runtime",
      source: locationOf(resource ? event.target.src || event.target.href : event.filename),
      line: Number.isSafeInteger(event.lineno) ? event.lineno : void 0
    });
    if (demoId) fail("The game could not render this demo.");
  }, true);
  addEventListener("unhandledrejection", (event) => {
    send({ type: "error", kind: event.reason?.name === "SyntaxError" ? "syntax" : "rejection" });
    if (demoId) fail("The game could not render this demo.");
  });
  window.document?.addEventListener("load", (event) => {
    if (event.target?.tagName === "SCRIPT" && window.PIXI?.VERSION === "7.4.3") {
      window.PIXI.Assets.setPreferences({ preferWorkers: false });
    }
  }, true);
  addEventListener("load", () => send({ type: "document_loaded" }));
  if (typeof MutationObserver !== "undefined") {
    const observePlayer = () => {
      if (!document.querySelector("#stage") || !document.querySelector("#loading")) return;
      if (document.title === "Saved player fixture" && document.querySelector("#loading").textContent === "Loading saved player\u2026Please wait" && [...document.querySelectorAll("style")].some((style) => style.textContent === savedShell.legacyStyle)) {
        const style = document.createElement("style");
        style.dataset.studioSavedPlayerShell = "";
        style.textContent = savedShell.style;
        document.head.append(style);
      }
      let complete = false;
      const observer = new MutationObserver(() => {
        if (complete || !window.__game || document.querySelector("#loading") || !document.querySelector("#stage canvas")) return;
        complete = true;
        observer.disconnect();
        clearTimeout(timeout);
        performance.mark("studio:player-initialized");
        send({ type: "player_initialized" });
      });
      const timeout = setTimeout(() => observer.disconnect(), 6e4);
      observer.observe(document.body, { childList: true, subtree: true });
      addEventListener("pagehide", () => {
        observer.disconnect();
        clearTimeout(timeout);
      }, { once: true });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", observePlayer, { once: true });
    else observePlayer();
  }
  let tick, returning = false;
  function finishReturn() {
    clearInterval(tick);
    returning = false;
    demoId = null;
    demo = null;
    result = null;
    demoState("idle", "Choose a demo to send its events to the player.");
  }
  function startDemo(spec) {
    if (!spec || typeof spec.id !== "string" || spec.id.length > 80 || window.__game?.busy) {
      demoState("error", "Wait for the current round to finish.");
      return;
    }
    clearInterval(tick);
    demoId = spec.id;
    demo = spec;
    result = null;
    choiceIndex = 0;
    failed = false;
    returning = false;
    playDemo();
  }
  function playDemo() {
    demoState("loading", "Loading demo\u2026");
    const started = Date.now();
    let launched = false, finished = false, selecting = false;
    tick = setInterval(async () => {
      if (failed || finished) {
        clearInterval(tick);
        return;
      }
      if (Date.now() - started > 12e4) {
        fail("Demo playback timed out. Try again.");
        return;
      }
      const game = window.__game;
      if (!launched) {
        if (!sessionId || !demo || typeof game?.spin !== "function" || typeof game.busy !== "boolean") {
          if (Date.now() - started > 15e3) fail("This game does not expose the demo playback controls.");
          return;
        }
        launched = true;
        demoState("playing", "Executing demo\u2026");
        Promise.resolve().then(() => game.spin(demo.start?.buy)).then(() => {
          if (!failed && choiceIndex < (demo.choices?.length ?? 0)) {
            fail("The demo did not use its complete choice path.");
            return;
          }
          if (!failed && result && !game.busy) {
            finished = true;
            clearInterval(tick);
            const message = result.settled === false || result.pendingChoice ? "Demo paused at its authored boundary." : "Demo round complete. Keep playing or run another demo.";
            demoId = null;
            demo = null;
            demoState("completed", message);
          } else if (!failed) fail("The game did not complete the requested demo.");
        }).catch(() => fail("The game could not play this demo."));
      }
      if (selecting || !result?.pendingChoice || typeof game.choose !== "function") return;
      selecting = true;
      try {
        const choice = result.rounds.flatMap((call) => call.events).filter((event) => event.type === "choice-requested").at(-1);
        const ids = demo.choices?.[choiceIndex]?.optionIds;
        if (!ids) return;
        const index = choice?.options?.findIndex((option) => option.id === ids[0]);
        if (ids && ids.length !== 1 || index < 0 || !choice?.options?.[index] || choiceIndex >= 100) {
          fail("This demo choice is not supported by the game.");
          return;
        }
        choiceIndex++;
        result = null;
        game.choose(index);
      } finally {
        selecting = false;
      }
    }, 100);
  }
  async function selectStandaloneDemo(id) {
    if (connected) return;
    if (window.__game?.busy || selectingDemo) {
      demoState("error", "Wait for the current round to finish.");
      return;
    }
    if (!id) {
      finishReturn();
      return;
    }
    if (!sessionId) {
      demoId = id;
      return;
    }
    selectingDemo = true;
    try {
      const response = await request(base + "/api/demo/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ demoId: id, id: sessionId })
      });
      if (!response.ok) throw Error("demo");
      const body = await response.json();
      startDemo(body.config?.studioDemo);
    } catch {
      failed = false;
      fail("The game could not load this demo.");
    } finally {
      selectingDemo = false;
    }
  }
  let selectingDemo = false;
  addEventListener("studio-demo-select", (event) => {
    selectStandaloneDemo(event.detail);
  });
})(["https://slots2.renderwolf.ai"],"6a31e433-cd94-4584-8dbc-4f9d2f9274f1","9407d68eba3417918b4d4ccb49b8b4f04a11f81c74702711f64af939d24c8a07","/_revisions/6a31e433-cd94-4584-8dbc-4f9d2f9274f1",{"legacyStyle":"html,body{margin:0;height:100%;background:#0b0d1a}body{display:flex;align-items:center;justify-content:center}canvas{display:block}#stage{position:relative}#loading{color:white}#paytable{display:none}#paytable.open{display:block;position:absolute;inset:0;overflow:auto;background:#0b0d1a;color:white}","style":"html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#0b0d1a}body{display:flex;align-items:center;justify-content:center;font-family:Inter,system-ui,sans-serif}canvas{display:block;max-width:100%;max-height:100%}#stage{position:relative;flex:none}#loading{position:fixed;inset:0;z-index:1000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:24px;box-sizing:border-box;background:#0b0d1a;color:#ededed;text-align:center;font-size:14px;line-height:1.5}#loading small{display:block;color:#a3a3a3;font-size:12px}#paytable{display:none}#paytable.open{display:block;position:absolute;inset:0;overflow:auto;background:#0b0d1a;color:white}"},true);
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
      const session = await post("session");
      id = session.id;
      accessToken = session.accessToken;
      return session;
    },
    spin: (bet, { buy, debug: once } = {}) => post("spin", { id, bet, buy, debug: once ?? debug }),
    choose: (optionIds) => post("choose", { id, optionIds })
  };
};

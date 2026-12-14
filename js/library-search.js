/* global jQuery, CONFIG */
(() => {
  const modal = jQuery("#modalSearch"),
    input = document.querySelector("#local-search-input");
  const result = document.querySelector("#local-search-result");
  if (!input || !result) return;
  let request, entries;
  function render() {
    if (!entries) return;
    const words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    result.replaceChildren();
    if (!words.length) return;
    const matches = entries
      .filter((e) => words.every((w) => e.index.includes(w)))
      .sort(
        (a, b) =>
          Number(b.title.toLowerCase().includes(words[0])) -
          Number(a.title.toLowerCase().includes(words[0]))
      );
    for (const e of matches) {
      const a = document.createElement("a");
      a.href = e.url;
      a.className = "list-group-item list-group-item-action search-list-title";
      a.textContent = e.title;
      const p = document.createElement("p");
      p.className = "search-list-content";
      const pos = Math.max(0, e.content.toLowerCase().indexOf(words[0]) - 24);
      const snippet = e.content.slice(pos, pos + 105);
      const pattern = new RegExp(
        words.map((w) => w.replace(/[.*+?^$()|[\]\\{}]/g, "\\$&")).join("|"),
        "giu"
      );
      let from = 0;
      if (pos) p.append("…");
      for (const m of snippet.matchAll(pattern)) {
        const mark = document.createElement("mark");
        mark.textContent = m[0];
        p.append(snippet.slice(from, m.index), mark);
        from = m.index + m[0].length;
      }
      p.append(snippet.slice(from), pos + 105 < e.content.length ? "…" : "");
      result.append(a, p);
    }
    if (!matches.length) result.textContent = "没有匹配的文章，试试更短的关键词。";
  }
  input.addEventListener("input", render);
  modal.on("shown.bs.modal", () => input.focus());
  modal.on("hidden.bs.modal", () => {
    input.value = "";
    result.replaceChildren();
  });
  modal.on("show.bs.modal", async () => {
    if (entries) return;
    result.textContent = "正在加载索引…";
    try {
      request ||= fetch(CONFIG.search_path, { cache: "force-cache" }).then((r) => {
        if (!r.ok) throw Error("index");
        return r.text();
      });
      const doc = new DOMParser().parseFromString(await request, "application/xml");
      if (doc.querySelector("parsererror")) throw Error("xml");
      entries = Array.from(doc.querySelectorAll("entry"), (item) => {
        const get = (tag) => item.querySelector(tag).textContent;
        const title = get("title"),
          content = get("content");
        return { title, content, url: get("url"), index: (title + " " + content).toLowerCase() };
      });
      render();
    } catch {
      request = null;
      result.textContent = "索引暂不可用，请重新打开搜索。";
    }
  });
})();

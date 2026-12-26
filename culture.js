(() => {
  const PEOPLE = window.LIFE_PEOPLE || [];
  const ARTS = window.LIFE_ARTS || [];

  const isDone = (prefix, id) => localStorage.getItem(prefix + id) === "1";
  const toggleDone = (prefix, id) => {
    const next = !isDone(prefix, id);
    if (next) localStorage.setItem(prefix + id, "1");
    else localStorage.removeItem(prefix + id);
  };

  let pCat = "전체";
  let pQ = "";
  let aKind = "전체";
  let aQ = "";

  const $ = (s) => document.querySelector(s);
  const notesView = $("#notes-view");
  const cardsView = $("#cards-view");
  const peopleView = $("#people-view");
  const artsView = $("#arts-view");

  function setMainTab(tab) {
    notesView.hidden = tab !== "notes";
    cardsView.hidden = tab !== "cards";
    peopleView.hidden = tab !== "people";
    artsView.hidden = tab !== "arts";
    document.querySelectorAll(".mode-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.mode === tab);
    });
    if (tab === "people") renderPeople();
    if (tab === "arts") renderArts();
  }

  // Override mode-btn click binding so all 4 tabs switch cleanly
  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const m = btn.dataset.mode;
      sessionStorage.setItem("lk_mode", m);
      setMainTab(m);
    });
  });

  // PEOPLE
  function renderPeople() {
    const count = PEOPLE.filter((p) => isDone("ppl_", p.id)).length;
    const pct = PEOPLE.length ? Math.round((count / PEOPLE.length) * 100) : 0;
    $("#ppl-prog-text").textContent = `알아둔 위인 ${count} / ${PEOPLE.length}명 (${pct}%)`;
    $("#ppl-prog-bar").style.width = pct + "%";

    const cats = ["전체", ...Array.from(new Set(PEOPLE.map((p) => p.cat)))];
    const catsEl = $("#ppl-cats");
    catsEl.innerHTML = cats
      .map((c) => `<button class="chip ${pCat === c ? "active" : ""}" data-pcat="${c}" type="button">${c}</button>`)
      .join("");
    catsEl.querySelectorAll("button").forEach((b) => {
      b.addEventListener("click", () => {
        pCat = b.dataset.pcat;
        renderPeople();
      });
    });

    const q = pQ.trim().toLowerCase();
    const list = PEOPLE.filter((p) => {
      if (pCat !== "전체" && p.cat !== pCat) return false;
      if (q && !(p.name + p.era + p.role + p.core + p.work + p.cat).toLowerCase().includes(q)) return false;
      return true;
    });

    $("#ppl-count").textContent = `${list.length}명`;
    $("#ppl-list").innerHTML = list
      .map((p) => {
        const done = isDone("ppl_", p.id);
        return `
          <button class="enc-card ${done ? "is-done" : ""}" data-pid="${p.id}" type="button">
            <div class="enc-top">
              <span class="enc-badge">${p.cat} · ${p.era}</span>
              <span class="enc-year">${p.year}</span>
            </div>
            <div class="enc-name">${p.name} <span class="enc-role">${p.role}</span></div>
            <div class="enc-core">${p.core}</div>
            <div class="enc-work">대표: ${p.work}${done ? " · ✓ 체크함" : ""}</div>
          </button>`;
      })
      .join("");

    $("#ppl-list").querySelectorAll(".enc-card").forEach((el) => {
      el.addEventListener("click", () => {
        toggleDone("ppl_", el.dataset.pid);
        renderPeople();
      });
    });
  }

  // ARTS
  function renderArts() {
    const count = ARTS.filter((a) => isDone("art_", a.id)).length;
    const pct = ARTS.length ? Math.round((count / ARTS.length) * 100) : 0;
    $("#art-prog-text").textContent = `체크한 명작 ${count} / ${ARTS.length}선 (${pct}%)`;
    $("#art-prog-bar").style.width = pct + "%";

    const kinds = ["전체", "미술", "음악"];
    const kindsEl = $("#art-kinds");
    kindsEl.innerHTML = kinds
      .map((k) => `<button class="chip ${aKind === k ? "active" : ""}" data-akind="${k}" type="button">${k}</button>`)
      .join("");
    kindsEl.querySelectorAll("button").forEach((b) => {
      b.addEventListener("click", () => {
        aKind = b.dataset.akind;
        renderArts();
      });
    });

    const q = aQ.trim().toLowerCase();
    const list = ARTS.filter((a) => {
      if (aKind !== "전체" && a.kind !== aKind) return false;
      if (q && !(a.title + a.creator + a.era + a.point + a.kind).toLowerCase().includes(q)) return false;
      return true;
    });

    $("#art-count").textContent = `${list.length}선`;
    $("#art-list").innerHTML = list
      .map((a) => {
        const done = isDone("art_", a.id);
        return `
          <button class="enc-card ${done ? "is-done" : ""}" data-aid="${a.id}" type="button">
            <div class="enc-top">
              <span class="enc-badge ${a.kind === "음악" ? "music" : "art"}">${a.kind} · ${a.era}</span>
              ${done ? `<span class="enc-year" style="color:var(--ok);font-weight:700">✓ 감상함</span>` : ""}
            </div>
            <div class="enc-name">${a.title}</div>
            <div class="enc-role" style="margin:0">${a.creator}</div>
            <div class="enc-core">${a.point}</div>
          </button>`;
      })
      .join("");

    $("#art-list").querySelectorAll(".enc-card").forEach((el) => {
      el.addEventListener("click", () => {
        toggleDone("art_", el.dataset.aid);
        renderArts();
      });
    });
  }

  const pSearch = $("#ppl-search");
  if (pSearch) {
    pSearch.addEventListener("input", () => {
      pQ = pSearch.value;
      renderPeople();
    });
  }
  const aSearch = $("#art-search");
  if (aSearch) {
    aSearch.addEventListener("input", () => {
      aQ = aSearch.value;
      renderArts();
    });
  }

  // Restore saved tab if people or arts
  const saved = sessionStorage.getItem("lk_mode");
  if (saved === "people" || saved === "arts") {
    setMainTab(saved);
  }
})();

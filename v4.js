(() => {
  const PZ = window.LIFE_PUZZLES || [];
  const UN = window.LIFE_UNITS || [];
  const BZ = window.LIFE_BIZ || [];
  const HJ = window.LIFE_HANJA || [];
  const TK = window.LIFE_TALK || [];
  const TS = window.LIFE_TASTE || [];
  const TR = window.LIFE_TRAVEL || [];
  const TL = window.LIFE_TIMELINE || [];
  const CUR = window.LIFE_CURRICULUM || [];
  const TERMS = window.LIFE_TERMS || [];

  const moreView = document.getElementById("more-view");
  if (!moreView) return;

  const isDone = (p, id) => localStorage.getItem(p + id) === "1";
  const toggleDone = (p, id) => {
    if (isDone(p, id)) localStorage.removeItem(p + id);
    else localStorage.setItem(p + id, "1");
  };
  const getWrong = () => {
    try { return JSON.parse(localStorage.getItem("v4_wrong") || "[]"); } catch { return []; }
  };
  const saveWrong = (arr) => {
    try { localStorage.setItem("v4_wrong", JSON.stringify(arr.slice(-80))); } catch {}
  };

  let sub = sessionStorage.getItem("lk_v4_sub") || "puzzle";
  let qFilter = "전체";
  let searchQ = "";
  let revealSet = new Set();

  // Quiz state (shared for curquiz & daily5)
  let quizItems = [];
  let qIdx = 0;
  let qPicked = null;
  let qScore = 0;
  let qOpts = [];

  const SUBS = [
    ["puzzle", `두뇌 퀴즈 (${PZ.length})`],
    ["units", `단위·계산기`],
    ["curquiz", `교과 퀴즈`],
    ["daily5", `랜덤 5분`],
    ["biz", `비즈니스 (${BZ.length})`],
    ["hanja", `한자 (${HJ.length})`],
    ["talk", `대화법 (${TK.length})`],
    ["taste", `미식·향수 (${TS.length})`],
    ["travel", `여행·수도 (${TR.length})`],
    ["timeline", `연표 (${TL.length})`],
  ];

  const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function buildQuizPool(mode) {
    if (mode === "curquiz") {
      const shuffled = [...CUR].sort(() => Math.random() - 0.5).slice(0, 10);
      return shuffled.map((it) => ({
        key: "c_" + it.id,
        badge: `${it.subject} · ${it.level}`,
        prompt: `다음 설명에 해당하는 교과 단원은?\n\n${it.core.slice(0, 110)}${it.core.length > 110 ? "..." : ""}`,
        answer: it.title,
        pool: CUR.filter((x) => x.id !== it.id).map((x) => x.title),
        explain: it.example ? `예시: ${it.example}` : it.core,
      }));
    }
    // daily5: mix of terms + curriculum + wrong note boost
    const wrongKeys = new Set(getWrong());
    const all = [];
    CUR.forEach((it) => all.push({
      key: "c_" + it.id,
      badge: `교과 · ${it.subject}`,
      prompt: `${it.core.slice(0, 105)}${it.core.length > 105 ? "..." : ""}`,
      answer: it.title,
      pool: CUR.filter((x) => x.id !== it.id).map((x) => x.title),
      explain: it.example ? `예시: ${it.example}` : it.core,
    }));
    TERMS.forEach((t) => all.push({
      key: "t_" + t.id,
      badge: `용어 · ${t.cat}`,
      prompt: `다음 뜻에 맞는 용어는?\n\n${t.def}`,
      answer: t.term,
      pool: TERMS.filter((x) => x.id !== t.id).map((x) => x.term),
      explain: t.ex ? `예: ${t.ex}` : t.def,
    }));
    const wrongs = all.filter((x) => wrongKeys.has(x.key)).sort(() => Math.random() - 0.5).slice(0, 2);
    const rest = all.filter((x) => !wrongs.includes(x)).sort(() => Math.random() - 0.5).slice(0, 5 - wrongs.length);
    return [...wrongs, ...rest].sort(() => Math.random() - 0.5);
  }

  function makeOptions(item) {
    const picks = [...item.pool].sort(() => Math.random() - 0.5).slice(0, 3);
    return [item.answer, ...picks].sort(() => Math.random() - 0.5);
  }

  function startQuiz(mode) {
    quizItems = buildQuizPool(mode);
    qIdx = 0;
    qScore = 0;
    qPicked = null;
    qOpts = quizItems.length ? makeOptions(quizItems[0]) : [];
  }

  function render() {
    moreView.innerHTML = `
      <div class="chips" id="v4-subtabs" style="margin-top:4px;margin-bottom:14px">
        ${SUBS.map(([k, label]) => `<button class="chip ${sub === k ? "active" : ""}" data-sub="${k}" type="button">${label}</button>`).join("")}
      </div>
      <div id="v4-body"></div>
    `;
    const activeChip = moreView.querySelector(".chip.active");
    if (activeChip && activeChip.parentElement) {
      const p = activeChip.parentElement;
      p.scrollLeft = Math.max(0, activeChip.offsetLeft - p.clientWidth / 2 + activeChip.offsetWidth / 2);
    }
    moreView.querySelectorAll("[data-sub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sub = btn.dataset.sub;
        qFilter = "전체";
        searchQ = "";
        revealSet.clear();
        sessionStorage.setItem("lk_v4_sub", sub);
        if (sub === "curquiz" || sub === "daily5") startQuiz(sub);
        render();
      });
    });

    const body = moreView.querySelector("#v4-body");
    if (sub === "puzzle") renderPuzzles(body);
    else if (sub === "units") renderUnits(body);
    else if (sub === "curquiz" || sub === "daily5") renderQuiz(body);
    else if (sub === "biz") renderSimpleList(body, BZ, "bz_", "cat", (x) => x.term, (x) => x.desc, () => "", "약어·뜻 검색 (예: KPI, PER, FOMO)...");
    else if (sub === "hanja") renderHanja(body);
    else if (sub === "talk") renderSimpleList(body, TK, "tk_", "cat", (x) => x.title, (x) => `"${x.say}"`, () => "", "상황·멘트 검색 (예: 거절, 시가, 사과)...");
    else if (sub === "taste") renderSimpleList(body, TS, "ts_", "cat", (x) => x.name, (x) => x.desc, () => "", "커피·와인·파스타·향수 검색...");
    else if (sub === "travel") renderSimpleList(body, TR, "tr_", "cat", (x) => x.title, (x) => x.desc, () => "", "나라·수도·영어 표현 검색...");
    else if (sub === "timeline") renderSimpleList(body, TL, "tl_", "side", (x) => `${x.year} · ${x.event}`, (x) => x.desc, () => "", "연도·사건 검색 (예: 1987, 르네상스)...");
  }

  function renderPuzzles(body) {
    const kinds = ["전체", "암호·추리", "넌센스"];
    const doneCount = PZ.filter((p) => isDone("pz_", p.id)).length;
    const list = PZ.filter((p) => qFilter === "전체" || p.kind === qFilter);
    body.innerHTML = `
      <div class="t-progress-card">
        <div class="t-prog-top"><span>풀어본 두뇌 퀴즈 ${doneCount} / ${PZ.length}개</span><span class="section-count">탭해서 정답 보기</span></div>
        <div class="bar-track" style="margin-top:10px"><div class="bar-fill" style="width:${Math.round((doneCount / Math.max(1, PZ.length)) * 100)}%"></div></div>
      </div>
      <div class="chips" style="margin:10px 0">${kinds.map((k) => `<button class="chip ${qFilter === k ? "active" : ""}" data-k="${k}" type="button">${k}</button>`).join("")}</div>
      <div class="enc-grid">
        ${list.map((p) => {
          const open = revealSet.has(p.id);
          const done = isDone("pz_", p.id);
          return `<div class="enc-card enc-card-wrap ${done ? "is-done" : ""}" data-pz="${p.id}" role="button" tabindex="0">
            <div class="enc-top"><span class="enc-badge ${p.kind === "넌센스" ? "art" : ""}">${p.kind}</span>${done ? `<span class="enc-year" style="color:var(--ok);font-weight:700">✓ 봄</span>` : ""}</div>
            <div class="enc-name" style="margin-bottom:6px">${esc(p.q)}</div>
            <div class="enc-role" style="margin:0 0 8px">힌트: ${esc(p.hint)}</div>
            ${open
              ? `<div class="enc-core" style="color:var(--ok);font-weight:700;margin-bottom:4px">정답: ${esc(p.a)}</div><div class="enc-work">${esc(p.explain)}</div>`
              : `<div class="enc-work" style="opacity:.75">탭해서 정답 & 원리 확인하기</div>`}
          </div>`;
        }).join("")}
      </div>`;
    body.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => { qFilter = b.dataset.k; renderPuzzles(body); }));
    body.querySelectorAll("[data-pz]").forEach((el) => el.addEventListener("click", () => {
      const id = el.dataset.pz;
      if (revealSet.has(id)) revealSet.delete(id);
      else { revealSet.add(id); if (!isDone("pz_", id)) toggleDone("pz_", id); }
      renderPuzzles(body);
    }));
  }

  function renderUnits(body) {
    body.innerHTML = `
      <div class="t-progress-card" style="margin-bottom:12px">
        <div class="t-prog-top" style="margin-bottom:10px"><span>즉석 변환 · 계산기</span><span class="section-count">숫자만 입력하세요</span></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <select id="u-type" style="background:var(--fill);color:var(--text);padding:10px;border-radius:10px;font-size:14px;border:0">
            <option value="py">평 → ㎡</option>
            <option value="m2">㎡ → 평</option>
            <option value="in">인치 → cm</option>
            <option value="lb">파운드(lb) → kg</option>
            <option value="f">화씨(°F) → 섭씨(°C)</option>
            <option value="vat">공급가 → 부가세 포함</option>
            <option value="disc">정가 × 20% 할인</option>
          </select>
          <input id="u-val" type="number" step="any" placeholder="예: 84" style="background:var(--fill);color:var(--text);padding:10px;border-radius:10px;font-size:14px;border:0;width:100%">
        </div>
        <div id="u-out" style="margin-top:10px;font-size:16px;font-weight:700;color:var(--ok)">결과가 여기에 바로 표시돼요</div>
      </div>
      <div class="enc-grid">
        ${UN.map((u) => `<div class="enc-card">
          <div class="enc-top"><span class="enc-badge">${u.cat}</span></div>
          <div class="enc-name">${esc(u.label)}</div>
          <div class="enc-core">${esc(u.desc)}</div>
        </div>`).join("")}
      </div>`;
    const typeEl = body.querySelector("#u-type");
    const valEl = body.querySelector("#u-val");
    const outEl = body.querySelector("#u-out");
    const calc = () => {
      const v = parseFloat(valEl.value);
      if (isNaN(v)) { outEl.textContent = "숫자를 입력해 주세요"; return; }
      const t = typeEl.value;
      if (t === "py") outEl.textContent = `${v}평 = ${(v * 3.3058).toFixed(2)}㎡`;
      else if (t === "m2") outEl.textContent = `${v}㎡ = ${(v / 3.3058).toFixed(2)}평`;
      else if (t === "in") outEl.textContent = `${v}인치 = ${(v * 2.54).toFixed(1)}cm`;
      else if (t === "lb") outEl.textContent = `${v}lb = ${(v * 0.4536).toFixed(2)}kg`;
      else if (t === "f") outEl.textContent = `${v}°F = ${(((v - 32) * 5) / 9).toFixed(1)}°C`;
      else if (t === "vat") outEl.textContent = `합계 ${Math.round(v * 1.1).toLocaleString()}원 (부가세 ${Math.round(v * 0.1).toLocaleString()}원)`;
      else if (t === "disc") outEl.textContent = `20% 할인가 ${Math.round(v * 0.8).toLocaleString()}원 (${Math.round(v * 0.2).toLocaleString()}원 절약)`;
    };
    typeEl.addEventListener("change", calc);
    valEl.addEventListener("input", calc);
  }

  function renderQuiz(body) {
    if (!quizItems.length) startQuiz(sub);
    const wrongCount = getWrong().length;
    if (qIdx >= quizItems.length) {
      const pct = Math.round((qScore / quizItems.length) * 100);
      body.innerHTML = `
        <div class="t-progress-card" style="text-align:center;padding:28px 18px">
          <div style="font-size:32px;font-weight:800;margin-bottom:6px">${qScore} / ${quizItems.length} (${pct}%)</div>
          <div class="section-count" style="margin-bottom:16px">오답노트 누적 ${wrongCount}개 · 틀린 문제는 랜덤 5분에서 다시 나와요!</div>
          <button class="btn-primary" id="v4-retry" type="button" style="display:inline-flex;padding:12px 20px;border-radius:12px">새 문제 풀기</button>
        </div>`;
      body.querySelector("#v4-retry").addEventListener("click", () => { startQuiz(sub); renderQuiz(body); });
      return;
    }
    const it = quizItems[qIdx];
    body.innerHTML = `
      <div class="t-progress-card" style="margin-bottom:12px">
        <div class="t-prog-top"><span>${sub === "daily5" ? "오늘의 랜덤 5분" : "고교 교과과정 퀴즈"} · ${qIdx + 1} / ${quizItems.length}</span><span class="section-count">점수 ${qScore} · 오답노트 ${wrongCount}</span></div>
        <div class="bar-track" style="margin-top:10px"><div class="bar-fill" style="width:${Math.round((qIdx / quizItems.length) * 100)}%"></div></div>
      </div>
      <div class="enc-card" style="padding:18px;margin-bottom:12px">
        <div class="enc-top"><span class="enc-badge">${esc(it.badge)}</span></div>
        <div style="font-size:15px;line-height:1.6;white-space:pre-line">${esc(it.prompt)}</div>
      </div>
      <div style="display:grid;gap:8px">
        ${qOpts.map((opt) => {
          let bg = "var(--card)";
          let col = "var(--text)";
          let bdr = "var(--line)";
          if (qPicked !== null) {
            if (opt === it.answer) { bg = "var(--ok-bg)"; col = "var(--ok)"; bdr = "var(--ok)"; }
            else if (opt === qPicked) { bg = "var(--bad-bg)"; col = "var(--bad)"; bdr = "var(--bad)"; }
          }
          return `<button type="button" data-opt="${esc(opt)}" style="text-align:left;padding:14px 16px;border-radius:12px;background:${bg};color:${col};border:1px solid ${bdr};font-size:14px;font-weight:600">${esc(opt)}</button>`;
        }).join("")}
      </div>
      ${qPicked !== null ? `
        <div class="enc-card" style="margin-top:12px;padding:14px 16px">
          <div style="font-weight:700;color:${qPicked === it.answer ? "var(--ok)" : "var(--bad)"};margin-bottom:4px">${qPicked === it.answer ? "정답이에요!" : `아쉬워요 · 정답: ${esc(it.answer)}`}</div>
          <div class="enc-core">${esc(it.explain)}</div>
          <button class="btn-primary" id="v4-next" type="button" style="margin-top:12px;padding:10px 18px;border-radius:10px">${qIdx + 1 < quizItems.length ? "다음 문제 →" : "결과 보기"}</button>
        </div>` : ""}
    `;
    if (qPicked === null) {
      body.querySelectorAll("[data-opt]").forEach((btn) => btn.addEventListener("click", () => {
        qPicked = btn.dataset.opt;
        const w = getWrong();
        if (qPicked === it.answer) {
          qScore++;
          const idxW = w.indexOf(it.key);
          if (idxW >= 0) { w.splice(idxW, 1); saveWrong(w); }
        } else if (!w.includes(it.key)) {
          w.push(it.key); saveWrong(w);
        }
        renderQuiz(body);
      }));
    } else {
      body.querySelector("#v4-next").addEventListener("click", () => {
        qIdx++;
        qPicked = null;
        if (qIdx < quizItems.length) qOpts = makeOptions(quizItems[qIdx]);
        renderQuiz(body);
      });
    }
  }

  function renderHanja(body) {
    const done = HJ.filter((h) => isDone("hj_", h.id)).length;
    const q = searchQ.trim().toLowerCase();
    const list = HJ.filter((h) => !q || (h.ch + h.sound + h.meaning + h.ex).toLowerCase().includes(q));
    body.innerHTML = `
      <div class="t-progress-card">
        <div class="t-prog-top"><span>기초 한자 ${done} / ${HJ.length}자</span><span class="section-count">${list.length}자</span></div>
        <div class="bar-track" style="margin-top:10px"><div class="bar-fill" style="width:${Math.round((done / Math.max(1, HJ.length)) * 100)}%"></div></div>
      </div>
      <div class="search-wrap"><input id="v4-s" class="search-input" style="padding-left:16px" type="search" value="${esc(searchQ)}" placeholder="한자·뜻·음 검색 (예: 금, 세금, 법, 약)..."></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px">
        ${list.map((h) => {
          const d = isDone("hj_", h.id);
          return `<button class="enc-card ${d ? "is-done" : ""}" data-hj="${h.id}" type="button" style="text-align:center;padding:14px 10px">
            <div style="font-size:32px;font-weight:700;line-height:1.1;margin-bottom:6px">${h.ch}</div>
            <div style="font-size:14px;font-weight:700">${esc(h.meaning)} <span style="color:var(--quiet)">${esc(h.sound)}</span></div>
            <div class="enc-work" style="margin-top:4px">${esc(h.ex)}${d ? " · ✓" : ""}</div>
          </button>`;
        }).join("")}
      </div>`;
    const sEl = body.querySelector("#v4-s");
    sEl.addEventListener("input", () => {
      searchQ = sEl.value;
      const pos = sEl.selectionStart;
      renderHanja(body);
      const ns = body.querySelector("#v4-s");
      ns.focus(); try { ns.setSelectionRange(pos, pos); } catch {}
    });
    body.querySelectorAll("[data-hj]").forEach((b) => b.addEventListener("click", () => { toggleDone("hj_", b.dataset.hj); renderHanja(body); }));
  }

  function renderSimpleList(body, items, prefix, catKey, getTitle, getDesc, getExtra, placeholder) {
    const cats = ["전체", ...Array.from(new Set(items.map((x) => x[catKey])))];
    const done = items.filter((x) => isDone(prefix, x.id)).length;
    const q = searchQ.trim().toLowerCase();
    const list = items.filter((x) => {
      if (qFilter !== "전체" && x[catKey] !== qFilter) return false;
      if (q && !(getTitle(x) + " " + getDesc(x) + " " + x[catKey]).toLowerCase().includes(q)) return false;
      return true;
    });
    body.innerHTML = `
      <div class="t-progress-card">
        <div class="t-prog-top"><span>체크 ${done} / ${items.length}개</span><span class="section-count">${list.length}개</span></div>
        <div class="bar-track" style="margin-top:10px"><div class="bar-fill" style="width:${Math.round((done / Math.max(1, items.length)) * 100)}%"></div></div>
      </div>
      <div class="search-wrap"><input id="v4-s" class="search-input" style="padding-left:16px" type="search" value="${esc(searchQ)}" placeholder="${placeholder}"></div>
      <div class="chips" style="margin:8px 0 12px">${cats.map((c) => `<button class="chip ${qFilter === c ? "active" : ""}" data-k="${esc(c)}" type="button">${esc(c)}</button>`).join("")}</div>
      <div class="enc-grid">
        ${list.map((x) => {
          const d = isDone(prefix, x.id);
          return `<button class="enc-card ${d ? "is-done" : ""}" data-id="${x.id}" type="button">
            <div class="enc-top"><span class="enc-badge">${esc(x[catKey])}</span>${d ? `<span class="enc-year" style="color:var(--ok);font-weight:700">✓ 완료</span>` : ""}</div>
            <div class="enc-name">${esc(getTitle(x))}</div>
            <div class="enc-core">${esc(getDesc(x))}</div>
            ${getExtra(x) ? `<div class="enc-work">${esc(getExtra(x))}</div>` : ""}
          </button>`;
        }).join("")}
      </div>`;
    const sEl = body.querySelector("#v4-s");
    sEl.addEventListener("input", () => {
      searchQ = sEl.value;
      const pos = sEl.selectionStart;
      renderSimpleList(body, items, prefix, catKey, getTitle, getDesc, getExtra, placeholder);
      const ns = body.querySelector("#v4-s");
      ns.focus(); try { ns.setSelectionRange(pos, pos); } catch {}
    });
    body.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => { qFilter = b.dataset.k; renderSimpleList(body, items, prefix, catKey, getTitle, getDesc, getExtra, placeholder); }));
    body.querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", () => { toggleDone(prefix, b.dataset.id); renderSimpleList(body, items, prefix, catKey, getTitle, getDesc, getExtra, placeholder); }));
  }

  // Hook 7th tab switching cleanly alongside culture.js
  const allTabs = () => document.querySelectorAll(".mode-btn");
  const scrollMoreTabIntoView = () => {
    const activeBtn = document.querySelector('.mode-btn[data-mode="more"]');
    const strip = document.querySelector(".mode-switch");
    if (strip && activeBtn && strip.scrollWidth > strip.clientWidth) {
      const sr = strip.getBoundingClientRect();
      const ar = activeBtn.getBoundingClientRect();
      if (ar.left < sr.left || ar.right > sr.right) {
        strip.scrollLeft += ar.left + ar.width / 2 - (sr.left + sr.width / 2);
      }
    }
  };
  allTabs().forEach((btn) => {
    btn.addEventListener("click", () => {
      const m = btn.dataset.mode;
      moreView.hidden = m !== "more";
      if (m === "more") {
        ["notes-view", "cards-view", "people-view", "arts-view", "idioms-view", "curriculum-view"].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.hidden = true;
        });
        if (sub === "curquiz" || sub === "daily5") startQuiz(sub);
        render();
        scrollMoreTabIntoView();
      }
    });
  });

  if (sessionStorage.getItem("lk_mode") === "more") {
    ["notes-view", "cards-view", "people-view", "arts-view", "idioms-view", "curriculum-view"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.hidden = true;
    });
    moreView.hidden = false;
    allTabs().forEach((b) => b.classList.toggle("active", b.dataset.mode === "more"));
    if (sub === "curquiz" || sub === "daily5") startQuiz(sub);
    render();
    scrollMoreTabIntoView();
  }
})();

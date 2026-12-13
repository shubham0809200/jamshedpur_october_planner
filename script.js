// Month data lives in months/*.js. Each of those files calls addMonth(...).
// This file only renders whatever months were added.

const key = "jamshedpur-october-progress";
const viewKey = "jamshedpur-planner-view";
let state = JSON.parse(localStorage.getItem(key) || "{}");

// Progress saved before multi-month support used ids like "w1-0-0" (all October 2026).
// Prefix them with the month so they keep working.
(function migrateOldProgress() {
  let changed = false;
  for (const id of Object.keys(state)) {
    if (/^w\d+-\d+-\d+$/.test(id)) {
      state[`2026-10-${id}`] = state[id];
      delete state[id];
      changed = true;
    }
  }
  if (changed) localStorage.setItem(key, JSON.stringify(state));
})();

function esc(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[c],
  );
}
function rupees(n) {
  return `₹${n.toLocaleString("en-IN")}`;
}
function maps(q) {
  return q
    ? `<a class="map-btn" target="_blank" rel="noopener" href="${esc(q)}">Open in Maps ↗</a>`
    : "";
}

let current = JSON.parse(localStorage.getItem(viewKey) || "{}");

function saveView() {
  localStorage.setItem(viewKey, JSON.stringify(current));
}

function renderMonthPicker() {
  const ids = Object.keys(months).sort();
  const picker = document.getElementById("monthPicker");
  picker.innerHTML = ids
    .map(
      (id) =>
        `<button class="month-btn${id === current.month ? " active" : ""}" data-month="${esc(id)}">${esc(months[id].label)}</button>`,
    )
    .join("");
  picker.hidden = ids.length < 2;
  picker.querySelectorAll(".month-btn").forEach((b) =>
    b.addEventListener("click", () => selectMonth(b.dataset.month)),
  );
}

function selectMonth(id) {
  const m = months[id];
  current.month = id;
  const hasDiary = m.diary && m.diary.length;
  if (!m.weeks[current.week] && !(current.week === "diary" && hasDiary))
    current.week = Object.keys(m.weeks)[0];
  saveView();

  document.title = `${m.city} ${m.label} — Weekend Planner`;
  document.getElementById("eyebrow").textContent =
    `${m.label} • ${m.city}${m.radius ? " • " + m.radius : ""}`.toUpperCase();
  document.getElementById("headline").textContent = m.headline;
  document.getElementById("intro").textContent = m.intro;
  document.getElementById("budgetLabel").textContent = `${m.label} target`;
  document.getElementById("budgetMax").textContent = `${rupees(m.budget)} max`;
  document.getElementById("startPoint").textContent = `${m.start}, ${m.city}`;
  document.getElementById("rulesTitle").textContent = `Your ${m.label} rules`;

  document.getElementById("weekPicker").innerHTML = Object.entries(m.weeks)
    .map(
      ([wk, w]) =>
        `<button class="week-btn" data-week="${esc(wk)}">${esc(w.tab || w.title)}</button>`,
    )
    .join("") +
    (m.diary && m.diary.length
      ? `<button class="week-btn diary-btn" data-week="diary">📓 What I did</button>`
      : "");
  document
    .querySelectorAll(".week-btn")
    .forEach((b) => b.addEventListener("click", () => render(b.dataset.week)));

  renderMonthPicker();
  render(current.week);
}

// Optional 5th item of a step: { route, travel, do: [...], spend, tip }
function stepDetails(x) {
  if (!x) return "";
  let h = "";
  if (x.route) h += `<div class="detail"><b>🛣 Route</b> ${esc(x.route)}</div>`;
  if (x.travel) h += `<div class="detail"><b>🛵 Getting there</b> ${esc(x.travel)}</div>`;
  if (x.do && x.do.length)
    h += `<div class="detail"><b>📍 What to do</b><ul>${x.do.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>`;
  const chips = [];
  if (x.time) chips.push(`⏱ ${esc(x.time)}`);
  if (x.spend) chips.push(`💰 ${esc(x.spend)}`);
  if (chips.length) h += `<div class="chips">${chips.map((c) => `<span class="chip">${c}</span>`).join("")}</div>`;
  if (x.tip) h += `<div class="tip">💡 ${esc(x.tip)}</div>`;
  return h;
}
// Optional day fields: distance, carry: [...], note
function dayDetails(d) {
  let h = "";
  if (d.note) h += `<p class="action day-note">${esc(d.note)}</p>`;
  if (d.carry && d.carry.length)
    h += `<div class="carry"><b>🎒 Carry:</b> ${d.carry.map(esc).join(" • ")}</div>`;
  return h;
}

function render(week) {
  const m = months[current.month];
  current.week = week;
  saveView();
  document
    .querySelectorAll(".week-btn")
    .forEach((b) => b.classList.toggle("active", b.dataset.week === week));
  if (week === "diary") {
    updateBudget();
    return renderDiary(m);
  }
  const p = m.weeks[week];
  document.getElementById("plan").innerHTML =
    `<div class="day"><h2>${esc(p.title)}</h2><p class="day-meta">Starting point: ${esc(m.start)} • Check each step when done.</p></div>` +
    p.days
      .map(
        (d, di) =>
          `<article class="day"><div class="day-head"><div><h2>${esc(d.date)}</h2><div class="day-meta">${d.steps.length} stops${d.distance ? " • " + esc(d.distance) : ""} • no alcohol plan</div></div><div class="day-cost">${rupees(d.cost)} target</div></div>${dayDetails(d)}<div class="route">${d.steps
            .map((s, i) => {
              const id = `${m.id}-${week}-${di}-${i}`,
                checked = id in state ? !!state[id] : !!d.completed;
              return `<div class="step"><div class="dot">${i + 1}</div><div><div class="time">${esc(s[0])}</div><div class="place">${esc(s[1])}</div>${s[2] ? `<div class="action">${esc(s[2])}</div>` : ""}${(s[2] || "").toLowerCase().includes("walk") ? '<span class="walk">🚶 Walking segment</span>' : ""}${stepDetails(s[4])}<div class="buttons">${maps(s[3])}</div><div class="check"><label><input type="checkbox" data-id="${id}" ${checked ? "checked" : ""}> Done</label></div></div></div>`;
            })
            .join("")}</div></article>`,
      )
      .join("");
  document.querySelectorAll("input[data-id]").forEach((x) =>
    x.addEventListener("change", (e) => {
      state[e.target.dataset.id] = e.target.checked;
      localStorage.setItem(key, JSON.stringify(state));
      updateBudget();
    }),
  );
  updateBudget();
}

const diaryKinds = {
  outing: { icon: "🚶", label: "Went out" },
  trip: { icon: "🧳", label: "Away" },
  family: { icon: "🏠", label: "Family" },
  none: { icon: "·", label: "Stayed in" },
};

function renderDiary(m) {
  const outings = m.diary.filter((e) => e.kind === "outing").length;
  document.getElementById("plan").innerHTML =
    `<div class="day"><h2>What I actually did — ${esc(m.label)}</h2><p class="day-meta">${outings} outing${outings === 1 ? "" : "s"} • the plan is in the other tabs, this is what really happened.</p></div>` +
    m.diary
      .map((e) => {
        const k = diaryKinds[e.kind] || diaryKinds.outing;
        const stops = (e.stops || [])
          .map(
            (s, i) =>
              `<div class="step"><div class="dot">${i + 1}</div><div><div class="place">${esc(s[0])}</div>${s[1] ? `<div class="action">${esc(s[1])}</div>` : ""}<div class="buttons">${maps(s[2])}</div></div></div>`,
          )
          .join("");
        return `<article class="day diary-entry diary-${esc(e.kind || "outing")}"><div class="day-head"><div><h2>${esc(e.date)}</h2><div class="day-meta">${esc(e.title)}</div></div><div class="day-cost">${k.icon} ${k.label}</div></div>${e.note ? `<p class="action diary-note">${esc(e.note)}</p>` : ""}${stops ? `<div class="route">${stops}</div>` : ""}</article>`;
      })
      .join("");
}

function updateBudget() {
  const m = months[current.month];
  const total = Object.values(m.weeks).reduce(
    (a, w) => a + w.days.reduce((b, d) => b + d.cost, 0),
    0,
  );
  document.getElementById("spentText").textContent = `${rupees(total)} planned`;
}

// Start on the last month viewed; otherwise the current calendar month if it
// has a plan; otherwise the latest month.
function startApp() {
  const ids = Object.keys(months).sort();
  if (!ids.length) {
    document.getElementById("plan").innerHTML =
      '<div class="day"><h2>No months yet</h2><p class="day-meta">Add a file in private/months/ (copy _template.js), then run node tools/encrypt.mjs.</p></div>';
    return;
  }
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const first = months[current.month]
    ? current.month
    : months[thisMonth]
      ? thisMonth
      : ids[ids.length - 1];
  selectMonth(first);
}

// ---------------------------------------------------------------------------
// Unlock. Plans are AES-256-GCM encrypted in plans.enc.js; the key comes from
// PBKDF2-SHA256 over "password1\npassword2" (see tools/encrypt.mjs).
// After a successful unlock the derived key is kept in localStorage so normal
// reloads stay open. A hard refresh (Cmd/Ctrl+Shift+R) bypasses the service
// worker; when that happens we forget the key and lock again.
// ---------------------------------------------------------------------------
const keyStore = "planner-unlock-key";
const b64ToBytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
const bytesToB64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u)));

async function deriveKey(pw1, pw2, enc) {
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pw1.trim() + "\n" + pw2.trim()),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: b64ToBytes(enc.salt), iterations: enc.iterations, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    true,
    ["decrypt"],
  );
}

async function decryptPlans(key, enc) {
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: b64ToBytes(enc.iv) },
    key,
    b64ToBytes(enc.data),
  );
  // The decrypted text is the month files; they call addMonth(...).
  new Function(new TextDecoder().decode(plain))();
}

function openApp() {
  document.body.classList.remove("locked");
  startApp();
}

function lock() {
  localStorage.removeItem(keyStore);
  location.reload();
}

// Normal reload → page is controlled by the service worker.
// Hard refresh → browser skips the service worker, so controller is null.
function isHardRefresh() {
  return (
    "serviceWorker" in navigator &&
    location.protocol.startsWith("http") &&
    !navigator.serviceWorker.controller
  );
}

function registerWorker() {
  if ("serviceWorker" in navigator && location.protocol.startsWith("http"))
    navigator.serviceWorker.register("sw.js").catch(() => {});
}

(async function unlockOnLoad() {
  const enc = window.ENCRYPTED_PLANS;
  document.getElementById("lockBtn").addEventListener("click", lock);
  if (!enc) {
    document.getElementById("lockError").textContent = "plans.enc.js is missing. Run: node tools/encrypt.mjs";
    document.getElementById("lockError").hidden = false;
    return;
  }

  // Try the remembered key first.
  const saved = localStorage.getItem(keyStore);
  if (saved && isHardRefresh()) {
    localStorage.removeItem(keyStore);
  } else if (saved) {
    try {
      const key = await crypto.subtle.importKey("raw", b64ToBytes(saved), "AES-GCM", false, ["decrypt"]);
      await decryptPlans(key, enc);
      registerWorker();
      return openApp();
    } catch {
      localStorage.removeItem(keyStore); // plans were re-encrypted or key is stale
    }
  }

  const form = document.getElementById("lockForm");
  const err = document.getElementById("lockError");
  const btn = document.getElementById("unlockBtn");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    err.hidden = true;
    btn.disabled = true;
    btn.textContent = "Unlocking…";
    try {
      const key = await deriveKey(form.pw1.value, form.pw2.value, enc);
      await decryptPlans(key, enc);
      localStorage.setItem(keyStore, bytesToB64(await crypto.subtle.exportKey("raw", key)));
      form.reset();
      registerWorker();
      openApp();
    } catch {
      err.hidden = false;
      btn.disabled = false;
      btn.textContent = "Unlock";
    }
  });
})();

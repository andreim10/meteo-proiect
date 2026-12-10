/* Secțiunile aduse din aplicația Python: activități, asistent, buletin vocal, radar, traseu,
   aeroporturi, energie, astronomie, grădină și pescuit. Se bazează pe window.M din index.html. */
(() => {
const M = window.M, { $, J, esc, N, W, rain, snow, storm, fog, icon, geo, msg, ms, clamp, avg, mx, API } = M;
const hm = m => new Date(m * 6e4).toISOString().slice(11, 16), cap = s => s[0].toUpperCase() + s.slice(1);
const score = x => clamp(Math.round(x), 0, 10);
const p2 = (x, d) => (x > 0 ? "+" : "") + N(x, d);
const num = (id, def) => { const v = parseFloat($(id).value); return isFinite(v) ? v : def; };
let X = null, seq = 0;

/* ---------- activități ---------- */
function activities() {
  const D = M.D, c = D.current, d = D.daily, h = D.hourly, t = c.apparent_temperature, w = c.wind_speed_10m,
    prob = mx(M.nx("precipitation_probability", 6)), aqi = M.A?.current?.european_aqi || 0;
  const verdict = s => s >= 8 ? "Condiții excelente" : s >= 6 ? "Condiții bune" : s >= 4 ? "Acceptabil" : "Nefavorabil";
  const R = [["Alergat", 4, 18, 25, 1], ["Ciclism", 8, 26, 18, 1], ["Grădinărit", 10, 27, 30, 0]].map(([n, lo, hi, wm, air]) => {
    const s = score(10 - Math.max(0, lo - t) * .4 - Math.max(0, t - hi) * .5 - Math.max(0, w - wm) * .15 - prob * .08 - (air && aqi > 60 ? (aqi - 60) * .05 : 0));
    return [n, s, `${verdict(s)}: se simte ${N(t)}°, vânt ${N(w)} km/h, ploaie ${prob}%`];
  });
  const now = ms(c.time), sr = ms(d.sunrise[0]), ss = ms(d.sunset[0]), gold = (now >= sr && now <= sr + 60) || (now >= ss - 60 && now <= ss), cl = c.cloud_cover || 0;
  R.push(["Fotografie", score(6 + (gold ? 2 : 0) + (cl >= 20 && cl <= 70 ? 1 : 0) - prob * .04), `Lumină bună ${hm(sr)}–${hm(sr + 60)} și ${hm(ss - 60)}–${hm(ss)}${gold ? ", chiar acum" : ""}`]);
  const ev = h.cloud_cover.filter((v, i) => v != null && h.time[i].slice(0, 10) == c.time.slice(0, 10) && +h.time[i].slice(11, 13) >= 21), m = ev.length ? avg(ev) : cl;
  R.push(["Astronomie", score(10 - m / 10), `Nori diseară: ${N(m)}%`]);
  $("#acts").innerHTML = R.map(([n, s, x]) => `<div class="row acts2"><b>${n}</b><div class="trk"><i style="left:0;width:${s * 10}%;background:${s >= 6 ? "#7fd6a2" : s >= 4 ? "var(--sun)" : "var(--bad)"}"></i></div><span class="n">${s} din 10</span><span class="sub">${x}</span></div>`).join("");
  const n0 = ms(c.time);
  $("#rufe").innerHTML = `<h3>Când pui rufele la uscat</h3><p>${esc(laundry(idx(n0, n0 + 7 * 1440), "în următoarele 7 zile"))}</p>`;
}

/* ---------- asistent ---------- */
const ZI = ["luni", "marți", "miercuri", "joi", "vineri", "sâmbătă", "duminică"], norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const ZN = ZI.map(norm), has = (q, ...w) => w.some(x => q.includes(x)), wd = m => (new Date(m * 6e4).getUTCDay() + 6) % 7;
const idx = (a, b) => M.D.hourly.time.map((t, k) => [ms(t), k]).filter(([t]) => t >= a && t < b).map(x => x[1]);
const val = (k, i, def = 0) => M.D.hourly[k][i] ?? def;
const span = ks => { const a = ms(M.D.hourly.time[ks[0]]), b = ms(M.D.hourly.time[ks.at(-1)]) + 60; return b - a >= 1380 ? "pe tot parcursul zilei" : `între ${hm(a)} și ${hm(b)}`; };
function period(q, now) {
  const azi = Math.floor(now / 1440) * 1440; let z = azi, e = "azi", a, b;
  if (q.includes("poimaine")) { z = azi + 2880; e = "poimâine"; } else if (q.includes("maine")) { z = azi + 1440; e = "mâine"; }
  else for (let k = 0; k < 7; k++) if (new RegExp("\\b" + ZN[k] + "\\b").test(q)) { z = azi + ((k - wd(now) + 7) % 7) * 1440; e = z == azi ? "azi" : ZI[k]; break; }
  const H = x => z + x * 60;
  if (has(q, "weekend", "sfarsit de saptamana")) { a = wd(now) == 6 ? azi : azi + (5 - wd(now)) * 1440; b = wd(now) == 6 ? a + 1440 : a + 2880; e = "în weekend"; }
  else if (has(q, "saptaman", "urmatoarele zile", "zilele urmatoare", "urmatoarele 7")) { a = now; b = now + 10080; e = "în următoarele 7 zile"; }
  else if (q.includes("diseara")) { a = azi + 1080; b = azi + 1440; e = "diseară"; }
  else if (q.includes("dimineata")) { a = H(6); b = H(12); e += " dimineață"; }
  else if (has(q, "amiaza")) { a = H(12); b = H(18); e += " după-amiază"; }
  else if (q.includes("seara")) { a = H(18); b = H(24); e += " seara"; }
  else if (q.includes("noapte")) { a = H(21); b = H(24); e += " noaptea"; }
  else if (z != azi) { a = z; b = z + 1440; }
  else if (q.includes("acum")) { a = now; b = now + 180; e = "în următoarele 3 ore"; }
  else { a = now; b = azi + 1440; }
  return [Math.max(a, Math.floor(now / 60) * 60), b, e];
}
function wet(ks, e, sn) {
  const p = ks.map(k => val("precipitation_probability", k)), mm = ks.map(k => val("precipitation", k)), u = ks.filter((k, i) => sn ? snow(val("weather_code", k)) : p[i] >= 40 || mm[i] >= .2), what = sn ? "ninsoare" : "ploaie";
  return u.length ? `Da, ${e} sunt șanse de ${what}, ${u.length > 1 && u.at(-1) - u[0] == u.length - 1 ? span(u) : "începând cu ora " + M.D.hourly.time[u[0]].slice(11)} (maxim ${mx(p)}%, cam ${N(mm.reduce((x, y) => x + y, 0), 1)} mm în total).`
    : `${cap(e)} nu pare să fie ${what}${sn ? "" : ` (șanse maxime ${mx(p)}%)`}.`;
}
function laundry(ks, e) {
  const h = M.D.hourly, now = ms(M.D.current.time), day = t => { const k = Math.floor(t / 1440) - Math.floor(now / 1440); return ["azi", "mâine", "poimâine"][k] || `${ZI[wd(t)]} ${new Date(t * 6e4).getUTCDate()}.${new Date(t * 6e4).getUTCMonth() + 1}`; };
  const ok = new Set(ks.filter(k => { const o = +h.time[k].slice(11, 13); return o >= 8 && o <= 18; }));
  const sc = k => 100 - val("precipitation_probability", k) * 1.2 - Math.max(0, val("relative_humidity_2m", k, 70) - 40) * .8 + Math.min(val("wind_speed_10m", k), 15) * 1.5 + clamp(val("temperature_2m", k), 0, 25) * .5;
  const F = [...ok].filter(k => ok.has(k + 1) && ok.has(k + 2)).map(k => [avg([sc(k), sc(k + 1), sc(k + 2)]), [k, k + 1, k + 2]]).sort((a, b) => b[0] - a[0]);
  if (!F.length) return "Nu sunt destule ore de zi în intervalul ăsta. Încearcă „mâine” sau „săptămâna asta”.";
  const g = F[0][1], t = ms(h.time[g[0]]), p = mx(g.map(k => val("precipitation_probability", k))), hu = avg(g.map(k => val("relative_humidity_2m", k, 70))), w = avg(g.map(k => val("wind_speed_10m", k)));
  let r = `Cel mai bun moment ${e}: ${day(t)}, ${span(g)} (ploaie ${p}%, umiditate ${N(hu)}%, vânt ${N(w)} km/h).`;
  if (p >= 40 || hu > 85) r += " Nici atunci nu e perfect, rufele se vor usca greu.";
  const alt = F.find(f => Math.floor(ms(h.time[f[1][0]]) / 1440) != Math.floor(t / 1440));
  return alt ? r + ` Alternativ: ${day(ms(h.time[alt[1][0]]))}, ${span(alt[1])}.` : r;
}
function outside(ks, e, act) {
  const H = M.D.hourly, p = k => val("precipitation_probability", k), f = k => val("apparent_temperature", k), t = avg(ks.map(f)), g = mx(ks.map(k => val("wind_gusts_10m", k))), bad = [];
  if (mx(ks.map(p)) >= 50) bad.push("risc mare de ploaie"); if (t < -3) bad.push("e foarte frig"); if (t > 30) bad.push("e prea cald"); if (g > 45) bad.push("rafale puternice"); if ((M.A?.current?.european_aqi || 0) > 80) bad.push("aerul e poluat");
  const b = ks.reduce((x, k) => p(k) + Math.abs(f(k) - 14) < p(x) + Math.abs(f(x) - 14) ? k : x, ks[0]);
  return `${wet(ks, e)} ${bad.length ? `Pentru ${act} nu e ideal: ${bad.join(", ")}.` : `Pentru ${act} arată bine: se simte în jur de ${N(t)}°, rafale până la ${N(g)} km/h.`} Cel mai bun moment: ${H.time[b].slice(11)} (${N(f(b))}°, ploaie ${p(b)}%).`;
}
const pl = v => v < 10 ? "scăzut" : v < 50 ? "moderat" : v < 200 ? "ridicat" : "foarte ridicat";
const HELP = "Poți întreba, de exemplu:\nO să plouă diseară când ies la alergat?\nCând pun rufele la uscat săptămâna asta?\nCe temperatură e mâine dimineață?\nBate vântul în weekend?\nMerită să spăl mașina?";
function answer(text) {
  const q = norm(text).trim(), D = M.D, a = M.A?.current;
  if (has(q, "ajutor", "ce poti", "ce stii")) return HELP;
  if (/^(salut|buna|hei|hello|servus)\W*$/.test(q)) return "Salut! " + HELP;
  if (has(q, "masina", "spalatorie") && !has(q, "rufe")) return `Spălat mașina: ${M.CAR.toLowerCase()}. Șansa maximă de ploaie în 48 h este ${mx(M.nx("precipitation_probability", 48))}%.`;
  const ploua = has(q, "ploua", "ploaie");
  if (has(q, "imbrac", "jacheta", "ce port", "umbrela", "pulover", "outfit") && !ploua) return M.OUT;
  if (has(q, "polen", "alergi")) { const v = a ? [["mesteacăn", a.birch_pollen], ["arin", a.alder_pollen], ["iarbă", a.grass_pollen], ["ambrozie", a.ragweed_pollen]].filter(x => x[1] != null) : []; return v.length ? "Polen acum: " + v.map(([n, x]) => n + " " + pl(x)).join(", ") + "." : "Nu am date despre polen aici, se măsoară doar în Europa."; }
  if (has(q, "poluare", "calitatea aerului", "aqi", "praf")) return a?.european_aqi == null ? "Nu am date despre aer aici." : `Indicele de calitate a aerului este ${N(a.european_aqi)}. ${a.european_aqi > 60 ? "E poluat, evită efortul afară." : "Poți ieși fără probleme."}`;
  const now = ms(D.current.time); let [s, f, e] = period(q, now), ks = idx(s, f);
  if (has(q, "rufe", "uscat", "intins")) { if (e == "azi" && !q.includes("azi")) { ks = idx(now, now + 10080); e = "în următoarele 7 zile"; } return ks.length ? laundry(ks, e) : "Nu am date pentru intervalul ăsta."; }
  if (!ks.length) return "Nu am date pentru intervalul ăsta. Încearcă „azi”, „mâine” sau „săptămâna asta”.";
  if (has(q, "alerg", "jogging", "bicicl", "plimb", "sport", "antrenament", "ies afara", "ies la")) return outside(ks, e, has(q, "alerg", "jogging") ? "alergat" : q.includes("bicicl") ? "bicicletă" : "ieșit afară");
  if (has(q, "ninge", "ninsoare", "zapada", "lapovita")) return wet(ks, e, true);
  if (ploua || has(q, "ploi", "precipit", "umbrela", "burnita", "averse", "furtuna")) return wet(ks, e);
  if (has(q, "vant", "rafale", "bate")) { const g = mx(ks.map(k => val("wind_gusts_10m", k))); return `${cap(e)}: vânt ${g >= 60 ? "puternic" : g >= 35 ? "moderat" : "slab"}, în medie ${N(avg(ks.map(k => val("wind_speed_10m", k))))} km/h, rafale până la ${N(g)} km/h.`; }
  if (/\buv\b/.test(q) || has(q, "bronz", "crema solara", "arsuri")) { const m = mx(ks.map(k => val("uv_index", k))); return `UV maxim ${e}: ${N(m, 1)}. ${m < 3 ? "Fără probleme." : m < 6 ? "Folosește SPF 30." : m < 8 ? "SPF 30–50, pălărie și ochelari." : "Evită soarele la prânz, SPF 50+."}`; }
  if (has(q, "temperatur", "grade", "cald", "frig", "racoare", "canicula") || /\bger\b/.test(q)) { const t = ks.map(k => val("temperature_2m", k)), r = ks.map(k => val("apparent_temperature", k)); return `${cap(e)}: între ${N(Math.min(...t))}° și ${N(Math.max(...t))}°. Se simte între ${N(Math.min(...r))}° și ${N(Math.max(...r))}°.`; }
  if (has(q, "nori", "stele", "soare", "senin")) return `${cap(e)}: nori în medie ${N(avg(ks.map(k => val("cloud_cover", k))))}%.`;
  return `Acum: ${(W[D.current.weather_code] || "").toLowerCase()}, ${N(D.current.temperature_2m)}°.\n\nNu am înțeles exact întrebarea. ${HELP}`;
}
const say = (t, me) => { const p = document.createElement("p"); p.textContent = t; if (me) p.className = "q"; $("#chat").append(p); $("#chat").scrollTop = 1e6; };
const ask = t => { if (!t.trim()) return; say(t, 1); say(M.D ? answer(t) : "Încă încarc datele."); };
$("#chf").onsubmit = e => { e.preventDefault(); ask($("#chq").value); $("#chq").value = ""; };
$("#chips").innerHTML = ["O să plouă diseară?", "Când pun rufele la uscat?", "Ce temperatură e mâine dimineață?", "Ce să îmbrac?"].map(x => `<button type="button" class="ghost">${x}</button>`).join("");
$("#chips").onclick = e => { const b = e.target.closest("button"); if (b) ask(b.textContent); };

/* ---------- buletin ---------- */
function briefing() {
  const D = M.D, c = D.current, d = D.daily, o = +c.time.slice(11, 13), i = M.hi(),
    r = D.hourly.time.slice(i, i + 24).find((t, k) => t.slice(0, 10) == c.time.slice(0, 10) && val("precipitation_probability", i + k) >= 50), av = M.warns().filter(w => w[0]).map(w => w[1]);
  $("#brief").textContent = `${o < 11 ? "Bună dimineața" : o < 18 ? "Bună ziua" : "Bună seara"}! În ${M.P.gps ? "locația ta" : M.P.name} acum: ${N(c.temperature_2m)}°, ${(W[c.weather_code] || "").toLowerCase()}. Maxima de azi este ${N(d.temperature_2m_max[0])}°, iar minima ${N(d.temperature_2m_min[0])}°. ${r ? `Atenție, la ora ${+r.slice(11, 13)} sunt șanse mari de precipitații.` : "Nu mai sunt șanse mari de precipitații azi."} Îți recomand: ${M.OUT.toLowerCase()}${av.length ? " Avertizări: " + av.join(". ") + "." : ""}`;
}
const tts = window.speechSynthesis;
if (!tts) $("#say").hidden = true;
else $("#say").onclick = () => {
  if (tts.speaking) { tts.cancel(); return; }
  const u = new SpeechSynthesisUtterance($("#brief").textContent.replace(/−/g, "minus ").replace(/°/g, " grade")); u.lang = "ro-RO";
  const v = tts.getVoices().find(x => /^ro/i.test(x.lang)); if (v) u.voice = v; else if (tts.getVoices().length) msg("Nu ai o voce românească instalată, o să sune ciudat.");
  u.onstart = () => $("#say").textContent = "Oprește"; u.onend = u.onerror = () => $("#say").textContent = "Ascultă"; tts.speak(u);
};

/* ---------- încărcare doar când secțiunea ajunge pe ecran ---------- */
const lazy = (id, f) => { const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); f(); } }, { rootMargin: "300px" }); o.observe($(id)); };

/* ---------- radar ---------- */
let map, pin, frames = [], rv, layers = {}, fi = 0, timer, satL;
const add = (t, o) => new Promise((ok, no) => { const e = Object.assign(document.createElement(t), o); e.onload = ok; e.onerror = no; document.head.append(e); });
async function radar() {
  try {
    const base = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.";
    await Promise.all([add("link", { rel: "stylesheet", href: base + "css" }), add("script", { src: base + "js" })]);
    map = L.map("map", { scrollWheelZoom: false, minZoom: 3, maxZoom: 10 });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, radar <a href="https://www.rainviewer.com">RainViewer</a>' }).addTo(map);
    center();
    rv = await J("https://api.rainviewer.com/public/weather-maps.json"); frames = rv.radar.past.slice(-8); fi = frames.length - 1; show();
    if (rv.satellite?.infrared?.length) $("#sat").hidden = false;
  } catch (e) { $("#rt").textContent = "Radarul nu răspunde acum."; $("#play").disabled = true; }
}
function center() { if (!map || !M.P) return; const p = [M.P.latitude, M.P.longitude]; map.setView(p, 7); if (pin) pin.setLatLng(p); else pin = L.circleMarker(p, { radius: 7, color: "#0e2c2f", weight: 3, fillColor: "#ffd24a", fillOpacity: 1 }).addTo(map); }
function show() {
  if (!frames.length) return; const f = frames[fi];
  layers[f.path] ||= L.tileLayer(`${rv.host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`, { opacity: 0, maxNativeZoom: 7 }).addTo(map);
  for (const k in layers) layers[k].setOpacity(k == f.path ? .75 : 0);
  $("#rt").textContent = "Radar la ora " + new Date(f.time * 1e3).toLocaleTimeString("ro", { hour: "2-digit", minute: "2-digit" });
}
$("#play").onclick = () => { if (timer) { clearInterval(timer); timer = 0; fi = frames.length - 1; show(); } else if (frames.length) timer = setInterval(() => { fi = (fi + 1) % frames.length; show(); }, 900); $("#play").textContent = timer ? "Oprește" : "Pornește"; };
$("#sat").onclick = e => { if (satL) { satL.remove(); satL = null; } else satL = L.tileLayer(`${rv.host}${rv.satellite.infrared.at(-1).path}/256/{z}/{x}/{y}/0/0_0.png`, { opacity: .6, maxNativeZoom: 7 }).addTo(map); e.target.setAttribute("aria-pressed", !!satL); };
lazy("#radar", radar);

/* ---------- traseu ---------- */
let trn = 0;
$("#trf").onsubmit = async e => {
  e.preventDefault(); const A = $("#ta").value.trim(), B = $("#tb").value.trim(), el = $("#tr"), k = ++trn; if (!A || !B) return;
  el.className = "mut"; el.textContent = "Se calculează drumul…";
  try {
    const [[a], [b]] = await Promise.all([geo(A, 1), geo(B, 1)]);
    if (k != trn) return;
    if (!a || !b) { el.textContent = `Nu am găsit „${a ? B : A}”.`; return; }
    const j = await J(`https://router.project-osrm.org/route/v1/driving/${a.longitude},${a.latitude};${b.longitude},${b.latitude}?overview=full&geometries=geojson`), r = j.routes[0], C = r.geometry.coordinates, cum = [0];
    for (let i = 1; i < C.length; i++) cum.push(cum[i - 1] + M.km(C[i - 1][1], C[i - 1][0], C[i][1], C[i][0]));
    const tot = cum.at(-1) || 1, pts = [0, 1, 2, 3, 4, 5].map(q => { const want = tot * q / 5; let i = cum.findIndex(x => x >= want - 1e-6); if (i < 0) i = C.length - 1; return { la: C[i][1], lo: C[i][0], f: cum[i] / tot }; });
    const F = await J(`${API}?latitude=${pts.map(p => p.la.toFixed(3))}&longitude=${pts.map(p => p.lo.toFixed(3))}&hourly=temperature_2m,weather_code,wind_gusts_10m,precipitation_probability,is_day&forecast_days=3&timezone=auto`);
    if (k != trn) return;
    const rows = pts.map((p, n) => {
      const h = F[n].hourly, at = Date.now() / 6e4 + r.duration / 60 * p.f + F[n].utc_offset_seconds / 60, i = clamp(Math.round((at - ms(h.time[0])) / 60), 0, h.time.length - 1);
      const c = h.weather_code[i], g = h.wind_gusts_10m[i] || 0, pr = h.precipitation_probability[i] || 0, t = h.temperature_2m[i], av = [];
      if (storm(c)) av.push("furtună"); if (snow(c)) av.push("ninsoare"); if (fog(c)) av.push("ceață"); if (rain(c) && pr >= 60) av.push("carosabil ud"); if (g >= 60) av.push("vânt puternic"); if (t <= 1 && pr >= 30) av.push("risc de polei");
      return `<div class="row rt"><div><b class="n">${hm(at)}</b><div class="sub">${N(p.f * r.distance / 1e3)} km</div></div>${icon(c, h.is_day[i])}<div>${n == 0 ? `<b>${esc(a.name)}</b>, ` : n == 5 ? `<b>${esc(b.name)}</b>, ` : ""}${esc(W[c])}<div class="sub">ploaie ${pr}%, rafale ${N(g)} km/h${av.length ? `, <span class="wet">${av.join(", ")}</span>` : ""}</div></div><b class="n">${N(t)}°</b></div>`;
    });
    el.className = ""; el.innerHTML = `<p class="big">${esc(a.name)} – ${esc(b.name)}: ${N(r.distance / 1e3)} km, ${Math.floor(r.duration / 3600)} h ${Math.floor(r.duration % 3600 / 60)} min</p>` + rows.join("");
  } catch (x) { if (k == trn) el.textContent = "Nu am putut calcula un drum cu mașina între cele două locuri."; }
};

/* ---------- aeroporturi ---------- */
const AP = [["OTP", "București, Henri Coandă", 44.5711, 26.085], ["CLJ", "Cluj-Napoca", 46.7852, 23.6862], ["TSR", "Timișoara", 45.8099, 21.3379], ["IAS", "Iași", 47.1785, 27.6206], ["SBZ", "Sibiu", 45.7856, 24.0913], ["SUJ", "Satu Mare", 47.7033, 22.8857], ["LHR", "Londra, Heathrow", 51.47, -.4543], ["CDG", "Paris, Charles de Gaulle", 49.0097, 2.5479], ["FRA", "Frankfurt", 50.0379, 8.5622], ["VIE", "Viena", 48.1103, 16.5697], ["BUD", "Budapesta", 47.4369, 19.2556]];
lazy("#zboruri", async () => {
  try {
    const R = await J(`${API}?latitude=${AP.map(a => a[2])}&longitude=${AP.map(a => a[3])}&current=weather_code,is_day&hourly=visibility,wind_gusts_10m,weather_code&forecast_hours=3&timezone=auto`);
    $("#aero").className = "";
    $("#aero").innerHTML = AP.map((a, i) => {
      const h = R[i].hourly, ok = k => h[k].filter(v => v != null), vis = Math.min(...ok("visibility"), 1e5), known = ok("visibility").length, g = mx(ok("wind_gusts_10m")), cs = ok("weather_code"), why = []; let p = 0;
      if (vis < 1000) { p += 3; why.push(`vizibilitate ${N(vis)} m`); } else if (vis < 5000) { p++; why.push(`vizibilitate ${N(vis / 1e3, 1)} km`); }
      if (g >= 60) p += 3; else if (g >= 45) p += 2; else if (g >= 35) p++; if (g >= 35) why.push(`rafale ${N(g)} km/h`);
      if (cs.some(storm)) { p += 3; why.push("furtună"); } if (cs.some(c => [56, 57, 66, 67].includes(c))) { p += 3; why.push("precipitații înghețate"); } if (cs.some(snow)) { p += 2; why.push("ninsoare"); } if (cs.some(fog)) { p += 2; why.push("ceață"); } if (cs.some(c => c == 65 || c == 82)) { p++; why.push("ploaie puternică"); }
      const lv = p <= 1 ? ["risc scăzut", "#7fd6a2"] : p <= 3 ? ["risc moderat", "#ffd24a"] : ["risc ridicat", "#ff7a66"];
      return `<div class="row ap">${icon(R[i].current.weather_code, R[i].current.is_day)}<div><b>${a[0]}</b> ${a[1]}<div class="sub">${why.join(", ") || "condiții normale de zbor"}</div></div><span class="sub hideS">rafale ${N(g)} km/h${known ? `, vizibilitate ${vis >= 1e4 ? "peste 10" : N(vis / 1e3, 1)} km` : ""}</span><span class="lv" style="--c:${lv[1]}">${lv[0]}</span></div>`;
    }).join("");
  } catch (e) { $("#aero").textContent = "Nu am putut verifica aeroporturile."; }
});

/* ---------- energie ---------- */
const NA = '<p class="mut">Nu am putut lua datele pentru locul ăsta.</p>';
function solar() {
  if (!X) { $("#solar").innerHTML = NA; return; }
  const kw = num("#kwp", 5) * .75, h = X.hourly, days = {}; h.time.forEach((t, i) => (days[t.slice(0, 10)] ||= []).push(h.shortwave_radiation[i] || 0));
  const K = Object.keys(days), sum = K.map(k => days[k].reduce((a, b) => a + b, 0) / 1e3 * kw), td = days[K[0]], top = Math.max(...td, 1), H = Math.max(...sum, .1), best = td.indexOf(Math.max(...td));
  $("#solar").innerHTML = `<p class="big">Azi: ${N(sum[0], 1)} kWh, adică ${N(sum[0] * num("#lei", 1.3), 1)} lei</p><p class="mut">${sum[0] > .1 ? `Vârful zilei este în jurul orei ${best}:00, bun pentru mașina de spălat sau boiler.` : "Azi panourile nu produc aproape nimic."} Presupune un randament de 75%.</p><div class="bars" role="img" aria-label="Producție pe ore azi">${td.slice(4, 22).map((v, i) => `<i title="${i + 4}:00, ${N(v / 1e3 * kw, 2)} kWh" style="height:${v / top * 100}%"></i>`).join("")}</div><div class="ax sm mut"><span>04</span><span>13</span><span>21</span></div><div style="margin-top:14px">${K.map((k, i) => `<div class="m"><span>${i ? new Date(k + "T12:00").toLocaleDateString("ro", { weekday: "short", day: "numeric" }) : "Azi"}</span><div class="trk"><i style="left:0;width:${sum[i] / H * 100}%;background:var(--sun)"></i></div><span class="n">${N(sum[i], 1)} kWh</span></div>`).join("")}</div>`;
}
const absH = (t, r) => 6.112 * Math.exp(17.67 * t / (t + 243.5)) * r * 2.1674 / (273.15 + t);
function smart() {
  const c = M.D.current, h = M.D.hourly, ti = num("#tin", 22), hi = num("#hin", 50), to = c.temperature_2m, ai = absH(ti, hi), T = [];
  if (ti >= 24) T.push(to <= ti - 2 ? `Afară sunt ${N(to)}°: deschide geamurile în loc de aer condiționat.` : `Afară sunt ${N(to)}°: ține geamurile și jaluzelele închise. Dacă pornești AC-ul, pune 25–26°.`);
  else if (ti < 19) { T.push("E răcoare în casă: aerisește scurt, 5–10 minute cu geamul larg deschis, apoi închide."); if (c.is_day && c.cloud_cover < 40) T.push("E senin: deschide perdelele, soarele încălzește gratis."); }
  else T.push(`${N(ti)}° în casă e confortabil, nu ai nevoie de încălzire sau AC.`);
  if (hi > 60) T.push(absH(to, c.relative_humidity_2m) < ai - 1.5 ? "E umed în casă, iar afară e mai uscat: aerisește 10 minute." : "E umed și în casă, și afară: folosește un dezumidificator sau hota."); else if (hi < 30) T.push("Aerul din casă e prea uscat: folosește un umidificator.");
  if (M.D.daily.temperature_2m_max[1] >= 30) T.push(`Mâine vin ${N(M.D.daily.temperature_2m_max[1])}°: aerisește devreme și închide jaluzelele.`);
  const i0 = M.hi(), G = [];
  for (let k = i0; k < Math.min(i0 + 24, h.time.length); k++) {
    const t = h.temperature_2m[k], r = h.relative_humidity_2m[k], o = +h.time[k].slice(11, 13); if (t == null || r == null) continue;
    if ((ti >= 24 && t >= ti - 8 && t <= ti - 2) || (hi > 60 && t >= 5 && absH(t, r) < ai - 1.5) || (ti < 24 && t >= 15 && t <= 24 && hi <= 60 && o >= 8 && o <= 20)) { const l = G.at(-1); if (l && l[1] == k) l[1] = k + 1; else G.push([k, k + 1]); }
  }
  $("#smart").innerHTML = `<ul class="tips">${T.map(x => `<li>${x}</li>`).join("")}</ul><p style="margin-top:12px"><b>Bun de aerisit în 24 h:</b> ${G.length ? G.map(([a, b]) => h.time[a].slice(11) + "–" + hm(ms(h.time[b - 1]) + 60)).join(", ") : "niciun interval lung, aerisește doar scurt"}</p>`;
}
$("#kwp").oninput = $("#lei").oninput = () => M.D && solar();
$("#tin").oninput = $("#hin").oninput = () => M.D && smart();

/* ---------- cerul nopții ---------- */
const SYN = 29.530588853, age = () => ((Date.now() - 947182440000) / 864e5) % SYN;
const METEORS = [["Quadrantidele", 1, 3, 80], ["Lyridele", 4, 22, 18], ["Eta Aquaridele", 5, 6, 50], ["Perseidele", 8, 12, 100], ["Orionidele", 10, 21, 20], ["Leonidele", 11, 17, 15], ["Geminidele", 12, 14, 150], ["Ursidele", 12, 22, 10]];
let bortKey = "";
function astro() {
  const D = M.D, P = M.P, c = D.current, key = P.latitude + "," + P.longitude;
  if (key != bortKey) { bortKey = key; const n = P.population; $("#bort").value = !n ? 4 : n >= 1e6 ? 8 : n >= 3e5 ? 7 : n >= 1e5 ? 6 : n >= 3e4 ? 5 : n >= 5e3 ? 4 : 3; }
  const b = +$("#bort").value, v = age(), il = (1 - Math.cos(2 * Math.PI * v / SYN)) / 2, azi = Math.floor(ms(c.time) / 1440) * 1440, cl = avg(idx(azi + 1260, azi + 1680).map(k => val("cloud_cover", k)));
  const name = [[1.85, "Lună nouă"], [5.54, "Semilună în creștere"], [9.22, "Primul pătrar"], [12.91, "Lună aproape plină, în creștere"], [16.61, "Lună plină"], [20.3, "Lună în descreștere"], [23.99, "Ultimul pătrar"], [27.68, "Semilună în descreștere"], [99, "Lună nouă"]].find(x => v < x[0])[1];
  const deep = score(10 - cl * .08 - il * 3 - (b - 1) * .6), pla = score(10 - cl * .09 - (b - 1) * .15), mo = +c.time.slice(5, 7), y = +c.time.slice(0, 4);
  const me = METEORS.flatMap(x => [0, 1].map(k => [...x, Math.round(Date.UTC(y + k, x[1] - 1, x[2]) / 864e5 - azi / 1440)])).filter(x => x[4] >= -3).sort((a, b2) => a[4] - b2[4])[0];
  const season = [11, 12, 1, 2].includes(mo) ? null : [3, 10].includes(mo) ? "nucleul apare doar spre dimineață" : [6, 7, 8].includes(mo) ? "sezon excelent" : "se vede seara, spre sud";
  const milky = !season ? "Calea Lactee: nucleul nu se vede iarna." : `Calea Lactee: ${season}${b > 4 ? ", dar luminile orașului o ascund." : il > .4 || cl > 30 ? ", dar Luna sau norii o acoperă azi." : ". Condiții bune la noapte."}`;
  const row = (n, s) => `<div class="m" style="grid-template-columns:150px minmax(0,1fr) 72px"><span>${n}</span><div class="trk"><i style="left:0;width:${s * 10}%;background:#c9d6ff"></i></div><span>${s} din 10</span></div>`;
  $("#astro").innerHTML = `<p class="big">${name}, luminată ${N(il * 100)}%</p><p class="mut" style="margin-bottom:10px">Nori la noapte, între 21 și 03: ${N(cl)}%</p>${row("Galaxii și stele", deep)}${row("Planete și Lună", pla)}<ul class="tips"><li>${milky}</li><li>${Math.abs(me[4]) <= 3 ? `${me[0]} sunt active acum: maxim pe ${me[2]}.${me[1]}, până la ${me[3]} meteori pe oră.` : `Următoarea ploaie de meteori: ${me[0]}, pe ${me[2]}.${me[1]} (peste ${me[4]} zile, până la ${me[3]} pe oră).`}</li></ul>`;
}
$("#bort").onchange = () => M.D && astro();

/* ---------- grădină, pescuit, migrene ---------- */
function nature() {
  if (!X) { $("#agri").innerHTML = $("#fish").innerHTML = NA; $("#migr").textContent = ""; return; }
  const D = M.D, c = D.current, d = D.daily, h = X.hourly, i = Math.max(0, h.time.indexOf(c.time.slice(0, 13) + ":00"));
  /* sol */
  const um = h.soil_moisture_3_to_9cm[i], ts = h.soil_temperature_6cm[i], et = X.daily.et0_fao_evapotranspiration[0], pl48 = M.nx("precipitation", 48).reduce((a, b) => a + b, 0), lv = um == null ? "fără date" : um < .12 ? "foarte uscat" : um < .2 ? "uscat" : um <= .35 ? "bun" : "foarte umed", T = [];
  if (um != null) T.push(um < .2 ? (pl48 < 3 ? "Udă plantele, dimineața devreme sau seara: nu vine ploaie." : `Vin ${N(pl48, 1)} mm de ploaie în 48 h, poți amâna udatul.`) : um > .35 ? "Nu uda și evită lucrările pe teren." : "Nu e nevoie de udat acum.");
  if (ts != null) T.push(`Sol la ${N(ts)}°: ` + (ts < 5 ? "prea rece pentru semănat." : ts < 10 ? "doar mazăre, spanac, salată." : ts < 16 ? "bun pentru cartofi, morcovi, ceapă." : "bun pentru porumb, fasole, roșii, castraveți."));
  if (Math.min(...d.temperature_2m_min.slice(0, 3)) <= 0) T.push("Risc de îngheț în 3 zile: protejează plantele sensibile.");
  $("#agri").innerHTML = `<p class="big">Sol ${lv}${um == null ? "" : `, umiditate ${N(um * 100)}%`}</p><p class="mut">Ploaie în 48 h: ${N(pl48, 1)} mm. Apă evaporată azi: ${N(et, 1)} mm.</p><ul class="tips">${T.map(x => `<li>${x}</li>`).join("")}</ul>`;
  /* presiune */
  const p = k => h.pressure_msl[Math.min(i + k, h.pressure_msl.length - 1)] ?? h.pressure_msl[i], d3 = p(3) - p(0), d24 = p(24) - p(0);
  const tip = d3 <= -3 ? "scade rapid, vine vreme rea" : d24 <= -2 ? "scade lent" : d3 >= 3 ? "crește rapid" : d24 >= 2 ? "crește lent" : "e stabilă";
  $("#migr").innerHTML = `<b>Risc de migrenă:</b> ${Math.abs(d24) >= 6 || Math.abs(d3) >= 3 ? "ridicat" : Math.abs(d24) >= 3 ? "moderat" : "scăzut"} <span class="mut">(presiunea se schimbă cu ${p2(d24, 1)} hPa în 24 h)</span>`;
  /* ore solunare, aproximative */
  const z = Math.floor(ms(c.time) / 1440) * 1440, LD = 24.84 * 60; let tr = (ms(d.sunrise[0]) + ms(d.sunset[0])) / 2 + age() / SYN * LD; while (tr < z) tr += LD; while (tr >= z + 1440) tr -= LD;
  const per = [[tr, 1, 60], [tr - LD / 2, 1, 60], [tr + LD / 2, 1, 60], [tr - LD / 4, 0, 30], [tr + LD / 4, 0, 30]].map(([m, big, w]) => [m - w, m + w, big]).filter(x => x[1] > z && x[0] < z + 1440).sort((a, b) => a[0] - b[0]);
  let s = 5 + (tip == "e stabilă" ? 2 : tip == "scade lent" ? 3 : tip.startsWith("scade") || tip == "crește lent" ? 1 : -2); const w = c.wind_speed_10m, now = ms(c.time), t = c.temperature_2m;
  if (w > 25) s -= 2; else if (w >= 5 && w <= 15) s++;
  if (c.cloud_cover >= 40 && c.cloud_cover <= 80) s++;
  for (const [a, b, big] of per) if (now >= a && now <= b) s += big ? 2 : 1;
  if (t < 0 || t > 32) s--;
  $("#fish").innerHTML = `<p class="big">${score(s)} din 10</p><p class="mut">Presiunea ${tip}, acum ${N(p(0))} hPa.</p><h3 style="margin:16px 0 4px">Ore bune azi, aproximativ</h3>${per.map(([a, b, big]) => `<div class="row" style="grid-template-columns:1fr auto"><span>${big ? "Perioadă majoră" : "Perioadă minoră"}</span><b class="n">${hm(a)}–${hm(b)}</b></div>`).join("")}`;
}

/* ---------- la fiecare oraș nou ---------- */
async function update() {
  const k = ++seq; tts?.cancel();
  for (const f of [activities, briefing, smart, astro, center]) try { f(); } catch (e) { console.error(e); }
  let r = null;
  try { r = await J(`${API}?latitude=${M.P.latitude}&longitude=${M.P.longitude}&timezone=auto&forecast_days=7&hourly=pressure_msl,shortwave_radiation,soil_moisture_3_to_9cm,soil_temperature_6cm&daily=et0_fao_evapotranspiration`); } catch (e) { /* secțiunile arată că lipsesc datele */ }
  if (k != seq) return; X = r; for (const f of [solar, nature]) try { f(); } catch (e) { console.error(e); }
}
addEventListener("meteo", update); if (M.D) update();
})();

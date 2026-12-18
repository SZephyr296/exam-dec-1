const $ = (id) => document.getElementById(id);

const revenueInput = $("revenue");
const orderValueInput = $("orderValue");
const leadRateInput = $("leadRate");
const prospectRateInput = $("prospectRate");
const startInput = $("campaignStart");
const endInput = $("campaignEnd");
const languageSelect = $("language");
const currencySelect = $("currency");

const chartBars = $("chartBars");
const chartGrid = $("chartGrid");
const xAxis = $("xAxis");
const tooltip = $("tooltip");
const chartFrame = $("chartFrame");

const MAX_MONTHS = 24;
const TICKS = 6;

const I18N = {
  en: {
    language: "Language", currency: "Currency", start: "Campaign Start", end: "Campaign End",
    revenue: "Total Revenue", aov: "Avg. Order Value", months: "Months",
    prospects: "Prospects", leads: "Leads", customers: "Customers",
    leadRate: "Lead Response Rate", prospectRate: "Prospect Response Rate",
    people: "people", month: "Month",
    usd: "$ US Dollar", eur: "€ Euro", bgn: "лв Bulgarian Lev",
    f1Title: "Formula 01", f1: "Customers = Revenue / Avg. order value",
    f2Title: "Formula 02", f2: "Customers * 100 / Lead response rate = Leads",
    f3Title: "Formula 03", f3: "Leads * 100 / Prospect response rate = Prospects",
  },
  fr: {
    language: "Langue", currency: "Devise", start: "Début de la campagne", end: "Fin de la campagne",
    revenue: "Chiffre d’affaires total", aov: "Valeur moyenne des commandes", months: "Mois",
    prospects: "Clients potentiels", leads: "Prospects qualifiés", customers: "Clients",
    leadRate: "Taux de réponse des prospects qualifiés",
    prospectRate: "Taux de réponse des clients potentiels",
    people: "personnes", month: "Mois",
    usd: "$ Dollar américain", eur: "€ Euro", bgn: "лв Lev bulgare",
    f1Title: "Formule 01", f1: "Clients = Chiffre d’affaires / Valeur moyenne des commandes",
    f2Title: "Formule 02",
    f2: "Clients × 100 / Taux de réponse des prospects qualifiés = Prospects qualifiés",
    f3Title: "Formule 03",
    f3: "Prospects qualifiés × 100 / Taux de réponse des clients potentiels = Clients potentiels",
  },
  bg: {
    language: "Език", currency: "Валута",
    start: "Начало на кампанията", end: "Край на кампанията",
    revenue: "Общи приходи", aov: "Средна стойност на поръчката", months: "Месеци",
    prospects: "Контакти",
    leads: "Потенциални клиенти",
    customers: "Клиенти",
    leadRate: "Процент на отговор на потенциалните клиенти",
    prospectRate: "Процент на отговор на контактите",
    people: "души", month: "Месец",
    usd: "$ Щатски долар", eur: "€ Евро", bgn: "лв. Български лев",
    f1Title: "Формула 01",
    f1: "Клиенти = Общи приходи / Средна стойност на поръчката",
    f2Title: "Формула 02",
    f2: "Клиенти × 100 / Процент на отговор на потенциалните клиенти = Потенциални клиенти",
    f3Title: "Формула 03",
    f3: "Потенциални клиенти × 100 / Процент на отговор на контактите = Контакти",
  },
};
const CURRENCY_SYMBOL = { USD: "$", EUR: "€", BGN: "лв" };

let lang = languageSelect.value;
let lastModel = null;

const t = (key) => I18N[lang][key];
const numberLocale = () => (lang === "bg" ? "bg-BG" : lang === "fr" ? "fr-FR" : "en-US");
const formatNumber = (v) => Math.round(v).toLocaleString(numberLocale());
const formatPercent = (v, digits = 0) =>
  new Intl.NumberFormat(numberLocale(), {
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(v / 100);

/* Whole months between the two dates (at least 1, at most MAX_MONTHS). */
function campaignMonths() {
  const s = new Date(startInput.value);
  const e = new Date(endInput.value);
  if (isNaN(s) || isNaN(e)) return 1;
  const days = (e - s) / 86400000;
  return Math.min(MAX_MONTHS, Math.max(1, Math.round(days / 30.44)));
}

/* Smallest "nice" step (1, 2, 2.5, 5 x 10^k) that is >= raw. */
function niceStep(raw) {
  if (raw <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  for (const m of [1, 2, 2.5, 5, 10]) {
    if (m * pow >= raw) return m * pow;
  }
  return 10 * pow;
}

function calculate() {
  const revenue = Math.max(0, Number(revenueInput.value) || 0);
  const orderValue = Math.max(1, Number(orderValueInput.value) || 1);
  const leadRate = Math.max(1, Number(leadRateInput.value) || 1);
  const prospectRate = Math.max(1, Number(prospectRateInput.value) || 1);

  const customers = revenue / orderValue;            // Formula 01
  const leads = customers * 100 / leadRate;          // Formula 02
  const prospects = leads * 100 / prospectRate;      // Formula 03

  return { customers, leads, prospects, leadRate, prospectRate, months: campaignMonths() };
}

function pct(part, whole) {
  return whole > 0 ? part / whole * 100 : 0;
}

function update() {
  const m = calculate();
  lastModel = m;

  $("customersValue").textContent = formatNumber(m.customers);
  $("leadsValue").textContent = formatNumber(m.leads);
  $("prospectsValue").textContent = formatNumber(m.prospects);

  const leadPct = pct(m.leads, m.prospects);
  const customerPct = pct(m.customers, m.prospects);
  $("prospectPercent").textContent = formatPercent(m.prospects > 0 ? 100 : 0);
  $("leadPercent").textContent = formatPercent(leadPct);
  $("customerPercent").textContent = formatPercent(customerPct);

  $("leadRateOutput").textContent = formatPercent(m.leadRate, 2);
  $("prospectRateOutput").textContent = formatPercent(m.prospectRate, 2);

  $("prospectProgress").style.width = m.prospects > 0 ? "100%" : "2%";
  $("leadProgress").style.width = `${Math.max(2, leadPct)}%`;
  $("customerProgress").style.width = `${Math.max(2, customerPct)}%`;

  renderChart(m);
}

/* Month i of n shows the cumulative share i/n of each total. */
function renderChart({ customers, leads, prospects, months }) {
  const step = niceStep(prospects / TICKS);
  const max = step * TICKS;

  // grid + x axis
  chartGrid.innerHTML = "";
  xAxis.innerHTML = "";
  for (let i = 0; i <= TICKS; i++) {
    if (i < TICKS) chartGrid.appendChild(document.createElement("span"));
    const label = document.createElement("span");
    label.textContent = `${formatNumber(step * i)} ${t("people")}`;
    xAxis.appendChild(label);
  }

  // bars: month 1 at the top
  chartBars.innerHTML = "";
  chartBars.classList.toggle("dense", months > 12);
  for (let i = 1; i <= months; i++) {
    const f = i / months;
    const p = prospects * f, l = leads * f, c = customers * f;

    const row = document.createElement("div");
    row.className = "bar-row";
    row.dataset.month = i;

    const label = document.createElement("span");
    label.className = "bar-label";
    label.textContent = i;

    const bar = document.createElement("div");
    bar.className = "bar";
    bar.style.width = `${Math.max(0.5, p / max * 100)}%`;
    bar.innerHTML =
      `<div class="seg seg-leads" style="width:${pct(l, p)}%"></div>` +
      `<div class="seg seg-customers" style="width:${pct(c, p)}%"></div>`;

    row.append(label, bar);
    row.addEventListener("mouseenter", () => showTooltip(row, { i, p, l, c }));
    row.addEventListener("mousemove", moveTooltip);
    row.addEventListener("mouseleave", () => (tooltip.hidden = true));
    chartBars.appendChild(row);
  }
}

function showTooltip(row, { i, p, l, c }) {
  tooltip.innerHTML =
    `${t("month")} #${i}<br>${t("prospects")}: ${formatNumber(p)}<br>` +
    `${t("leads")}: ${formatNumber(l)}<br>${t("customers")}: ${formatNumber(c)}`;
  tooltip.hidden = false;
}

function moveTooltip(e) {
  const r = chartFrame.getBoundingClientRect();
  const w = tooltip.offsetWidth, h = tooltip.offsetHeight;
  let x = e.clientX - r.left + 14;
  let y = e.clientY - r.top - h - 10;
  if (x + w > r.width) x = e.clientX - r.left - w - 14;
  if (y < 0) y = e.clientY - r.top + 14;
  tooltip.style.left = `${x}px`;
  tooltip.style.top = `${y}px`;
}

function applyLanguage() {
  lang = languageSelect.value;
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  update();
}

function applyCurrency() {
  const symbol = CURRENCY_SYMBOL[currencySelect.value];
  document.querySelectorAll(".cur").forEach((el) => (el.textContent = symbol));
  document.querySelectorAll(".money-input").forEach((el) =>
    el.classList.toggle("wide", symbol.length > 1));
}

[revenueInput, orderValueInput, leadRateInput, prospectRateInput, startInput, endInput]
  .forEach((input) => input.addEventListener("input", update));
languageSelect.addEventListener("change", applyLanguage);
currencySelect.addEventListener("change", applyCurrency);

applyCurrency();
applyLanguage();

// Firebase ESM
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js";
import {
  getFirestore,
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

// Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyCgYxdZbBZ4KDnERHdFxhmtBZa-XPuslaQ",
  authDomain: "indian-3a63a.firebaseapp.com",
  projectId: "indian-3a63a",
  storageBucket: "indian-3a63a.appspot.com",
  messagingSenderId: "594342943644",
  appId: "1:594342943644:web:117f24e3cbd0732de98659",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// CSV Working Link
const CSV_URL =
"https://docs.google.com/spreadsheets/d/e/2PACX-1vSB24SSjYK561cdtSA-n90sySapCudigaWolz9FfPzvx_G7F-QgfkgMzNKDY2b8elZyX4H6TZO-9S9E/pub?gid=858843173&output=csv";

// ---------- Chart Setup ----------
const chartContainer = document.getElementById("chart");
const chart = LightweightCharts.createChart(chartContainer, {
  width: chartContainer.clientWidth,
  height: 480,
  layout: { background: { color: "#020617" }, textColor: "#e5e7eb" },
  grid: { vertLines: { color: "#111827" }, horzLines: { color: "#111827" }},
  timeScale: { timeVisible: true }
});

const candleSeries = chart.addCandlestickSeries();
const buyBand = chart.addLineSeries({ color: "#22c55e" });
const sellBand = chart.addLineSeries({ color: "#ef4444" });
const dateLine = chart.addLineSeries({
  color: "yellow",
  lineWidth: 1,
  lineStyle: 2
});

// ---------- CSV Fetch ----------
async function fetchData() {
  const res = await fetch(CSV_URL);
  const text = await res.text();
  const rows = text.split("\n");
  const header = rows.shift().split(",");

  return rows.map(r => {
    const c = r.split(",");
    return {
      time: c[0],
      open: +c[1],
      high: +c[2],
      low: +c[3],
      close: +c[4],
      dir: c[6],
      buy: parseList(c[7]),
      sell: parseList(c[8])
    };
  });
}

function parseList(str) {
  if (!str) return [];
  return str.replace(/[\[\]]/g, "").split(",").map(Number).filter(v => !isNaN(v));
}

// ---------- Render Chart ----------
async function render() {
  const data = await fetchData();

  candleSeries.setData(data);
  buyBand.setData(data.map(d => ({ time: d.time, value: d.buy.length ? Math.max(...d.buy) : null })));
  sellBand.setData(data.map(d => ({ time: d.time, value: d.sell.length ? Math.max(...d.sell) : null })));

  candleSeries.setMarkers(data.map(d => {
    if (d.dir === "LONG") return { time: d.time, position: "belowBar", shape: "arrowUp", color: "#22c55e" };
    if (d.dir === "SHORT") return { time: d.time, position: "aboveBar", shape: "arrowDown", color: "#ef4444" };
    return { time: d.time, position: "inBar", shape: "circle", color: "#facc15" };
  }));

  setupDatePicker(data);
  loadNews();
}

// ---------- Datepicker Line ----------
function setupDatePicker(data) {
  const dp = document.getElementById("datePicker");

  new Datepicker(dp, { format: "yyyy-mm-dd", autohide: true });

  dp.addEventListener("change", () => {
    const val = dp.value;
    const lows = data.map(d => d.low);
    const highs = data.map(d => d.high);

    dateLine.setData([
      { time: val, value: Math.min(...lows) },
      { time: val, value: Math.max(...highs) }
    ]);
  });
}

// ---------- Firestore News ----------
function loadNews() {
  const list = document.getElementById("news-list");
  const q = query(collection(db, "news"), orderBy("published_at", "desc"), limit(10));

  onSnapshot(q, snap => {
    list.innerHTML = "";
    snap.forEach(doc => {
      const n = doc.data();
      list.innerHTML += `
        <li>
          <b>${n.title}</b><br>
          <small>${new Date(n.published_at).toLocaleString()}</small><br>
          <a href="${n.url}" target="_blank">Read More →</a>
        </li>`;
    });
  });
}

render();

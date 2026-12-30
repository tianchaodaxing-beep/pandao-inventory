(function (root) {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== null && v !== undefined && v !== false) n.setAttribute(k, String(v));
    }
    if (text !== null) n.textContent = String(text);
    return n;
  };
  const fmtNum = (n) => {
    const abs = Math.abs(n);
    if (abs >= 10000) {
      const wan = Math.round((n / 10000) * 100) / 100;
      return wan + "万";
    }
    return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 }).format(n);
  };
  const fmtExact = (n) =>
    new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 }).format(n);
  const shortDate = (iso) => (iso && iso.length >= 10 ? iso.slice(5) : iso || "");

  function niceStep(range, targetTicks) {
    if (range <= 0) return 10;
    const rough = range / Math.max(1, targetTicks);
    const pow = Math.pow(10, Math.floor(Math.log10(rough)));
    const frac = rough / pow;
    const nice = frac <= 1.2 ? 1 : frac <= 2.5 ? 2 : frac <= 5 ? 5 : 10;
    return nice * pow;
  }

  function create(host) {
    const stage = document.createElement("div");
    stage.className = "chart-stage";
    const svg = el("svg", {
      class: "trend-svg",
      viewBox: "0 0 1040 344",
      preserveAspectRatio: "xMidYMid meet",
      role: "img",
      "aria-label": "未来库存消耗与分批到货趋势折线图",
    });
    const tooltip = document.createElement("div");
    tooltip.className = "chart-tooltip";
    tooltip.hidden = true;
    stage.append(svg, tooltip);
    host.replaceChildren(stage);

    let currentModel = null;
    let activeDay = null;
    let geom = null;

    function buildModelPoints(model) {
      if (model.mode === "portfolio") {
        const days = model.portfolio.aggregateDays || [];
        return {
          days: days.map((d) => ({
            day: d.day,
            date: d.date,
            normalVal: d.normalOnHand,
            delayedVal: d.delayedOnHand,
            normalOnHand: d.normalOnHand,
            delayedOnHand: d.delayedOnHand,
            normalDailyGap: d.normalDailyGap,
            delayedDailyGap: d.delayedDailyGap,
            normalCumGap: d.normalCumGap,
            delayedCumGap: d.delayedCumGap,
            normalArrivals: d.normalArrivals,
            delayedArrivals: d.delayedArrivals,
            normalArrivalQty: d.normalArrivalQty,
            delayedArrivalQty: d.delayedArrivalQty,
            normalStockout: d.isStockout,
            delayedStockout: d.delayedStockout,
            normalStockoutSkus: d.normalStockoutSkus,
            delayedStockoutSkus: d.delayedStockoutSkus,
          })),
          safetyUnits: model.portfolio.summary.totalSafetyUnits,
          delayDays: model.portfolio.delayDays,
          firstStockoutDay:
            model.portfolio.summary.nearestStockoutDays !== null
              ? model.portfolio.summary.nearestStockoutDays
              : null,
          firstStockoutDate: model.portfolio.summary.nearestStockoutDate || "",
          delayedFirstStockoutDay:
            model.portfolio.summary.delayedNearestStockoutDays !== null
              ? model.portfolio.summary.delayedNearestStockoutDays
              : null,
          isPortfolio: true,
        };
      }
      const n = model.item.normal;
      const dl = model.item.delayed;
      const days = n.days.map((nd, i) => {
        const dd = dl.days[i] || nd;
        return {
          day: nd.day,
          date: nd.date,
          normalVal: nd.chartLevel,
          delayedVal: dd.chartLevel,
          normalOnHand: nd.onHand,
          delayedOnHand: dd.onHand,
          normalDailyGap: nd.dailyGap,
          delayedDailyGap: dd.dailyGap,
          normalCumGap: nd.cumulativeGap,
          delayedCumGap: dd.cumulativeGap,
          normalArrivals: nd.arrivals,
          delayedArrivals: dd.arrivals,
          normalArrivalQty: nd.arrivalQty,
          delayedArrivalQty: dd.arrivalQty,
          normalStockout: nd.isStockout,
          delayedStockout: dd.isStockout,
          normalBelowSafety: nd.belowSafety,
        };
      });
      return {
        days,
        safetyUnits: n.safetyUnits,
        delayDays: dl.delayDays,
        firstStockoutDay: n.firstStockoutDay,
        firstStockoutDate: n.firstStockoutDate,
        delayedFirstStockoutDay: dl.firstStockoutDay,
        delayedFirstStockoutDate: dl.firstStockoutDate,
        isPortfolio: false,
      };
    }

    function render(model) {
      currentModel = model;
      activeDay = null;
      tooltip.hidden = true;
      svg.replaceChildren();

      const data = buildModelPoints(model);
      const pts = data.days;
      if (!pts.length) return;

      const W = 1040, H = 344;
      const pad = { top: 34, right: 26, bottom: 40, left: 64 };
      const plotW = W - pad.left - pad.right;
      const plotH = H - pad.top - pad.bottom;

      let minY = 0;
      let maxY = Math.max(data.safetyUnits * 1.18, 40);
      for (const p of pts) {
        if (p.normalVal < minY) minY = p.normalVal;
        if (p.delayedVal < minY) minY = p.delayedVal;
        if (p.normalVal > maxY) maxY = p.normalVal;
        if (p.delayedVal > maxY) maxY = p.delayedVal;
      }
      const step = niceStep(maxY - minY, 5);
      const yTop = Math.ceil((maxY * 1.1) / step) * step;
      const yBottom = minY < 0 ? Math.floor((minY * 1.14) / step) * step : 0;
      const spanY = Math.max(yTop - yBottom, step);

      const xFor = (i) =>
        pts.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (pts.length - 1)) * plotW;
      const yFor = (val) => pad.top + ((yTop - val) / spanY) * plotH;
      const yZero = yFor(0);
      const ySafety = yFor(data.safetyUnits);

      const defs = el("defs");
      const areaGrad = el("linearGradient", { id: "inv-blue-area", x1: "0", y1: "0", x2: "0", y2: "1" });
      areaGrad.append(
        el("stop", { offset: "0%", "stop-color": "#2563eb", "stop-opacity": "0.18" }),
        el("stop", { offset: "88%", "stop-color": "#2563eb", "stop-opacity": "0.02" }),
        el("stop", { offset: "100%", "stop-color": "#2563eb", "stop-opacity": "0" }),
      );
      const redGrad = el("linearGradient", { id: "inv-red-area", x1: "0", y1: "0", x2: "0", y2: "1" });
      redGrad.append(
        el("stop", { offset: "0%", "stop-color": "#dc2626", "stop-opacity": "0.06" }),
        el("stop", { offset: "100%", "stop-color": "#dc2626", "stop-opacity": "0.22" }),
      );
      const clip = el("clipPath", { id: "inv-plot-clip" });
      clip.append(el("rect", { x: pad.left, y: pad.top - 8, width: plotW, height: plotH + 16 }));
      defs.append(areaGrad, redGrad, clip);
      svg.append(defs);

      // Subtle background plot tint below 0
      if (yBottom < 0) {
        svg.append(
          el("rect", {
            x: pad.left,
            y: yZero,
            width: plotW,
            height: Math.max(0, pad.top + plotH - yZero),
            fill: "#fff5f5",
            opacity: "0.72",
          }),
        );
      }

      // Highlight stockout intervals (delayed subtle amber band + normal coral red band)
      const dayStepW = pts.length > 1 ? plotW / (pts.length - 1) : plotW;
      const drawBands = (pred, fill, opacity) => {
        let start = null;
        for (let i = 0; i <= pts.length; i++) {
          const hit = i < pts.length && pred(pts[i]);
          if (hit && start === null) start = i;
          else if (!hit && start !== null) {
            const x1 = Math.max(pad.left, xFor(start) - dayStepW * 0.42);
            const x2 = Math.min(pad.left + plotW, xFor(i - 1) + dayStepW * 0.42);
            svg.append(
              el("rect", {
                x: x1,
                y: pad.top,
                width: Math.max(4, x2 - x1),
                height: plotH,
                fill,
                opacity,
                rx: 4,
              }),
            );
            start = null;
          }
        }
      };
      if (data.delayDays > 0) {
        drawBands((p) => p.delayedStockout && !p.normalStockout, "#f59e0b", "0.10");
      }
      drawBands((p) => p.normalStockout, "#dc2626", "0.10");

      // Horizontal Y-axis gridlines & labels
      const gridG = el("g", { class: "chart-grid" });
      for (let v = yBottom; v <= yTop + 0.001; v += step) {
        const val = Math.round(v * 100) / 100;
        const y = yFor(val);
        const isZero = Math.abs(val) < 0.001;
        gridG.append(
          el("line", {
            x1: pad.left,
            x2: pad.left + plotW,
            y1: y,
            y2: y,
            stroke: isZero ? "#64748b" : "#e6ebf2",
            "stroke-width": isZero ? "1.35" : "1",
            "stroke-dasharray": isZero ? null : "3 3",
          }),
          el(
            "text",
            {
              x: pad.left - 10,
              y: y + 4,
              "text-anchor": "end",
              fill: isZero ? "#334155" : val < 0 ? "#b91c1c" : "#64748b",
              "font-size": "11.5",
              "font-weight": isZero ? "650" : "500",
            },
            fmtNum(val),
          ),
        );
      }
      svg.append(gridG);

      // X-axis date ticks
      const tickCount = Math.min(pts.length, pts.length <= 35 ? 7 : pts.length <= 65 ? 8 : 9);
      const tickStride = Math.max(1, Math.round((pts.length - 1) / (tickCount - 1)));
      const xG = el("g", { class: "chart-xaxis" });
      const shownIdx = new Set([0, pts.length - 1]);
      for (let i = 0; i < pts.length; i += tickStride) shownIdx.add(i);
      const sortedIdx = [...shownIdx].sort((a, b) => a - b);
      let lastTickX = -100;
      const lastX = xFor(pts.length - 1);
      for (const idx of sortedIdx) {
        const x = xFor(idx);
        if (idx !== pts.length - 1 && (x - lastTickX < 68 || lastX - x < 68)) continue;
        if (idx === pts.length - 1 && x - lastTickX < 56) continue;
        lastTickX = x;
        xG.append(
          el("line", { x1: x, x2: x, y1: pad.top + plotH, y2: pad.top + plotH + 5, stroke: "#cbd5e1" }),
          el(
            "text",
            {
              x,
              y: pad.top + plotH + 22,
              "text-anchor": idx === 0 ? "start" : idx === pts.length - 1 ? "end" : "middle",
              fill: "#64748b",
              "font-size": "11.5",
              "font-weight": "500",
            },
            shortDate(pts[idx].date),
          ),
        );
      }
      svg.append(xG);

      // Safety stock horizontal dashed line (pill tag placed above curves later so never crossed)
      const hasSafetyLine = data.safetyUnits > 0 && ySafety >= pad.top && ySafety <= pad.top + plotH;
      if (hasSafetyLine) {
        svg.append(
          el("line", {
            x1: pad.left,
            x2: pad.left + plotW,
            y1: ySafety,
            y2: ySafety,
            stroke: "#059669",
            "stroke-width": "1.4",
            "stroke-dasharray": "6 4",
            opacity: "0.85",
          }),
        );
      }

      // 0 库存线 right-bottom subtle label in empty negative zone
      if (yBottom < 0) {
        svg.append(
          el(
            "text",
            {
              x: pad.left + plotW - 8,
              y: pad.top + plotH - 8,
              "text-anchor": "end",
              fill: "#b91c1c",
              "font-size": "11",
              "font-weight": "600",
              opacity: "0.82",
            },
            "▼ 断货缺口区（低于 0 库存）",
          ),
        );
      }

      // Area fill under Normal curve (positive part above 0, negative red deficit below 0)
      const curvesG = el("g", { "clip-path": "url(#inv-plot-clip)" });
      const normalLineCoords = pts.map((p, i) => [xFor(i), yFor(p.normalVal)]);
      const normalPosArea = [
        `M ${xFor(0)} ${yZero}`,
        ...pts.map((p, i) => `L ${xFor(i)} ${yFor(Math.max(0, p.normalVal))}`),
        `L ${xFor(pts.length - 1)} ${yZero}`,
        "Z",
      ].join(" ");
      curvesG.append(el("path", { d: normalPosArea, fill: "url(#inv-blue-area)" }));

      if (yBottom < 0) {
        const normalNegArea = [
          `M ${xFor(0)} ${yZero}`,
          ...pts.map((p, i) => `L ${xFor(i)} ${yFor(Math.min(0, p.normalVal))}`),
          `L ${xFor(pts.length - 1)} ${yZero}`,
          "Z",
        ].join(" ");
        curvesG.append(el("path", { d: normalNegArea, fill: "url(#inv-red-area)" }));
      }

      // Delayed stress curve (Amber/Coral dashed)
      if (data.delayDays > 0) {
        const delayedPath = pts
          .map((p, i) => `${i === 0 ? "M" : "L"} ${xFor(i)} ${yFor(p.delayedVal)}`)
          .join(" ");
        curvesG.append(
          el("path", {
            d: delayedPath,
            fill: "none",
            stroke: "#ea580c",
            "stroke-width": "2.25",
            "stroke-dasharray": "7 5",
            "stroke-linejoin": "round",
            "stroke-linecap": "round",
          }),
        );
      }

      // Normal primary curve (Royal Blue solid)
      const normalPath = normalLineCoords
        .map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x} ${y}`)
        .join(" ");
      curvesG.append(
        el("path", {
          d: normalPath,
          fill: "none",
          stroke: "#2563eb",
          "stroke-width": "2.7",
          "stroke-linejoin": "round",
          "stroke-linecap": "round",
        }),
      );
      svg.append(curvesG);

      // Batch arrival jump markers (Normal & Delayed)
      const markersG = el("g");
      let lastLabelX = -100;
      pts.forEach((p, i) => {
        if (p.normalArrivalQty > 0) {
          const x = xFor(i);
          const y = yFor(p.normalVal);
          markersG.append(
            el("circle", { cx: x, cy: y, r: 5.2, fill: "#ffffff", stroke: "#2563eb", "stroke-width": "2.4" }),
          );
          if (x - lastLabelX >= 68) {
            const label = "+" + fmtNum(p.normalArrivalQty);
            const bw = Math.max(46, label.length * 7.2 + 12);
            const ly = Math.max(pad.top + 4, y - 26);
            markersG.append(
              el("rect", {
                x: Math.min(pad.left + plotW - bw, Math.max(pad.left, x - bw / 2)),
                y: ly,
                width: bw,
                height: 18,
                rx: 9,
                fill: "#eff6ff",
                stroke: "#bfdbfe",
              }),
              el(
                "text",
                {
                  x: Math.min(pad.left + plotW - bw / 2, Math.max(pad.left + bw / 2, x)),
                  y: ly + 12.5,
                  "text-anchor": "middle",
                  fill: "#1d4ed8",
                  "font-size": "10.5",
                  "font-weight": "700",
                },
                label,
              ),
            );
            lastLabelX = x;
          }
        }
        if (data.delayDays > 0 && p.delayedArrivalQty > 0) {
          const x = xFor(i);
          const y = yFor(p.delayedVal);
          markersG.append(
            el("polygon", {
              points: `${x},${y - 5.5} ${x + 5.5},${y} ${x},${y + 5.5} ${x - 5.5},${y}`,
              fill: "#ffffff",
              stroke: "#ea580c",
              "stroke-width": "2",
            }),
          );
        }
      });

      // First stockout day callout badge (prefer normal, fallback delayed if normal safe)
      const calloutDay =
        data.firstStockoutDay !== null
          ? data.firstStockoutDay
          : data.delayDays > 0 && data.delayedFirstStockoutDay !== null
            ? data.delayedFirstStockoutDay
            : null;
      if (calloutDay !== null && pts[calloutDay]) {
        const isNormalCallout = data.firstStockoutDay !== null;
        const cx = xFor(calloutDay);
        const cy = yFor(isNormalCallout ? pts[calloutDay].normalVal : pts[calloutDay].delayedVal);
        const color = isNormalCallout ? "#dc2626" : "#d97706";
        const bg = isNormalCallout ? "#fef2f2" : "#fffbeb";
        const border = isNormalCallout ? "#fecaca" : "#fde68a";
        const tagText = (isNormalCallout ? "首个缺货日 " : "延迟首个缺货日 ") + shortDate(pts[calloutDay].date);
        const tw = tagText.length * 7.8 + 18;
        const bx = Math.min(pad.left + plotW - tw - 4, Math.max(pad.left + 4, cx - tw / 2));
        markersG.append(
          el("line", { x1: cx, x2: cx, y1: pad.top + 2, y2: cy, stroke: color, "stroke-width": "1.2", "stroke-dasharray": "3 3", opacity: "0.7" }),
          el("circle", { cx, cy, r: 5.5, fill: color, stroke: "#ffffff", "stroke-width": "2" }),
          el("rect", { x: bx, y: 6, width: tw, height: 22, rx: 11, fill: bg, stroke: border }),
          el("text", { x: bx + tw / 2, y: 20.5, "text-anchor": "middle", fill: color, "font-size": "11", "font-weight": "700" }, tagText),
        );
      }
      if (hasSafetyLine) {
        const labelTxt = "安全库存线 " + fmtExact(data.safetyUnits) + "件";
        const pillW = Math.max(96, labelTxt.length * 7.8 + 18);
        const pillY = Math.max(pad.top + 2, ySafety - 24);
        markersG.append(
          el("rect", {
            x: pad.left + plotW - pillW - 6,
            y: pillY,
            width: pillW,
            height: 20,
            rx: 10,
            fill: "#ecfdf5",
            stroke: "#a7f3d0",
          }),
          el(
            "text",
            {
              x: pad.left + plotW - pillW / 2 - 6,
              y: pillY + 13.5,
              "text-anchor": "middle",
              fill: "#047857",
              "font-size": "11",
              "font-weight": "650",
            },
            labelTxt,
          ),
        );
      }
      svg.append(markersG);

      // Interactive Crosshair Layer
      const focusG = el("g", { class: "chart-focus", style: "display:none" });
      const crosshair = el("line", {
        x1: pad.left,
        x2: pad.left,
        y1: pad.top,
        y2: pad.top + plotH,
        stroke: "#475569",
        "stroke-width": "1.25",
        "stroke-dasharray": "4 3",
      });
      const dotNormalHalo = el("circle", { r: 9, fill: "#2563eb", opacity: "0.18" });
      const dotNormal = el("circle", { r: 5, fill: "#2563eb", stroke: "#ffffff", "stroke-width": "2.2" });
      const dotDelayedHalo = el("circle", { r: 8, fill: "#ea580c", opacity: "0.18" });
      const dotDelayed = el("circle", { r: 4.5, fill: "#ea580c", stroke: "#ffffff", "stroke-width": "2" });
      focusG.append(crosshair, dotDelayedHalo, dotDelayed, dotNormalHalo, dotNormal);
      svg.append(focusG);

      // Transparent pointer overlay
      const hitRect = el("rect", {
        x: pad.left,
        y: pad.top,
        width: plotW,
        height: plotH,
        fill: "transparent",
        class: "chart-hit",
      });
      svg.append(hitRect);

      geom = {
        W, H, pad, plotW, plotH, pts, data, xFor, yFor, focusG, crosshair, dotNormal, dotNormalHalo, dotDelayed, dotDelayedHalo, hitRect,
      };

      const indexFromClientX = (clientX) => {
        const rect = hitRect.getBoundingClientRect();
        if (!rect.width) return 0;
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        return Math.round(ratio * (pts.length - 1));
      };

      hitRect.addEventListener("pointermove", (ev) => {
        focusDay(indexFromClientX(ev.clientX));
      });
      hitRect.addEventListener("pointerdown", (ev) => {
        focusDay(indexFromClientX(ev.clientX));
      });
      hitRect.addEventListener("pointerleave", () => {
        clearFocus();
      });
    }

    function focusDay(dayIndex) {
      if (!geom || !geom.pts.length) return;
      const idx = Math.max(0, Math.min(geom.pts.length - 1, Math.round(dayIndex)));
      activeDay = idx;
      const { W, pad, plotW, pts, data, xFor, yFor, focusG, crosshair, dotNormal, dotNormalHalo, dotDelayed, dotDelayedHalo, hitRect } = geom;
      const p = pts[idx];
      const x = xFor(idx);
      const yn = yFor(p.normalVal);
      const yd = yFor(p.delayedVal);

      focusG.style.display = "";
      crosshair.setAttribute("x1", x);
      crosshair.setAttribute("x2", x);
      dotNormal.setAttribute("cx", x);
      dotNormal.setAttribute("cy", yn);
      dotNormalHalo.setAttribute("cx", x);
      dotNormalHalo.setAttribute("cy", yn);

      if (data.delayDays > 0) {
        dotDelayed.style.display = "";
        dotDelayedHalo.style.display = "";
        dotDelayed.setAttribute("cx", x);
        dotDelayed.setAttribute("cy", yd);
        dotDelayedHalo.setAttribute("cx", x);
        dotDelayedHalo.setAttribute("cy", yd);
      } else {
        dotDelayed.style.display = "none";
        dotDelayedHalo.style.display = "none";
      }

      // Build crisp floating porcelain tooltip
      const statusBadge = p.normalStockout
        ? { text: data.isPortfolio ? `${p.normalStockoutSkus}款断货` : "断货中", cls: "badge-loss" }
        : data.delayDays > 0 && p.delayedStockout
          ? { text: "延迟将断货", cls: "badge-thin" }
          : p.normalBelowSafety
            ? { text: "低于安全线", cls: "badge-thin" }
            : { text: "库存健康", cls: "badge-ok" };

      const rows = [];
      rows.push(
        `<div class="tt-row"><span class="tt-k"><i class="dot-blue"></i>正常预计在库</span><b>${fmtExact(p.normalOnHand)} 件${p.normalDailyGap > 0 ? ` <em class="tt-neg">（当日缺 ${fmtExact(p.normalDailyGap)}）</em>` : ""}</b></div>`,
      );
      if (data.delayDays > 0) {
        rows.push(
          `<div class="tt-row"><span class="tt-k"><i class="dot-amber"></i>延迟+${data.delayDays}天在库</span><b>${fmtExact(p.delayedOnHand)} 件${p.delayedDailyGap > 0 ? ` <em class="tt-neg">（当日缺 ${fmtExact(p.delayedDailyGap)}）</em>` : ""}</b></div>`,
        );
      }
      if (p.normalArrivals.length) {
        const list = p.normalArrivals
          .map((a) => `${a.sku ? a.sku + " · " : ""}${a.id} +${fmtExact(a.qty)}件（${a.mode}）`)
          .join("；");
        rows.push(`<div class="tt-arrival tt-arr-blue">正常到货：${list}</div>`);
      }
      if (data.delayDays > 0 && p.delayedArrivals.length) {
        const list = p.delayedArrivals
          .map((a) => `${a.sku ? a.sku + " · " : ""}${a.id} +${fmtExact(a.qty)}件（原 ${shortDate(a.eta)}）`)
          .join("；");
        rows.push(`<div class="tt-arrival tt-arr-amber">延迟到货：${list}</div>`);
      }
      rows.push(
        `<div class="tt-foot"><span>累计缺口（迟到不抵消）</span><b>正常 ${fmtExact(p.normalCumGap)} / 延迟 ${fmtExact(p.delayedCumGap)} 件</b></div>`,
      );

      tooltip.innerHTML =
        `<div class="tt-head"><strong>${p.date} · 第 ${p.day + 1} 天</strong><span class="mini-badge ${statusBadge.cls}">${statusBadge.text}</span></div>` +
        rows.join("");
      tooltip.hidden = false;

      // Auto-flip tooltip horizontally relative to actual rendered hitRect so it aligns to crosshair at any aspect ratio
      const stageRect = stage.getBoundingClientRect();
      const plotRect = hitRect.getBoundingClientRect();
      const ratioX = pts.length === 1 ? 0.5 : idx / (pts.length - 1);
      const pxX = (plotRect.left - stageRect.left) + ratioX * plotRect.width;
      const ttW = tooltip.offsetWidth || 308;
      const placeLeft = pxX > stageRect.width - ttW - 26;
      const leftPx = placeLeft
        ? Math.max(10, pxX - ttW - 14)
        : Math.min(stageRect.width - ttW - 10, pxX + 14);
      const topPx = Math.max(10, Math.min(stageRect.height - (tooltip.offsetHeight || 150) - 10, 18));
      tooltip.style.left = leftPx + "px";
      tooltip.style.top = topPx + "px";
    }

    function clearFocus() {
      activeDay = null;
      if (geom && geom.focusG) geom.focusG.style.display = "none";
      tooltip.hidden = true;
    }

    return {
      render,
      focusDay,
      clearFocus,
      getActiveDay: () => activeDay,
      getSvg: () => svg,
    };
  }

  root.InventoryChart = { create };
})(globalThis);

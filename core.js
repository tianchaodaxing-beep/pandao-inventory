(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Business = api;
})(globalThis, function () {
  "use strict";
  function num(value, label, min = -Infinity, max = Infinity) {
    if (value === null || value === undefined || String(value).trim() === "")
      throw Error("请填写" + label);
    const n = Number(String(value).replace(/,/g, ""));
    if (!Number.isFinite(n) || n < min || n > max)
      throw Error(label + "不是有效数字");
    return n;
  }
  const round = (n) => {
    if (!Number.isFinite(n) || Math.abs(n) > Number.MAX_SAFE_INTEGER / 100)
      throw Error("数值超出可计算范围");
    return Math.round((n + Number.EPSILON) * 100) / 100;
  };
  function profit(row) {
    const price = num(row.price, "售价", 0),
      quantity = num(row.quantity, "数量", 0.000001),
      purchase = num(row.purchase, "采购成本", 0),
      exchange = num(row.exchange, "汇率", 0.000001),
      shipping = num(row.shipping, "物流成本", 0),
      other = num(row.other, "其他单件成本", 0),
      feeRate = num(row.feeRate, "平台费率", 0, 100),
      ads = num(row.ads, "广告费用", 0),
      fixed = num(row.fixed, "固定费用", 0);
    const revenue = price * quantity,
      cost = (purchase * exchange + shipping + other) * quantity,
      fees = (revenue * feeRate) / 100;
    const result = revenue - cost - fees - ads - fixed;
    const margin = revenue ? (result / revenue) * 100 : null;
    const unitContribution =
      price * (1 - feeRate / 100) - purchase * exchange - shipping - other;
    return {
      revenue: round(revenue),
      cost: round(cost),
      fees: round(fees),
      ads: round(ads),
      fixed: round(fixed),
      profit: round(result),
      margin: margin === null ? null : round(margin),
      unitProfit: round(result / quantity),
      breakEvenQuantity:
        unitContribution > 0
          ? Math.ceil((ads + fixed) / unitContribution)
          : null,
    };
  }
  function quote(items, discount, tax) {
    if (!items.length) throw Error("请添加报价项目");
    discount = num(discount, "折扣", 0, 100);
    tax = num(tax, "税率", 0, 100);
    const lines = items.map((i) => {
      const name = String(i.name || "").trim();
      if (!name) throw Error("请填写项目名称");
      const qty = num(i.quantity, "数量", 0.000001),
        price = num(i.price, "单价", 0);
      return { ...i, name, quantity: qty, price, amount: round(qty * price) };
    });
    const subtotal = round(lines.reduce((s, i) => s + i.amount, 0)),
      deduction = round((subtotal * discount) / 100),
      net = round(subtotal - deduction),
      taxAmount = round((net * tax) / 100);
    return {
      lines,
      subtotal,
      discount: deduction,
      net,
      tax: taxAmount,
      total: round(net + taxAmount),
    };
  }
  function inventory(row) {
    const sku = String(row.sku || "").trim();
    if (!sku) throw Error("请填写商品编号");
    const daily = num(row.daily, "日均销量", 0),
      stock = num(row.stock, "现有库存", 0),
      inbound = num(row.inbound, "在途库存", 0),
      committed = num(row.committed, "已占用库存", 0),
      lead = num(row.lead, "采购周期", 0),
      safety = num(row.safety, "安全库存天数", 0),
      review = num(row.review, "补货间隔", 0),
      pack = num(row.pack, "包装数量", 0.000001),
      moq = num(row.moq, "起订量", 0);
    const position = stock + inbound - committed,
      reorder = daily * (lead + safety),
      target = daily * (lead + safety + review),
      gap = Math.max(target - position, 0),
      suggestion = gap > 0 ? Math.ceil(Math.max(gap, moq) / pack) * pack : 0;
    return {
      sku,
      position: round(position),
      reorder: round(reorder),
      target: round(target),
      suggestion: round(suggestion),
      coverage:
        daily > 0 ? round(Math.max(stock - committed, 0) / daily) : null,
      status:
        daily === 0
          ? "无销量参考"
          : position <= reorder
            ? "需要补货"
            : "库存充足",
    };
  }
  function resolveDate(value) {
    if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
    if (typeof value === "string" && value.trim()) {
      const parsed = new Date(value.trim() + "T12:00:00");
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  }
  const RISK_ORDER = [
    "现货断货",
    "现货告急",
    "需要补货",
    "无销量参考",
    "库存充足",
  ];
  function riskRank(risk) {
    const index = RISK_ORDER.indexOf(risk);
    return index < 0 ? RISK_ORDER.length : index;
  }
  function sortByRisk(rows, key = "stockoutRisk") {
    return (rows || [])
      .slice()
      .sort((a, b) => riskRank(a && a[key]) - riskRank(b && b[key]));
  }
  // v1.1.0: 穿透在途库存遮蔽，暴露现货断货与现货告急，并给出预计断货日与整箱建议。
  function inventoryAnalysis(row, today) {
    const base = inventory(row);
    const daily = num(row.daily, "日均销量", 0),
      stock = num(row.stock, "现有库存", 0),
      inbound = num(row.inbound, "在途库存", 0),
      committed = num(row.committed, "已占用库存", 0),
      lead = num(row.lead, "采购周期", 0),
      pack = num(row.pack, "包装数量", 0.000001);
    const available = round(Math.max(stock - committed, 0));
    const coverage = base.coverage;
    let stockoutRisk, tone;
    if (daily === 0) {
      stockoutRisk = "无销量参考";
      tone = "healthy";
    } else if (available <= 0) {
      stockoutRisk = "现货断货";
      tone = "loss";
    } else if (coverage !== null && coverage < lead) {
      stockoutRisk = "现货告急";
      tone = "loss";
    } else if (base.status === "需要补货") {
      stockoutRisk = "需要补货";
      tone = "thin";
    } else {
      stockoutRisk = "库存充足";
      tone = "healthy";
    }
    const cartons = base.suggestion > 0 ? Math.ceil(base.suggestion / pack) : 0;
    const days = coverage === null ? null : Math.floor(coverage);
    return {
      sku: base.sku,
      available,
      inbound: round(inbound),
      committed: round(committed),
      daily: round(daily),
      lead: round(lead),
      pack: round(pack),
      position: base.position,
      reorder: base.reorder,
      target: base.target,
      suggestion: base.suggestion,
      coverage,
      status: base.status,
      stockoutRisk,
      tone,
      cartons,
      orderInDays: days === null ? null : days - lead,
      stockoutDate: days === null ? "" : dateString(resolveDate(today), days),
      masked: inbound > 0 && available <= 0,
    };
  }
  const ACTIONABLE_RISKS = ["现货断货", "现货告急", "需要补货"];
  function formatPurchaseOrder(rows, options = {}) {
    const list = (rows || []).filter(
      (r) =>
        r &&
        (ACTIONABLE_RISKS.includes(r.stockoutRisk) ||
          (options.all === true && r.suggestion > 0)),
    );
    if (!list.length) return "";
    const title = options.title || "采购催货单";
    const lines = [title + "（共 " + list.length + " 个商品）"];
    list.forEach((r, index) => {
      const coverage =
        r.coverage === null || r.coverage === undefined ? "—" : r.coverage;
      const suggestion = r.suggestion === undefined ? 0 : r.suggestion;
      const cartons = r.cartons === undefined ? 0 : r.cartons;
      const inbound = r.inbound === undefined || r.inbound === null ? 0 : r.inbound;
      lines.push(
        index +
          1 +
          ". " +
          r.sku +
          "｜" +
          r.stockoutRisk +
          "｜现货可售 " +
          coverage +
          " 天｜建议补货 " +
          suggestion +
          " 件（" +
          cartons +
          " 箱）｜在途 " +
          inbound +
          " 件",
      );
    });
    return lines.join("\n");
  }
  // v2.0.0: 分批到货逐日扣减、迟到不抹缺口、延迟对照、MOQ/整箱加急与 JSON 离线快照。
  function diffDays(fromDate, toDate) {
    const a = resolveDate(fromDate);
    const b = resolveDate(toDate);
    const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
    const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((utcB - utcA) / 86400000);
  }
  function roundToPackMoq(qty, pack, moq = 0) {
    const q = Number(qty);
    if (!Number.isFinite(q) || q <= 0) return 0;
    const p = num(pack, "包装数量", 0.000001);
    const m = num(moq, "起订量", 0);
    return round(Math.ceil(Math.max(q, m) / p) * p);
  }
  function normalizeBatch(batch, index, baseDate) {
    if (!batch || typeof batch !== "object") throw Error("到货批次格式无效");
    const qty = num(batch.qty ?? batch.quantity, "到货数量", 0.000001);
    let eta = "";
    if (batch.eta && String(batch.eta).trim()) {
      const rawEta = String(batch.eta).trim();
      const parsed = new Date(rawEta + "T12:00:00");
      if (Number.isNaN(parsed.getTime()) || dateString(parsed) !== rawEta)
        throw Error("预计到货日请填写为 YYYY-MM-DD");
      eta = rawEta;
    } else if (batch.etaDays !== undefined && batch.etaDays !== null && String(batch.etaDays).trim() !== "") {
      const offset = Math.round(num(batch.etaDays, "预计到货天数", -365, 3650));
      eta = dateString(baseDate, offset);
    } else {
      throw Error("请填写预计到货日");
    }
    const id = String(batch.id || batch.batchNo || "PO-" + String(index + 1).padStart(2, "0")).trim();
    const mode = String(batch.mode || batch.transport || "海运").trim() || "海运";
    return { id, eta, qty: round(qty), mode };
  }
  function parseBatchText(text, today) {
    const raw = String(text ?? "").trim();
    if (!raw) return [];
    const baseDate = resolveDate(today);
    const parts = raw.split(/[;；\n]+/).map((s) => s.trim()).filter(Boolean);
    const out = [];
    parts.forEach((part, idx) => {
      // 格式: PO-01@2027-01-10:240(海运) 或 2027-01-10:240 或 +10:240
      const m = part.match(/^(?:([^@:]+)\s*@\s*)?([+\-]?\d+|\d{4}-\d{2}-\d{2})\s*[:：]\s*([\d.,]+)(?:\s*[（(]([^）)]+)[）)])?$/);
      if (!m) throw Error("分批到货格式无效：" + part);
      const id = (m[1] || ("PO-" + String(idx + 1).padStart(2, "0"))).trim();
      const dateToken = m[2].trim();
      const qty = num(m[3], "到货数量", 0.000001);
      const mode = (m[4] || "海运").trim();
      const eta = /^\d{4}-\d{2}-\d{2}$/.test(dateToken)
        ? dateToken
        : dateString(baseDate, Math.round(Number(dateToken)));
      out.push(normalizeBatch({ id, eta, qty, mode }, idx, baseDate));
    });
    return out;
  }
  function formatBatchText(batches) {
    return (batches || [])
      .map((b) => `${b.id}@${b.eta}:${b.qty}(${b.mode || "海运"})`)
      .join("; ");
  }
  function simulateBatchTimeline(skuRow, options = {}) {
    const sku = String(skuRow.sku || "").trim();
    if (!sku) throw Error("请填写商品编号");
    const name = String(skuRow.name || "").trim();
    const daily = num(skuRow.daily, "日均销量", 0);
    const stock = num(skuRow.stock, "现有库存", 0);
    const committed = num(skuRow.committed ?? 0, "已占用库存", 0);
    const lead = num(skuRow.lead, "采购周期", 0);
    const safety = num(skuRow.safety, "安全库存天数", 0);
    const review = num(skuRow.review ?? 7, "补货间隔", 0);
    const pack = num(skuRow.pack ?? 1, "包装数量", 0.000001);
    const moq = num(skuRow.moq ?? 0, "起订量", 0);
    const expediteCostPerUnit = num(skuRow.expediteCostPerUnit ?? 0, "加急单件成本", 0);

    const baseDate = resolveDate(options.today);
    const baseDateStr = dateString(baseDate);
    const horizonDays = Math.round(num(options.horizonDays ?? 60, "推演天数", 1, 365));
    const delayDays = Math.round(num(options.delayDays ?? 0, "延迟天数", 0, 180));

    const rawBatches = Array.isArray(skuRow.batches)
      ? skuRow.batches
      : typeof skuRow.batches === "string"
        ? parseBatchText(skuRow.batches, baseDateStr)
        : [];
    const normalizedBatches = rawBatches.map((b, i) => normalizeBatch(b, i, baseDate));

    const arrivalsByDay = new Map();
    const scheduledBatches = [];
    let totalInbound = 0;
    let inboundInWindow = 0;
    for (const b of normalizedBatches) {
      totalInbound = round(totalInbound + b.qty);
      const baseOffset = diffDays(baseDate, resolveDate(b.eta));
      const effectiveOffset = baseOffset + delayDays;
      const effectiveEta = dateString(baseDate, effectiveOffset);
      const bucketDay = effectiveOffset <= 0 ? 0 : effectiveOffset;
      const inWindow = bucketDay < horizonDays;
      if (inWindow) inboundInWindow = round(inboundInWindow + b.qty);
      const item = {
        ...b,
        baseOffset,
        effectiveOffset,
        effectiveEta,
        delayed: delayDays > 0,
        inWindow,
      };
      scheduledBatches.push(item);
      if (inWindow) {
        if (!arrivalsByDay.has(bucketDay)) arrivalsByDay.set(bucketDay, []);
        arrivalsByDay.get(bucketDay).push(item);
      }
    }

    const available = round(Math.max(stock - committed, 0));
    const initialDeficit = round(Math.max(committed - stock, 0));
    const safetyUnits = round(daily * safety);
    const reorderUnits = round(daily * (lead + safety));
    const targetUnits = round(daily * (lead + safety + review));

    let onHand = available;
    let cumulativeGap = 0;
    let spellGap = 0;
    let stockoutDays = 0;
    let belowSafetyDays = 0;
    let firstStockoutDay = null;
    let firstStockoutDate = "";
    let minOnHand = available;
    let maxOnHand = available;

    const days = [];
    const stockoutIntervals = [];
    let activeInterval = null;

    for (let d = 0; d < horizonDays; d++) {
      const dateStr = dateString(baseDate, d);
      const dayArrivals = arrivalsByDay.get(d) || [];
      const arrivalQty = round(dayArrivals.reduce((s, b) => s + b.qty, 0));
      const startStock = round(onHand + arrivalQty);
      const demand = round(daily + (d === 0 ? initialDeficit : 0));

      let sold = 0;
      let dailyGap = 0;
      let isStockout = false;

      if (startStock >= demand) {
        sold = demand;
        onHand = round(startStock - demand);
        spellGap = 0;
      } else {
        sold = startStock;
        dailyGap = round(demand - startStock);
        onHand = 0;
        isStockout = demand > 0;
        spellGap = round(spellGap + dailyGap);
        cumulativeGap = round(cumulativeGap + dailyGap);
        if (isStockout) {
          stockoutDays++;
          if (firstStockoutDay === null) {
            firstStockoutDay = d;
            firstStockoutDate = dateStr;
          }
        }
      }

      const belowSafety = daily > 0 && onHand < safetyUnits;
      if (belowSafety) belowSafetyDays++;
      if (onHand < minOnHand) minOnHand = onHand;
      if (onHand > maxOnHand) maxOnHand = onHand;
      if (startStock > maxOnHand) maxOnHand = startStock;

      const chartLevel = isStockout ? round(-spellGap) : onHand;

      if (isStockout) {
        if (!activeInterval) activeInterval = { startDay: d, endDay: d, startDate: dateStr, endDate: dateStr, gap: dailyGap };
        else {
          activeInterval.endDay = d;
          activeInterval.endDate = dateStr;
          activeInterval.gap = round(activeInterval.gap + dailyGap);
        }
      } else if (activeInterval) {
        stockoutIntervals.push(activeInterval);
        activeInterval = null;
      }

      days.push({
        day: d,
        date: dateStr,
        startStock,
        arrivalQty,
        arrivals: dayArrivals,
        demand,
        sold,
        onHand,
        dailyGap,
        spellGap,
        cumulativeGap,
        isStockout,
        belowSafety,
        chartLevel,
      });
    }
    if (activeInterval) stockoutIntervals.push(activeInterval);

    const totalGap = cumulativeGap;
    const urgentQty = roundToPackMoq(totalGap, pack, moq);
    const urgentCartons = urgentQty > 0 ? Math.ceil(urgentQty / pack) : 0;
    const position = round(stock + totalInbound - committed);
    const standardGap = Math.max(targetUnits - position, 0);
    const standardSuggestion = roundToPackMoq(standardGap, pack, moq);
    const expediteCost = round(urgentQty * expediteCostPerUnit);
    const safetyCompliant = daily === 0 ? true : stockoutDays === 0 && minOnHand >= safetyUnits;
    const coverage = daily > 0 ? round(available / daily) : null;

    return {
      sku,
      name,
      today: baseDateStr,
      horizonDays,
      delayDays,
      daily: round(daily),
      stock: round(stock),
      committed: round(committed),
      available,
      lead: round(lead),
      safety: round(safety),
      review: round(review),
      pack: round(pack),
      moq: round(moq),
      expediteCostPerUnit: round(expediteCostPerUnit),
      safetyUnits,
      reorderUnits,
      targetUnits,
      totalInbound,
      inboundInWindow,
      position,
      coverage,
      batches: scheduledBatches,
      days,
      stockoutIntervals,
      firstStockoutDay,
      firstStockoutDate,
      daysToFirstStockout: firstStockoutDay,
      stockoutDays,
      belowSafetyDays,
      totalGap,
      urgentQty,
      urgentCartons,
      standardSuggestion,
      expediteCost,
      minOnHand,
      maxOnHand,
      safetyCompliant,
    };
  }
  function compareDelayScenarios(skuRow, options = {}) {
    const horizonDays = options.horizonDays ?? 60;
    const delayDays = Math.max(0, Math.round(num(options.delayDays ?? 7, "延迟天数", 0, 180)));
    const today = options.today;
    const normal = simulateBatchTimeline(skuRow, { today, horizonDays, delayDays: 0 });
    const delayed = delayDays === 0
      ? normal
      : simulateBatchTimeline(skuRow, { today, horizonDays, delayDays });

    let riskBucket, tone;
    if (normal.daily === 0) {
      riskBucket = "健康";
      tone = "healthy";
    } else if (normal.stockoutDays > 0) {
      riskBucket = "即将断货";
      tone = "loss";
    } else if (delayed.stockoutDays > 0) {
      riskBucket = "延迟断货";
      tone = "thin";
    } else {
      riskBucket = "健康";
      tone = "healthy";
    }

    const newlyBrokenByDelay = normal.stockoutDays === 0 && delayed.stockoutDays > 0;
    const extraStockoutDays = delayed.stockoutDays - normal.stockoutDays;
    const extraGap = round(delayed.totalGap - normal.totalGap);
    const extraUrgentQty = round(delayed.urgentQty - normal.urgentQty);
    const extraExpediteCost = round(delayed.expediteCost - normal.expediteCost);

    return {
      sku: normal.sku,
      name: normal.name,
      riskBucket,
      tone,
      newlyBrokenByDelay,
      extraStockoutDays,
      extraGap,
      extraUrgentQty,
      extraExpediteCost,
      normal,
      delayed,
    };
  }
  const V2_BUCKET_ORDER = ["即将断货", "延迟断货", "健康"];
  function analyzePortfolio(skuList, options = {}) {
    const list = (skuList || []).map((row) => compareDelayScenarios(row, options));
    const horizonDays = Math.round(num(options.horizonDays ?? 60, "推演天数", 1, 365));
    const delayDays = Math.max(0, Math.round(num(options.delayDays ?? 7, "延迟天数", 0, 180)));
    const baseDate = resolveDate(options.today);
    const baseDateStr = dateString(baseDate);

    const sorted = list.slice().sort((a, b) => {
      const ra = V2_BUCKET_ORDER.indexOf(a.riskBucket);
      const rb = V2_BUCKET_ORDER.indexOf(b.riskBucket);
      if (ra !== rb) return ra - rb;
      const da = a.normal.firstStockoutDay === null ? 9999 : a.normal.firstStockoutDay;
      const db = b.normal.firstStockoutDay === null ? 9999 : b.normal.firstStockoutDay;
      if (da !== db) return da - db;
      return b.delayed.totalGap - a.delayed.totalGap;
    });

    let nearestStockoutDays = null;
    let nearestStockoutSku = "";
    let nearestStockoutName = "";
    let nearestStockoutDate = "";
    let delayedNearestStockoutDays = null;
    let totalNormalGap = 0;
    let totalDelayedGap = 0;
    let totalNormalUrgentQty = 0;
    let totalNormalUrgentCartons = 0;
    let totalDelayedUrgentQty = 0;
    let totalDelayedUrgentCartons = 0;
    let totalNormalExpediteCost = 0;
    let totalDelayedExpediteCost = 0;
    let urgentSkuCount = 0;
    let delayBrokenCount = 0;
    let newlyBrokenCount = 0;
    let activeSkuCount = 0;
    let safetyCompliantCount = 0;
    let totalSafetyUnits = 0;
    let totalNormalStockoutDays = 0;
    let totalDelayedStockoutDays = 0;

    for (const item of sorted) {
      if (item.normal.daily > 0) {
        activeSkuCount++;
        if (item.normal.safetyCompliant) safetyCompliantCount++;
      }
      totalSafetyUnits = round(totalSafetyUnits + item.normal.safetyUnits);
      totalNormalGap = round(totalNormalGap + item.normal.totalGap);
      totalDelayedGap = round(totalDelayedGap + item.delayed.totalGap);
      totalNormalUrgentQty = round(totalNormalUrgentQty + item.normal.urgentQty);
      totalNormalUrgentCartons += item.normal.urgentCartons;
      totalDelayedUrgentQty = round(totalDelayedUrgentQty + item.delayed.urgentQty);
      totalDelayedUrgentCartons += item.delayed.urgentCartons;
      totalNormalExpediteCost = round(totalNormalExpediteCost + item.normal.expediteCost);
      totalDelayedExpediteCost = round(totalDelayedExpediteCost + item.delayed.expediteCost);
      totalNormalStockoutDays += item.normal.stockoutDays;
      totalDelayedStockoutDays += item.delayed.stockoutDays;

      if (item.normal.stockoutDays > 0) {
        urgentSkuCount++;
        if (nearestStockoutDays === null || item.normal.firstStockoutDay < nearestStockoutDays) {
          nearestStockoutDays = item.normal.firstStockoutDay;
          nearestStockoutSku = item.sku;
          nearestStockoutName = item.name;
          nearestStockoutDate = item.normal.firstStockoutDate;
        }
      }
      if (item.delayed.stockoutDays > 0) {
        delayBrokenCount++;
        if (delayedNearestStockoutDays === null || item.delayed.firstStockoutDay < delayedNearestStockoutDays) {
          delayedNearestStockoutDays = item.delayed.firstStockoutDay;
        }
      }
      if (item.newlyBrokenByDelay) newlyBrokenCount++;
    }

    // 汇总逐日曲线（同时保留单品缺口防遮蔽计数）
    const aggregateDays = [];
    for (let d = 0; d < horizonDays; d++) {
      const date = dateString(baseDate, d);
      let normalOnHand = 0, delayedOnHand = 0;
      let normalDailyGap = 0, delayedDailyGap = 0;
      let normalCumGap = 0, delayedCumGap = 0;
      let normalArrivalQty = 0, delayedArrivalQty = 0;
      let normalStockoutSkus = 0, delayedStockoutSkus = 0;
      const normalArrivals = [], delayedArrivals = [];
      for (const item of sorted) {
        const nd = item.normal.days[d];
        const dd = item.delayed.days[d];
        normalOnHand += nd.onHand;
        delayedOnHand += dd.onHand;
        normalDailyGap += nd.dailyGap;
        delayedDailyGap += dd.dailyGap;
        normalCumGap += nd.cumulativeGap;
        delayedCumGap += dd.cumulativeGap;
        normalArrivalQty += nd.arrivalQty;
        delayedArrivalQty += dd.arrivalQty;
        if (nd.isStockout) normalStockoutSkus++;
        if (dd.isStockout) delayedStockoutSkus++;
        for (const a of nd.arrivals) normalArrivals.push({ ...a, sku: item.sku });
        for (const a of dd.arrivals) delayedArrivals.push({ ...a, sku: item.sku });
      }
      aggregateDays.push({
        day: d,
        date,
        normalOnHand: round(normalOnHand),
        delayedOnHand: round(delayedOnHand),
        normalDailyGap: round(normalDailyGap),
        delayedDailyGap: round(delayedDailyGap),
        normalCumGap: round(normalCumGap),
        delayedCumGap: round(delayedCumGap),
        normalArrivalQty: round(normalArrivalQty),
        delayedArrivalQty: round(delayedArrivalQty),
        normalArrivals,
        delayedArrivals,
        normalStockoutSkus,
        delayedStockoutSkus,
        isStockout: normalStockoutSkus > 0,
        delayedStockout: delayedStockoutSkus > 0,
      });
    }

    const safetyRate = activeSkuCount ? Math.round((safetyCompliantCount / activeSkuCount) * 100) : 100;

    return {
      today: baseDateStr,
      horizonDays,
      delayDays,
      items: sorted,
      summary: {
        skuCount: sorted.length,
        activeSkuCount,
        safetyCompliantCount,
        safetyRate,
        nearestStockoutDays,
        nearestStockoutSku,
        nearestStockoutName,
        nearestStockoutDate,
        delayedNearestStockoutDays,
        totalNormalGap,
        totalDelayedGap,
        extraDelayGap: round(totalDelayedGap - totalNormalGap),
        totalNormalUrgentQty,
        totalNormalUrgentCartons,
        totalDelayedUrgentQty,
        totalDelayedUrgentCartons,
        totalNormalExpediteCost,
        totalDelayedExpediteCost,
        extraExpediteCost: round(totalDelayedExpediteCost - totalNormalExpediteCost),
        urgentSkuCount,
        delayBrokenCount,
        newlyBrokenCount,
        totalNormalStockoutDays,
        totalDelayedStockoutDays,
        totalSafetyUnits,
        buckets: {
          all: sorted.length,
          即将断货: sorted.filter((x) => x.riskBucket === "即将断货").length,
          延迟断货: sorted.filter((x) => x.riskBucket === "延迟断货").length,
          健康: sorted.filter((x) => x.riskBucket === "健康").length,
        },
      },
      aggregateDays,
    };
  }
  function formatExpediteOrder(analyzedItems, options = {}) {
    const useDelayed = options.includeDelayRisk !== false;
    const list = (analyzedItems || []).filter((item) => {
      if (!item || !item.normal) return false;
      if (item.normal.stockoutDays > 0) return true;
      if (useDelayed && item.delayed && item.delayed.stockoutDays > 0) return true;
      return false;
    });
    if (!list.length) return "";
    const delayDays = list[0].delayed ? list[0].delayed.delayDays : 0;
    const horizon = list[0].normal.horizonDays;
    const title = options.title || "供应商催货与加急采购单";
    const lines = [
      `${title}（推演窗口 ${horizon} 天｜延迟压力 +${delayDays} 天｜共 ${list.length} 款）`,
      "--------------------------------------------------",
    ];
    list.forEach((item, idx) => {
      const n = item.normal;
      const d = item.delayed || n;
      const label = item.name ? `${item.sku}（${item.name}）` : item.sku;
      const nextBatch = n.batches.find((b) => b.effectiveOffset >= 0);
      const batchNote = nextBatch
        ? `最近在途 ${nextBatch.id}（${nextBatch.eta} 到 ${nextBatch.qty} 件/${nextBatch.mode}）`
        : "暂无在途批次";
      const recQty = n.urgentQty > 0 ? n.urgentQty : d.urgentQty;
      const recCartons = n.urgentQty > 0 ? n.urgentCartons : d.urgentCartons;
      const tag = n.stockoutDays > 0 ? "【立即加急】" : `【延迟+${delayDays}天预警】`;
      const firstDate = n.firstStockoutDate || d.firstStockoutDate || "—";
      lines.push(
        `${idx + 1}. ${tag} ${label}｜首个缺货日 ${firstDate}｜正常断货 ${n.stockoutDays} 天（缺 ${n.totalGap} 件）/ 延迟断货 ${d.stockoutDays} 天（缺 ${d.totalGap} 件）｜建议加急 ${recQty} 件（${recCartons} 箱，按 MOQ ${n.moq}/箱规 ${n.pack} 取整）｜${batchNote}`,
      );
    });
    return lines.join("\n");
  }
  function serializeInventorySnapshot(state) {
    if (!state || !Array.isArray(state.skus)) throw Error("缺少可保存的商品数据");
    const payload = {
      schema: "pandao-inventory-snapshot",
      version: 2,
      savedAt: state.savedAt || new Date().toISOString(),
      settings: {
        horizonDays: Math.round(num(state.horizonDays ?? 60, "推演天数", 1, 365)),
        delayDays: Math.round(num(state.delayDays ?? 7, "延迟天数", 0, 180)),
        activeSku: String(state.activeSku || ""),
        today: state.today ? dateString(resolveDate(state.today)) : dateString(new Date()),
      },
      skus: state.skus.map((s) => ({
        sku: String(s.sku || "").trim(),
        name: String(s.name || "").trim(),
        daily: num(s.daily, "日均销量", 0),
        stock: num(s.stock, "现有库存", 0),
        committed: num(s.committed ?? 0, "已占用库存", 0),
        lead: num(s.lead, "采购周期", 0),
        safety: num(s.safety, "安全库存天数", 0),
        review: num(s.review ?? 7, "补货间隔", 0),
        pack: num(s.pack ?? 1, "包装数量", 0.000001),
        moq: num(s.moq ?? 0, "起订量", 0),
        expediteCostPerUnit: num(s.expediteCostPerUnit ?? 0, "加急单件成本", 0),
        batches: (s.batches || []).map((b, i) => normalizeBatch(b, i, resolveDate(state.today))),
      })),
    };
    return JSON.stringify(payload, null, 2);
  }
  function parseInventorySnapshot(rawText) {
    let data;
    try {
      data = typeof rawText === "string" ? JSON.parse(rawText) : rawText;
    } catch (e) {
      throw Error("参数文件不是有效的 JSON 格式");
    }
    if (!data || data.schema !== "pandao-inventory-snapshot" || !Array.isArray(data.skus) || !data.skus.length) {
      throw Error("参数文件格式不匹配，请选择本工具保存的 JSON 参数文件");
    }
    const baseDateStr = data.settings && data.settings.today
      ? dateString(resolveDate(data.settings.today))
      : dateString(new Date());
    const baseDate = resolveDate(baseDateStr);
    const skus = data.skus.map((s) => {
      const sku = String(s.sku || "").trim();
      if (!sku) throw Error("参数文件中存在空的商品编号");
      return {
        sku,
        name: String(s.name || "").trim(),
        daily: num(s.daily, "日均销量", 0),
        stock: num(s.stock, "现有库存", 0),
        committed: num(s.committed ?? 0, "已占用库存", 0),
        lead: num(s.lead, "采购周期", 0),
        safety: num(s.safety, "安全库存天数", 0),
        review: num(s.review ?? 7, "补货间隔", 0),
        pack: num(s.pack ?? 1, "包装数量", 0.000001),
        moq: num(s.moq ?? 0, "起订量", 0),
        expediteCostPerUnit: num(s.expediteCostPerUnit ?? 0, "加急单件成本", 0),
        batches: Array.isArray(s.batches)
          ? s.batches.map((b, i) => normalizeBatch(b, i, baseDate))
          : [],
      };
    });
    const horizonDays = data.settings && data.settings.horizonDays !== undefined
      ? Math.round(num(data.settings.horizonDays, "推演天数", 1, 365))
      : 60;
    const delayDays = data.settings && data.settings.delayDays !== undefined
      ? Math.round(num(data.settings.delayDays, "延迟天数", 0, 180))
      : 7;
    const activeSku = data.settings && data.settings.activeSku ? String(data.settings.activeSku) : skus[0].sku;
    return {
      savedAt: data.savedAt || "",
      today: baseDateStr,
      horizonDays,
      delayDays,
      activeSku,
      skus,
    };
  }
  function normalize(value, fold = true) {
    const s = String(value ?? "")
      .normalize("NFKC")
      .trim();
    return fold ? s.toLocaleLowerCase() : s;
  }
  const CURRENCY_SYMBOLS = /[₩$¥￥€£₹₽₺₴₦฿₫₱₲₵₸원]/g;
  const CURRENCY_CODES =
    /^(?:KRW|USD|CNY|RMB|EUR|JPY|GBP|HKD|SGD|TWD|AUD|CAD)(?=[-+(\d])/i;
  const CURRENCY_CODES_TAIL =
    /(?:KRW|USD|CNY|RMB|EUR|JPY|GBP|HKD|SGD|TWD|AUD|CAD)$/i;
  // v1.1.0: 默认保持旧行为（只去千分位）；stripCurrency 时额外识别币种符号与会计括号。
  function parseAmount(value, options = {}) {
    const strip = !!(options && options.stripCurrency === true);
    if (typeof value === "number")
      return Number.isFinite(value) ? value : null;
    if (value === null || value === undefined) return null;
    let text = String(value).normalize("NFKC").trim();
    if (!text) return null;
    if (!strip) {
      const plain = Number(text.replace(/,/g, ""));
      return Number.isFinite(plain) ? plain : null;
    }
    let negative = false;
    const paren = /^\(([\s\S]*)\)$/.exec(text);
    if (paren) {
      negative = true;
      text = paren[1].trim();
    }
    text = text.replace(/[\s\u00a0\u202f\u2007]/g, "");
    text = text.replace(CURRENCY_SYMBOLS, "");
    text = text.replace(CURRENCY_CODES, "");
    text = text.replace(CURRENCY_CODES_TAIL, "");
    if (/-$/.test(text) && /\d/.test(text.slice(0, -1))) {
      negative = !negative;
      text = text.slice(0, -1);
    }
    const cleaned = text.replace(/,/g, "");
    if (!cleaned || !/\d/.test(cleaned) || /[^\d.+\-eE]/.test(cleaned))
      return null;
    const parsed = Number(cleaned);
    if (!Number.isFinite(parsed)) return null;
    return negative ? -Math.abs(parsed) : parsed;
  }
  const AMOUNT_HEADER_STRONG =
    /(金额|到账|实收|应收|应付|结算|收款|付款|合计|总计|amount|total|settlement|payment|paid|value|금액|정산|결제|입금|출금|매출|합계)/i;
  const AMOUNT_HEADER_WEAK =
    /(单价|价格|售价|费用|运费|price|fee|cost|단가|가격|요금|운임)/i;
  function detectAmountHeader(headers) {
    const list = (headers || []).map((name) => String(name ?? ""));
    return (
      list.find((name) => AMOUNT_HEADER_STRONG.test(name)) ||
      list.find((name) => AMOUNT_HEADER_WEAK.test(name)) ||
      ""
    );
  }
  const OK_STATUS = ["一致", "匹配成功"];
  function isException(result) {
    return !!result && !OK_STATUS.includes(result.status);
  }
  function exceptionResults(results) {
    return (results || []).filter(isException);
  }
  function exportRows(results, options = {}) {
    const list = options.exceptionsOnly
      ? exceptionResults(results)
      : (results || []).slice();
    return list.map((r) => ({
      匹配值: r.key,
      结果: r.status,
      左表行数: r.leftCount,
      右表行数: r.rightCount,
      左表金额: r.leftAmount,
      右表金额: r.rightAmount,
      差额: r.difference,
    }));
  }
  function reconcileSummary(results) {
    const list = results || [];
    const total = list.length;
    const ok = list.filter((r) => OK_STATUS.includes(r.status)).length;
    let sumLeft = 0,
      sumRight = 0,
      absDiff = 0,
      amountGroups = 0,
      invalidAmounts = 0;
    const counts = {};
    for (const r of list) {
      counts[r.status] = (counts[r.status] || 0) + 1;
      const la = typeof r.leftAmount === "number" ? r.leftAmount : null;
      const ra = typeof r.rightAmount === "number" ? r.rightAmount : null;
      if (la !== null) sumLeft += la;
      if (ra !== null) sumRight += ra;
      if (la !== null && ra !== null) amountGroups++;
      if (typeof r.difference === "number") absDiff += Math.abs(r.difference);
      if (r.status === "金额无效") invalidAmounts++;
    }
    return {
      total,
      ok,
      exceptions: total - ok,
      sumLeft: round(sumLeft),
      sumRight: round(sumRight),
      netDiff: round(sumLeft - sumRight),
      absDiff: round(absDiff),
      matchRate: total ? round((ok / total) * 100) : 0,
      amountGroups,
      invalidAmounts,
      counts,
    };
  }
  function reconcile(left, right, config) {
    if (!config.keys || !config.keys.length)
      throw Error("请选择至少一个匹配列");
    const tolerance = num(config.tolerance, "允许差额", 0);
    const folds = config.ignoreCase !== false;
    const stripCurrency = config.stripCurrency === true;
    const aggregate = config.aggregateDuplicates === true;
    const parse = (value) => parseAmount(value, { stripCurrency });
    const sumAmounts = (rows, column) => {
      let total = 0;
      for (const row of rows) {
        const value = parse(row[column]);
        if (value === null) return null;
        total += value;
      }
      return total;
    };
    const maps = [new Map(), new Map()],
      invalid = [];
    [left, right].forEach((rows, side) =>
      rows.forEach((r, index) => {
        const parts = config.keys.map((k) => normalize(r[k[side]], folds));
        if (parts.some((v) => !v)) {
          invalid.push({
            key: "第" + (index + 2) + "行",
            status: "缺少匹配值",
            leftCount: side === 0 ? 1 : 0,
            rightCount: side === 1 ? 1 : 0,
            leftAmount: side === 0 ? r[config.leftAmount] : "",
            rightAmount: side === 1 ? r[config.rightAmount] : "",
            difference: "",
            left: side === 0 ? r : null,
            right: side === 1 ? r : null,
          });
          return;
        }
        const key = JSON.stringify(parts);
        if (!maps[side].has(key)) maps[side].set(key, []);
        maps[side].get(key).push(r);
      }),
    );
    const results = [...invalid];
    for (const key of new Set([...maps[0].keys(), ...maps[1].keys()])) {
      const a = maps[0].get(key) || [],
        b = maps[1].get(key) || [];
      let status,
        difference = "",
        la = "",
        ra = "";
      const duplicated = a.length > 1 || b.length > 1;
      if (duplicated && !aggregate) status = "匹配值重复";
      else if (!a.length) status = "仅右表存在";
      else if (!b.length) status = "仅左表存在";
      else if (config.leftAmount && config.rightAmount) {
        const rawLeft = aggregate
          ? a.map((row) => row[config.leftAmount]).join(" + ")
          : a[0][config.leftAmount];
        const rawRight = aggregate
          ? b.map((row) => row[config.rightAmount]).join(" + ")
          : b[0][config.rightAmount];
        const leftValue = aggregate
          ? sumAmounts(a, config.leftAmount)
          : parse(a[0][config.leftAmount]);
        const rightValue = aggregate
          ? sumAmounts(b, config.rightAmount)
          : parse(b[0][config.rightAmount]);
        if (leftValue === null || rightValue === null) {
          status = "金额无效";
          la = rawLeft;
          ra = rawRight;
        } else {
          try {
            la = leftValue;
            ra = rightValue;
            difference = round(la - ra);
            status =
              Math.abs(la - ra) <= tolerance + 1e-9 ? "一致" : "金额不同";
          } catch (e) {
            status = "金额无效";
            la = rawLeft;
            ra = rawRight;
            difference = "";
          }
        }
      } else status = "匹配成功";
      results.push({
        key: JSON.parse(key).join(" / "),
        status,
        leftCount: a.length,
        rightCount: b.length,
        leftAmount: la,
        rightAmount: ra,
        difference,
        left: a.length === 1 ? a[0] : null,
        right: b.length === 1 ? b[0] : null,
      });
    }
    return results;
  }
  function cleanRows(rows) {
    const seen = new Set(),
      result = [];
    let duplicates = 0;
    for (const row of rows) {
      const clean = Object.fromEntries(
        Object.entries(row).map(([k, v]) => [
          k,
          typeof v === "string" ? v.normalize("NFKC").trim() : v,
        ]),
      );
      const signature = JSON.stringify(clean);
      if (seen.has(signature)) {
        duplicates++;
        continue;
      }
      seen.add(signature);
      result.push(clean);
    }
    return { rows: result, duplicates };
  }
  function dateString(date, offsetDays = 0) {
    if (offsetDays) {
      date = new Date(date.getTime());
      date.setDate(date.getDate() + offsetDays);
    }
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
  }
  function dateIn(text, base) {
    const valid = (s) => {
      const d = new Date(s + "T12:00:00");
      return Number.isNaN(d.getTime()) || dateString(d) !== s ? "" : s;
    };
    let m = text.match(/(20\d{2})[年\/.\-](\d{1,2})[月\/.\-](\d{1,2})日?/);
    if (m)
      return valid(`${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`);
    const d = new Date(base + "T12:00:00");
    if (Number.isNaN(d.getTime())) throw Error("请选择有效会议日期");
    m = text.match(/(\d{1,2})月(\d{1,2})日/);
    if (m) {
      // Compare calendar days without daylight saving adjustments.
      const year = d.getFullYear();
      const meeting = Date.UTC(year, d.getMonth(), d.getDate());
      const candidate = Date.UTC(year, Number(m[1]) - 1, Number(m[2]));
      const dueYear = meeting - candidate > 180 * 86400000 ? year + 1 : year;
      return valid(
        String(dueYear) + "-" + m[1].padStart(2, "0") + "-" + m[2].padStart(2, "0"),
      );
    }
    if (/后天|明天|今天/.test(text)) {
      d.setDate(
        d.getDate() + (/后天/.test(text) ? 2 : /明天/.test(text) ? 1 : 0),
      );
      return dateString(d);
    }
    m = text.match(/(本周|这周|下周|周|星期)([一二三四五六日天])/);
    if (m) {
      const target = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 0, 天: 0 }[
          m[2]
        ],
        current = d.getDay(),
        monday = (current + 6) % 7,
        targetMonday = (target + 6) % 7;
      let delta = targetMonday - monday;
      if (m[1] === "下周") delta += 7;
      else if ((m[1] === "周" || m[1] === "星期") && delta < 0) delta += 7;
      d.setDate(d.getDate() + delta);
      return dateString(d);
    }
    return "";
  }
  function tasks(text, base) {
    if (!String(text).trim()) throw Error("请粘贴会议内容");
    const out = [];
    const lines = String(text)
      .replace(/\r/g, "")
      .split(/\n|[；;]/)
      .map((x) => x.trim())
      .filter(Boolean);
    for (const [index, line] of lines.entries()) {
      if (
        /^(?:(?:本次|此次|这次)?讨论|(?:会议|话题|主题|议题)(?:内容|主题)?)/.test(
          line,
        ) &&
        !/负责|待办|需要|请|安排|TODO|行动项/i.test(line)
      )
        continue;
      if (
        !/负责|待办|需要|请|安排|跟进|提交|完成|确认|处理|制作|检查|整理|采购|联系|更新|TODO|行动项/i.test(
          line,
        )
      )
        continue;
      if (/^(已经|已)(完成|处理)|^(没有|无需|不需要)(任务|处理)/.test(line))
        continue;
      const ownerMatch =
        line.match(/负责人[：:]\s*([^，,。；;\s]+)/) ||
        line.match(/(?:^|[，,。\s])@([\p{L}\p{N}_-]+)/u) ||
        line.match(/(?:^|[：:，,\s])(?:由|请)?([\p{L}]{2,12})负责/u);
      let owner = ownerMatch ? ownerMatch[1] : "";
      if (/^(需要|请|我们|大家|本周|下周|今天|明天)$/.test(owner)) owner = "";
      const deadlineText = (line.match(
        /20\d{2}[年\/.\-]\d{1,2}[月\/.\-]\d{1,2}日?|\d{1,2}月\d{1,2}日|(?:本周|这周|下周|周|星期)[一二三四五六日天]|后天|明天|今天/,
      ) || [""])[0];
      out.push({
        id: out.length + 1,
        task: line.replace(/^[-*\d、.)\s]+/, ""),
        owner,
        due: dateIn(line, base),
        deadlineText,
        status: "待处理",
        source: line,
        line: index + 1,
      });
    }
    return out;
  }
  // v1.1.0: 韩文助词剥离 + 英文复数/词形回退，提升召回且保持旧检索结果兼容。
  const KO_SUFFIXES = [
    "에서는",
    "에게서",
    "으로는",
    "이라고",
    "라고서",
    "했습니다",
    "합니다",
    "습니다",
    "입니다",
    "됩니다",
    "해요",
    "해서",
    "하며",
    "하고",
    "하지만",
    "까지",
    "부터",
    "에게",
    "한테",
    "에서",
    "으로",
    "처럼",
    "보다",
    "마다",
    "밖에",
    "조차",
    "마저",
    "만큼",
    "이나",
    "거나",
    "라도",
    "든지",
    "이랑",
    "라고",
    "은",
    "는",
    "이",
    "가",
    "을",
    "를",
    "의",
    "에",
    "로",
    "과",
    "와",
    "도",
    "만",
    "랑",
    "서",
  ].sort((a, b) => b.length - a.length);
  function koreanStems(word) {
    const out = [];
    if (word.length < 3) return out;
    for (const suffix of KO_SUFFIXES) {
      if (word.length - suffix.length >= 2 && word.endsWith(suffix)) {
        out.push(word.slice(0, word.length - suffix.length));
        break;
      }
    }
    if (!out.length) out.push(word.slice(0, 2));
    return out.filter((stem) => stem && stem !== word);
  }
  function englishStems(word) {
    const out = [];
    if (word.length <= 3) return out;
    if (word.endsWith("ies")) out.push(word.slice(0, -3) + "y");
    if (word.endsWith("es")) out.push(word.slice(0, -2));
    if (word.endsWith("s") && !word.endsWith("ss")) out.push(word.slice(0, -1));
    if (word.endsWith("ing")) {
      const base = word.slice(0, -3);
      out.push(base);
      if (base.length > 2 && base[base.length - 1] === base[base.length - 2])
        out.push(base.slice(0, -1));
      out.push(base + "e");
    }
    if (word.endsWith("ed")) {
      const base = word.slice(0, -2);
      out.push(base);
      if (base.length > 2 && base[base.length - 1] === base[base.length - 2])
        out.push(base.slice(0, -1));
    }
    return out.filter((stem) => stem.length >= 3 && stem !== word);
  }
  function expandTerm(token) {
    if (/^[\uac00-\ud7af]+$/.test(token))
      return [token, ...koreanStems(token)];
    if (/^[a-z0-9]+$/.test(token))
      return [token, ...englishStems(token)];
    return [token];
  }
  function tokenize(text) {
    const norm = String(text).normalize("NFKC").toLocaleLowerCase();
    const words =
      norm.match(/[a-z0-9]+|[\uac00-\ud7af]{2,}|[\u4e00-\u9fff]+/g) || [];
    const tokens = [];
    for (const word of words) {
      if (/^[\u4e00-\u9fff]+$/.test(word)) {
        if (word.length === 1) tokens.push(word);
        else
          for (let i = 0; i < word.length - 1; i++)
            tokens.push(word.slice(i, i + 2));
      } else if (/^[\uac00-\ud7af]+$/.test(word)) {
        tokens.push(word);
        for (const stem of koreanStems(word)) tokens.push(stem);
      } else {
        tokens.push(word);
        for (const stem of englishStems(word)) tokens.push(stem);
      }
    }
    return tokens;
  }
  function chunks(documents) {
    const result = [];
    for (const doc of documents) {
      const lines = String(doc.text).replace(/\r/g, "").split("\n");
      let text = "",
        start = 1,
        endLine = 1;
      const flush = () => {
        if (text.trim())
          result.push({
            name: doc.name,
            start,
            end: Math.max(start, endLine),
            text: text.trim(),
            tokens: tokenize(text),
          });
        text = "";
      };
      for (let i = 0; i < lines.length; i++) {
        const fragments = lines[i].match(/[\s\S]{1,1000}/g) || [""];
        for (const fragment of fragments) {
          if (text.length + fragment.length > 1100 && text) flush();
          if (!text) start = i + 1;
          endLine = i + 1;
          text += fragment + "\n";
        }
        if (!lines[i].trim() && text.length > 180) flush();
      }
      flush();
    }
    return result;
  }
  function search(documents, query, limit = 10) {
    const terms = [...new Set(tokenize(query))];
    if (!terms.length) throw Error("请输入至少一个文字或数字关键词");
    const corpus = chunks(documents);
    if (!corpus.length) return [];
    const variants = terms.map((term) => expandTerm(term));
    const sets = corpus.map((chunk) => new Set(chunk.tokens));
    const average =
      corpus.reduce((s, c) => s + c.tokens.length, 0) / corpus.length || 1;
    const frequency = new Map(
      terms.map((term, index) => [
        term,
        sets.filter((set) => variants[index].some((v) => set.has(v))).length,
      ]),
    );
    const phrase = normalize(query);
    return corpus
      .map((c) => {
        let score = 0,
          matched = 0;
        const counts = new Map();
        for (const t of c.tokens) counts.set(t, (counts.get(t) || 0) + 1);
        for (const [index, term] of terms.entries()) {
          let count = 0;
          for (const variant of variants[index])
            count = Math.max(count, counts.get(variant) || 0);
          if (count) {
            matched++;
            const df = frequency.get(term);
            const idf = Math.log(1 + (corpus.length - df + 0.5) / (df + 0.5));
            score +=
              (idf * count * 2.2) /
              (count + 1.2 * (0.25 + (0.75 * c.tokens.length) / average));
          }
        }
        if (phrase && normalize(c.text).includes(phrase)) score += 2;
        return { ...c, score, matched };
      })
      .filter((c) => c.score > 0)
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
      .slice(0, limit);
  }
  function searchSummary(results, documents = []) {
    const list = results || [];
    const files = new Map();
    for (const result of list)
      files.set(result.name, (files.get(result.name) || 0) + 1);
    const distribution = [...files.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    const totalFiles = Array.isArray(documents)
      ? documents.length
      : distribution.length;
    return {
      hits: list.length,
      matchedFiles: distribution.length,
      totalFiles,
      files: distribution,
      coverage: totalFiles ? round((distribution.length / totalFiles) * 100) : 0,
    };
  }
  function formatCitation(result, withCitation = true) {
    const text = String(result && result.text !== undefined ? result.text : "");
    if (!withCitation) return text;
    const name = result && result.name ? String(result.name) : "";
    const start = result && result.start !== undefined ? result.start : "";
    const end = result && result.end !== undefined ? result.end : "";
    return text + "\n—— " + name + " 第" + start + "至" + end + "行";
  }
  return {
    num,
    round,
    profit,
    quote,
    inventory,
    inventoryAnalysis,
    riskRank,
    sortByRisk,
    formatPurchaseOrder,
    diffDays,
    roundToPackMoq,
    parseBatchText,
    formatBatchText,
    simulateBatchTimeline,
    compareDelayScenarios,
    analyzePortfolio,
    formatExpediteOrder,
    serializeInventorySnapshot,
    parseInventorySnapshot,
    normalize,
    parseAmount,
    detectAmountHeader,
    reconcile,
    reconcileSummary,
    isException,
    exceptionResults,
    exportRows,
    cleanRows,
    dateString,
    dateIn,
    tasks,
    tokenize,
    chunks,
    search,
    searchSummary,
    formatCitation,
  };
});

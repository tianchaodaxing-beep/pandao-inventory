const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const B = require("../core.js");

test("分批到货逐日扣减：迟到的大批货绝不抹平此前断货缺口", () => {
  const row = {
    sku: "TRV-CASE-01",
    name: "旅行收纳包",
    daily: 10,
    stock: 50,
    committed: 0,
    lead: 14,
    safety: 7,
    review: 7,
    pack: 12,
    moq: 24,
    expediteCostPerUnit: 12,
    batches: [{ id: "PO-LATE-01", eta: "2027-01-09", qty: 200, mode: "海运" }],
  };
  const sim = B.simulateBatchTimeline(row, { today: "2026-12-30", horizonDays: 30, delayDays: 0 });
  // Day 0..4 (12-30..01-03) 消耗 50 -> 余 0；Day 5..9 (01-04..01-08) 连续 5 天断货，每天缺 10 共 50 件
  // Day 10 (01-09) 到货 200，卖出 10 余 190，此后直到 Day 29 (01-28) 刚好余 0
  assert.equal(sim.firstStockoutDate, "2027-01-04");
  assert.equal(sim.daysToFirstStockout, 5);
  assert.equal(sim.stockoutDays, 5);
  assert.equal(sim.totalGap, 50);
  assert.equal(sim.days[9].cumulativeGap, 50);
  assert.equal(sim.days[10].arrivalQty, 200);
  assert.equal(sim.days[10].onHand, 190);
  assert.equal(sim.days[10].cumulativeGap, 50);
  assert.equal(sim.days[29].cumulativeGap, 50);
  // MOQ=24, pack=12 -> 50 向上取整到 60 件（5箱）
  assert.equal(sim.urgentQty, 60);
  assert.equal(sim.urgentCartons, 5);
  assert.equal(sim.expediteCost, 720);
  assert.equal(sim.stockoutIntervals.length, 1);
  assert.equal(sim.stockoutIntervals[0].startDate, "2027-01-04");
  assert.equal(sim.stockoutIntervals[0].endDate, "2027-01-08");
});

test("多批分批到货与两段断货区间真实累计", () => {
  const row = {
    sku: "MULTI-01",
    daily: 10,
    stock: 20,
    committed: 0,
    lead: 14,
    safety: 5,
    review: 7,
    pack: 10,
    moq: 20,
    batches: [
      { id: "B1", eta: "2027-01-03", qty: 30, mode: "空运" }, // Day 4 到货 30（Day 2,3 断 2 天缺 20）
      { id: "B2", eta: "2027-01-09", qty: 200, mode: "海运" }, // Day 10 到货 200（Day 4,5,6 卖完 30，Day 7,8,9 断 3 天缺 30）
    ],
  };
  const sim = B.simulateBatchTimeline(row, { today: "2026-12-30", horizonDays: 20, delayDays: 0 });
  assert.equal(sim.firstStockoutDate, "2027-01-01");
  assert.equal(sim.stockoutDays, 5);
  assert.equal(sim.totalGap, 50);
  assert.equal(sim.stockoutIntervals.length, 2);
  assert.equal(sim.urgentQty, 50);
  assert.equal(sim.urgentCartons, 5);
});

test("延迟情景对照：正常不断货但延迟后触发新增断货与加急成本增量", () => {
  const cup = {
    sku: "CUP-316-02",
    name: "316 真空保温杯",
    daily: 15,
    stock: 275,
    committed: 15,
    lead: 18,
    safety: 5,
    review: 14,
    pack: 20,
    moq: 100,
    expediteCostPerUnit: 15,
    batches: [
      { id: "PO-B1", eta: "2027-01-11", qty: 300, mode: "海运" }, // +12天
      { id: "PO-B2", eta: "2027-01-31", qty: 360, mode: "海运" }, // +32天
      { id: "PO-B3", eta: "2027-02-22", qty: 360, mode: "海运" }, // +54天
    ],
  };
  const cmp0 = B.compareDelayScenarios(cup, { today: "2026-12-30", horizonDays: 60, delayDays: 0 });
  assert.equal(cmp0.riskBucket, "健康");
  assert.equal(cmp0.normal.stockoutDays, 0);
  assert.equal(cmp0.normal.safetyCompliant, true);

  const cmp7 = B.compareDelayScenarios(cup, { today: "2026-12-30", horizonDays: 60, delayDays: 7 });
  assert.equal(cmp7.riskBucket, "延迟断货");
  assert.equal(cmp7.newlyBrokenByDelay, true);
  assert.equal(cmp7.normal.stockoutDays, 0);
  assert.equal(cmp7.delayed.stockoutDays, 2);
  // 可用 260，17 天卖 255 余 5；Day 17 (01-16) 缺 10，Day 18 (01-17) 缺 15 -> 累计缺 25；Day 19 (01-18) 延迟后到货 300
  assert.equal(cmp7.delayed.firstStockoutDate, "2027-01-16");
  assert.equal(cmp7.delayed.totalGap, 25);
  // MOQ=100, pack=20 -> 25 按 MOQ 向上取整为 100 件（5 箱）
  assert.equal(cmp7.delayed.urgentQty, 100);
  assert.equal(cmp7.delayed.urgentCartons, 5);
  assert.equal(cmp7.extraExpediteCost, 1500);
});

test("MOQ 与整箱向上取整边界校验", () => {
  assert.equal(B.roundToPackMoq(0, 12, 24), 0);
  assert.equal(B.roundToPackMoq(-5, 12, 24), 0);
  assert.equal(B.roundToPackMoq(10, 12, 24), 24);
  assert.equal(B.roundToPackMoq(25, 12, 24), 36);
  assert.equal(B.roundToPackMoq(130, 12, 130), 132);
  assert.equal(B.roundToPackMoq(90, 24, 48), 96);
});

test("全盘多品汇总：KPI、安全库存达标率、分类计数与防遮蔽", () => {
  const skus = [
    {
      sku: "TRV-BAG-01",
      name: "旅行收纳包",
      daily: 18,
      stock: 120,
      committed: 12,
      lead: 14,
      safety: 7,
      review: 10,
      pack: 24,
      moq: 48,
      expediteCostPerUnit: 12,
      batches: [
        { id: "A1", eta: "2027-01-10", qty: 240, mode: "海运" },
        { id: "A2", eta: "2027-01-22", qty: 360, mode: "海运" },
        { id: "A3", eta: "2027-02-11", qty: 360, mode: "海运" },
      ],
    },
    {
      sku: "STM-PRO-04",
      name: "便携蒸汽挂烫机",
      daily: 10,
      stock: 40,
      committed: 10,
      lead: 14,
      safety: 7,
      review: 14,
      pack: 12,
      moq: 24,
      expediteCostPerUnit: 22,
      batches: [
        { id: "D1", eta: "2027-01-09", qty: 260, mode: "空运" },
        { id: "D2", eta: "2027-02-02", qty: 320, mode: "海运" },
      ],
    },
    {
      sku: "CUP-316-02",
      name: "316 真空保温杯",
      daily: 15,
      stock: 275,
      committed: 15,
      lead: 18,
      safety: 5,
      review: 14,
      pack: 20,
      moq: 100,
      expediteCostPerUnit: 15,
      batches: [
        { id: "B1", eta: "2027-01-11", qty: 300, mode: "海运" },
        { id: "B2", eta: "2027-01-31", qty: 360, mode: "海运" },
        { id: "B3", eta: "2027-02-22", qty: 360, mode: "海运" },
      ],
    },
    {
      sku: "PWR-MAG-05",
      name: "磁吸无线充电宝",
      daily: 10,
      stock: 460,
      committed: 10,
      lead: 12,
      safety: 7,
      review: 14,
      pack: 20,
      moq: 60,
      expediteCostPerUnit: 14,
      batches: [
        { id: "E1", eta: "2027-01-19", qty: 260, mode: "海运" },
        { id: "E2", eta: "2027-02-14", qty: 260, mode: "海运" },
      ],
    },
  ];
  const p = B.analyzePortfolio(skus, { today: "2026-12-30", horizonDays: 60, delayDays: 7 });
  assert.equal(p.summary.nearestStockoutSku, "STM-PRO-04");
  assert.equal(p.summary.nearestStockoutDays, 3);
  assert.equal(p.summary.nearestStockoutDate, "2027-01-02");
  // TRV-BAG-01 缺 90（5天）+ STM-PRO-04 缺 70（7天）= 160 件
  assert.equal(p.summary.totalNormalGap, 160);
  // TRV-BAG-01 加急 96（4箱）+ STM-PRO-04 加急 72（6箱）= 168 件（10箱）
  assert.equal(p.summary.totalNormalUrgentQty, 168);
  assert.equal(p.summary.totalNormalUrgentCartons, 10);
  assert.equal(p.summary.buckets.即将断货, 2);
  assert.equal(p.summary.buckets.延迟断货, 1);
  assert.equal(p.summary.buckets.健康, 1);
  assert.equal(p.summary.safetyRate, 50);
  assert.equal(p.aggregateDays.length, 60);
  assert.ok(p.aggregateDays[6].normalStockoutSkus >= 2);
});

test("分批文本解析、格式化与催货单生成", () => {
  const parsed = B.parseBatchText("PO-01@2027-01-10:240(海运); PO-02@+25:300(空运)", "2026-12-30");
  assert.equal(parsed.length, 2);
  assert.deepEqual(parsed[0], { id: "PO-01", eta: "2027-01-10", qty: 240, mode: "海运" });
  assert.deepEqual(parsed[1], { id: "PO-02", eta: "2027-01-24", qty: 300, mode: "空运" });
  assert.equal(B.formatBatchText(parsed), "PO-01@2027-01-10:240(海运); PO-02@2027-01-24:300(空运)");

  const p = B.analyzePortfolio([
    { sku: "X1", name: "保温杯", daily: 10, stock: 20, committed: 0, lead: 14, safety: 7, review: 7, pack: 12, moq: 24, batches: [{ id: "PO-1", eta: "2027-01-10", qty: 100, mode: "海运" }] },
  ], { today: "2026-12-30", horizonDays: 30, delayDays: 7 });
  const po = B.formatExpediteOrder(p.items);
  assert.ok(po.includes("X1（保温杯）"));
  assert.ok(po.includes("首个缺货日 2027-01-01"));
  assert.ok(po.includes("MOQ 24/箱规 12"));
  assert.ok(!po.includes("undefined") && !po.includes("NaN"));
});

test("本地 JSON 参数保存与离线回读 100% 还原", () => {
  const origin = {
    today: "2026-12-30",
    horizonDays: 90,
    delayDays: 10,
    activeSku: "TRV-BAG-01",
    skus: [
      {
        sku: "TRV-BAG-01",
        name: "旅行收纳包",
        daily: 18,
        stock: 120,
        committed: 12,
        lead: 14,
        safety: 7,
        review: 10,
        pack: 24,
        moq: 48,
        expediteCostPerUnit: 12,
        batches: [
          { id: "PO-1", eta: "2027-01-10", qty: 240, mode: "海运" },
          { id: "PO-2", eta: "2027-01-25", qty: 360, mode: "空运" },
        ],
      },
    ],
  };
  const json = B.serializeInventorySnapshot(origin);
  const restored = B.parseInventorySnapshot(json);
  assert.equal(restored.today, "2026-12-30");
  assert.equal(restored.horizonDays, 90);
  assert.equal(restored.delayDays, 10);
  assert.equal(restored.activeSku, "TRV-BAG-01");
  assert.deepEqual(restored.skus, origin.skus);

  const p1 = B.analyzePortfolio(origin.skus, { today: origin.today, horizonDays: origin.horizonDays, delayDays: origin.delayDays });
  const p2 = B.analyzePortfolio(restored.skus, { today: restored.today, horizonDays: restored.horizonDays, delayDays: restored.delayDays });
  assert.deepEqual(p2.summary, p1.summary);

  assert.throws(() => B.parseInventorySnapshot("{not-json"));
  assert.throws(() => B.parseInventorySnapshot(JSON.stringify({ schema: "other", skus: [] })));
});

test("v2 离线纯净度与零多余备注校验", () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  const bundle = read("index.html") + read("app.js") + read("chart.js") + read("ui.js") + read("style.css");
  assert.doesNotMatch(bundle, /(?:src\s*[:=]\s*["']https?:|<link[^>]+href\s*=\s*["']https?:|url\(\s*["']?https?:|@import|fonts\.googleapis|cdn\.)/i);
  assert.doesNotMatch(bundle, /内容由\s*AI\s*生成|请仔细甄别|假设示例|不是真实截图/);
  assert.doesNotMatch(read("app.js"), /"演示数据"/);
});

(function () {
  "use strict";
  const U = Pandao,
    B = Business,
    Chart = InventoryChart;

  const todayStr = () => B.dateString(new Date());
  const offsetDate = (base, days) => B.dateString(new Date(base + "T12:00:00"), days);
  const fmtInt = (n) => new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 }).format(n);
  const fmtCost = (n) => {
    if (Math.abs(n) >= 10000) {
      return "¥" + (Math.round((n / 10000) * 100) / 100) + "万";
    }
    return "¥" + new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 0 }).format(n);
  };

  function makePresets(base) {
    return [
      {
        label: "多品分批组合",
        horizonDays: 60,
        delayDays: 7,
        skus: [
          {
            sku: "TRV-BAG-01",
            name: "旅行收纳包（6件套）",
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
              { id: "PO-2612-A1", eta: offsetDate(base, 11), qty: 240, mode: "海运" },
              { id: "PO-2701-A2", eta: offsetDate(base, 23), qty: 360, mode: "海运" },
              { id: "PO-2702-A3", eta: offsetDate(base, 43), qty: 360, mode: "海运" },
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
              { id: "PO-2612-D1", eta: offsetDate(base, 10), qty: 260, mode: "空运" },
              { id: "PO-2701-D2", eta: offsetDate(base, 34), qty: 320, mode: "海运" },
            ],
          },
          {
            sku: "CUP-316-02",
            name: "316 真空保温杯 500ml",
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
              { id: "PO-2612-B1", eta: offsetDate(base, 12), qty: 300, mode: "海运" },
              { id: "PO-2701-B2", eta: offsetDate(base, 32), qty: 360, mode: "海运" },
              { id: "PO-2702-B3", eta: offsetDate(base, 54), qty: 360, mode: "海运" },
            ],
          },
          {
            sku: "STD-ALU-03",
            name: "铝合金桌面折叠支架",
            daily: 12,
            stock: 310,
            committed: 10,
            lead: 15,
            safety: 7,
            review: 10,
            pack: 30,
            moq: 60,
            expediteCostPerUnit: 10,
            batches: [
              { id: "PO-2701-C1", eta: offsetDate(base, 16), qty: 240, mode: "陆运" },
              { id: "PO-2702-C2", eta: offsetDate(base, 36), qty: 280, mode: "海运" },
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
              { id: "PO-2701-E1", eta: offsetDate(base, 20), qty: 260, mode: "海运" },
              { id: "PO-2702-E2", eta: offsetDate(base, 46), qty: 260, mode: "海运" },
            ],
          },
        ],
      },
      {
        label: "海运旺季承压",
        horizonDays: 90,
        delayDays: 10,
        skus: [
          {
            sku: "SEA-TENT-01",
            name: "自动速开露营帐篷",
            daily: 14,
            stock: 220,
            committed: 20,
            lead: 38,
            safety: 10,
            review: 14,
            pack: 10,
            moq: 50,
            expediteCostPerUnit: 35,
            batches: [
              { id: "SEA-01", eta: offsetDate(base, 22), qty: 350, mode: "海运" },
              { id: "SEA-02", eta: offsetDate(base, 52), qty: 450, mode: "海运" },
            ],
          },
          {
            sku: "SEA-CHAIR-02",
            name: "轻量化折叠月亮椅",
            daily: 20,
            stock: 360,
            committed: 20,
            lead: 40,
            safety: 10,
            review: 14,
            pack: 16,
            moq: 80,
            expediteCostPerUnit: 24,
            batches: [
              { id: "SEA-11", eta: offsetDate(base, 15), qty: 400, mode: "海运" },
              { id: "SEA-12", eta: offsetDate(base, 42), qty: 560, mode: "海运" },
              { id: "SEA-13", eta: offsetDate(base, 70), qty: 560, mode: "海运" },
            ],
          },
          {
            sku: "SEA-LAMP-03",
            name: "复古充电营地灯",
            daily: 12,
            stock: 480,
            committed: 12,
            lead: 30,
            safety: 8,
            review: 14,
            pack: 24,
            moq: 72,
            expediteCostPerUnit: 16,
            batches: [
              { id: "SEA-21", eta: offsetDate(base, 28), qty: 360, mode: "海运" },
              { id: "SEA-22", eta: offsetDate(base, 60), qty: 360, mode: "海运" },
            ],
          },
        ],
      },
      {
        label: "在途遮蔽警示",
        horizonDays: 60,
        delayDays: 7,
        skus: [
          {
            sku: "MSK-FAN-01",
            name: "手持高速制冷风扇",
            daily: 16,
            stock: 10,
            committed: 10,
            lead: 14,
            safety: 7,
            review: 7,
            pack: 24,
            moq: 48,
            expediteCostPerUnit: 18,
            batches: [
              { id: "AIR-01", eta: offsetDate(base, 9), qty: 400, mode: "空运" },
              { id: "SEA-02", eta: offsetDate(base, 32), qty: 500, mode: "海运" },
            ],
          },
          {
            sku: "MSK-MAT-02",
            name: "硅藻泥速干浴室垫",
            daily: 12,
            stock: 48,
            committed: 0,
            lead: 15,
            safety: 7,
            review: 10,
            pack: 20,
            moq: 60,
            expediteCostPerUnit: 14,
            batches: [
              { id: "PO-M1", eta: offsetDate(base, 12), qty: 300, mode: "海运" },
              { id: "PO-M2", eta: offsetDate(base, 38), qty: 360, mode: "海运" },
            ],
          },
          {
            sku: "MSK-BOX-03",
            name: "磁吸桌面理线盒",
            daily: 9,
            stock: 320,
            committed: 10,
            lead: 12,
            safety: 7,
            review: 10,
            pack: 30,
            moq: 60,
            expediteCostPerUnit: 10,
            batches: [
              { id: "PO-X1", eta: offsetDate(base, 24), qty: 240, mode: "陆运" },
            ],
          },
        ],
      },
    ];
  }

  const clone = (x) => JSON.parse(JSON.stringify(x));
  const shortSkuLabel = (item) => {
    const clean = (item.name || "").replace(/[（(][^）)]*[）)]/g, "").replace(/\b\d+\s*(ml|mah)\b/gi, "").replace(/^316\s*/, "").replace(/^铝合金桌面/, "").replace(/^便携/, "").replace(/^磁吸无线/, "磁吸").trim();
    const short = clean.length > 5 ? clean.slice(0, 5) : clean;
    return short ? `${item.sku} ${short}` : item.sku;
  };
  const baseDate = todayStr();
  const PRESETS = makePresets(baseDate);

  const state = {
    today: baseDate,
    tab: "overview",
    horizonDays: PRESETS[0].horizonDays,
    delayDays: PRESETS[0].delayDays,
    chartFocus: PRESETS[0].skus[0].sku,
    editSku: PRESETS[0].skus[0].sku,
    bulkFilter: "all",
    bulkSort: "risk",
    includeDelayInPO: true,
    showDailyLedger: false,
    skus: clone(PRESETS[0].skus),
  };

  let portfolio = null;
  let chartInstance = null;

  const app = U.mount({
    id: "inventory",
    title: "库存与补货助手",
    category: "采购与库存",
    eyebrow: "PANDAO // 智能补货仪表盘",
    repo: "https://github.com/tianchaodaxing-beep/pandao-inventory",
    dashboard: true,
  });

  // 顶部操作区：JSON 保存/回读 + 导出 + 打印
  const topActions = document.querySelector("#top-actions");
  const jsonInput = U.h("input", {
    type: "file",
    accept: ".json,application/json",
    hidden: true,
    id: "json-restore-input",
  });
  jsonInput.addEventListener(
    "change",
    U.run(async () => {
      const f = jsonInput.files && jsonInput.files[0];
      if (!f) return;
      const text = await f.text();
      const restored = B.parseInventorySnapshot(text);
      state.today = restored.today;
      state.horizonDays = restored.horizonDays;
      state.delayDays = restored.delayDays;
      state.skus = restored.skus;
      state.chartFocus = restored.activeSku || restored.skus[0].sku;
      state.editSku = restored.skus.some((s) => s.sku === state.chartFocus)
        ? state.chartFocus
        : restored.skus[0].sku;
      U.markEdited();
      U.source("参数文件：" + f.name);
      U.notice(`已离线还原 ${restored.skus.length} 款商品与全部在途分批排期`);
      jsonInput.value = "";
      recomputeAndRender();
    }),
  );
  document.body.append(jsonInput);

  const btnSaveJson = U.button("保存参数", () => {
    const json = B.serializeInventorySnapshot({
      today: state.today,
      horizonDays: state.horizonDays,
      delayDays: state.delayDays,
      activeSku: state.chartFocus,
      skus: state.skus,
    });
    U.download(`pandao-inventory-${state.today}.json`, json, "application/json;charset=utf-8");
    U.notice("已导出本地 JSON 参数文件，断网可随时回读还原");
  });
  btnSaveJson.prepend(U.icon("save"));

  const btnLoadJson = U.button("载入参数", () => jsonInput.click());

  const btnExportXlsx = U.button("导出表格", () => exportPortfolioXlsx());
  btnExportXlsx.prepend(U.icon("table"));

  const btnPrint = U.button("打印", () => {
    syncPrintSheet();
    window.print();
  });
  btnPrint.prepend(U.icon("print"));

  topActions.append(btnSaveJson, btnLoadJson, btnExportXlsx, btnPrint);

  // 预设切换（带撤销）
  U.presets(
    PRESETS.map((p) => ({
      label: p.label,
      apply: () => {
        state.today = todayStr();
        state.horizonDays = p.horizonDays;
        state.delayDays = p.delayDays;
        state.skus = clone(p.skus);
        state.chartFocus = state.skus[0].sku;
        state.editSku = state.skus[0].sku;
        state.bulkFilter = "all";
        U.source("", { isDemo: true });
        recomputeAndRender();
      },
    })),
    {
      active: 0,
      capture: () => clone({
        today: state.today,
        horizonDays: state.horizonDays,
        delayDays: state.delayDays,
        chartFocus: state.chartFocus,
        editSku: state.editSku,
        skus: state.skus,
      }),
      restore: (snap) => {
        if (!snap) return;
        Object.assign(state, snap);
        recomputeAndRender();
      },
    },
  );

  // 构建主容器骨架
  const topBar = U.h("div", { class: "dash-topbar" });
  const tabsHost = U.h("div", { class: "dash-tabs", role: "tablist", "aria-label": "功能视图" });
  const pandaStatusText = U.h("span", { id: "panda-verdict", text: "" });
  const pandaDot = U.h("i", { class: "status-dot" });
  const pandaCompanion = U.h("div", { class: "panda-companion" }, [
    app.pandaSlot,
    U.h("div", { class: "panda-status" }, [pandaDot, pandaStatusText]),
  ]);
  topBar.append(tabsHost, pandaCompanion);

  const viewHost = U.h("div", { class: "dash-view-host" });
  const printSheet = U.h("section", { class: "print-sheet", id: "print-sheet" });
  app.workspace.append(topBar, viewHost);
  document.querySelector("main").append(printSheet);

  // 工具函数
  function badgeClass(tone) {
    return tone === "loss" ? "badge-loss" : tone === "thin" ? "badge-thin" : tone === "info" ? "badge-info" : "badge-ok";
  }

  function buildExportRows(items) {
    return items.map((item) => {
      const n = item.normal, d = item.delayed;
      return {
        商品编号: item.sku,
        商品名称: item.name || "",
        风险分级: item.riskBucket,
        日均销量: n.daily,
        现货可用: n.available,
        在途总量: n.totalInbound,
        安全库存件数: n.safetyUnits,
        正常首个缺货日: n.firstStockoutDate || "—",
        正常断货天数: n.stockoutDays,
        正常缺口件数: n.totalGap,
        延迟首个缺货日: d.firstStockoutDate || "—",
        延迟断货天数: d.stockoutDays,
        延迟缺口件数: d.totalGap,
        建议加急件数: n.urgentQty > 0 ? n.urgentQty : d.urgentQty,
        加急整箱数: n.urgentQty > 0 ? n.urgentCartons : d.urgentCartons,
        常规补货建议: n.standardSuggestion,
        预估加急成本: n.urgentQty > 0 ? n.expediteCost : d.expediteCost,
        分批到货计划: B.formatBatchText(n.batches),
      };
    });
  }

  function exportPortfolioXlsx(filteredOnly = false) {
    const rows = filteredOnly ? getFilteredBulkItems() : portfolio.items;
    U.exportRows(`库存补货推演_${state.today}.xlsx`, buildExportRows(rows));
    U.notice(`已导出 ${rows.length} 款商品的补货与分批推演表格`);
  }

  async function copyExpediteText(items) {
    const text = B.formatExpediteOrder(items, { includeDelayRisk: state.includeDelayInPO });
    if (!text) throw Error("当前推演窗口内暂无需要催货或加急的商品");
    await U.copyText(text);
    U.notice("供应商催货/加急采购单已复制，可直接发送给供应商或采购");
  }

  function renderTabs() {
    const s = portfolio.summary;
    const defs = [
      ["overview", "经营总览", null],
      ["batches", "分批到货与单品精算", state.skus.length],
      ["delay", "延迟压力对照", s.newlyBrokenCount > 0 ? `+${s.newlyBrokenCount}` : null],
      ["bulk", "批量导表与催货单", s.urgentSkuCount + s.buckets.延迟断货],
    ];
    U.clear(tabsHost);
    for (const [id, label, count] of defs) {
      const btn = U.h(
        "button",
        {
          type: "button",
          class: "dash-tab",
          role: "tab",
          "data-tab": id,
          "aria-selected": String(state.tab === id),
          onclick: () => {
            state.tab = id;
            renderCurrentView();
            renderTabs();
          },
        },
        [
          U.h("span", { text: label }),
          count !== null && count !== 0 ? U.h("span", { class: "tab-count", text: String(count) }) : null,
        ],
      );
      tabsHost.append(btn);
    }
  }

  function updateCompanion() {
    const s = portfolio.summary;
    let tone = "healthy";
    let msg = `全盘 ${s.skuCount} 款库存健康，未来 ${state.horizonDays} 天零断货`;
    if (s.urgentSkuCount > 0) {
      tone = "loss";
      const dTxt = s.nearestStockoutDays === 0 ? "已现货断货" : `${s.nearestStockoutDays} 天后断货`;
      msg = `${s.nearestStockoutSku} ${dTxt}，共 ${s.urgentSkuCount} 款需加急${s.newlyBrokenCount > 0 ? ` · 延迟+${state.delayDays}天再增 ${s.newlyBrokenCount} 款` : ""}`;
    } else if (s.newlyBrokenCount > 0) {
      tone = "thin";
      msg = `按期到货安全，但延迟+${state.delayDays}天将导致 ${s.newlyBrokenCount} 款断货`;
    }
    document.body.setAttribute("data-tone", tone);
    pandaStatusText.textContent = msg;
  }

  function renderKpiCards() {
    const s = portfolio.summary;
    const nearestTone = s.nearestStockoutDays === null
      ? "healthy"
      : s.nearestStockoutDays <= 7
        ? "loss"
        : "thin";
    const nearestVal = s.nearestStockoutDays === null ? `>${state.horizonDays}` : String(s.nearestStockoutDays);
    const nearestBadge = s.nearestStockoutDays === null
      ? "窗口内无断货"
      : s.nearestStockoutDays === 0
        ? "现货已断"
        : s.nearestStockoutDays <= 7
          ? "即将断货"
          : "需提前补货";
    const nearestSub = s.nearestStockoutDays === null
      ? (s.delayedNearestStockoutDays !== null
          ? `延迟+${state.delayDays}天第 ${s.delayedNearestStockoutDays + 1} 天首断`
          : `未来 ${state.horizonDays} 天均无缺口`)
      : `${s.nearestStockoutSku} · 首个缺货日 ${s.nearestStockoutDate}`;

    const gapTone = s.totalNormalGap > 0 ? "loss" : s.totalDelayedGap > 0 ? "thin" : "healthy";
    const gapBadge = s.totalNormalGap > 0 ? "存在缺口" : s.totalDelayedGap > 0 ? "延迟有缺口" : "零缺口";
    const gapSub = state.delayDays > 0
      ? `延迟+${state.delayDays}天缺口 ${fmtInt(s.totalDelayedGap)} 件（+${fmtInt(s.extraDelayGap)}）`
      : "当前未叠加物流延迟压力";

    const urgentTone = s.totalNormalUrgentQty > 0 ? "info" : s.totalDelayedUrgentQty > 0 ? "thin" : "healthy";
    const urgentBadge = s.urgentSkuCount > 0
      ? `加急 ${s.urgentSkuCount} 款`
      : s.newlyBrokenCount > 0
        ? `备急 ${s.newlyBrokenCount} 款`
        : "暂无需加急";
    const urgentSub = s.totalNormalUrgentQty > 0
      ? `共 ${s.totalNormalUrgentCartons} 箱（按 MOQ/整箱）· 预估 ${fmtCost(s.totalNormalExpediteCost)}`
      : s.totalDelayedUrgentQty > 0
        ? `若延迟+${state.delayDays}天需加急 ${fmtInt(s.totalDelayedUrgentQty)} 件（${s.totalDelayedUrgentCartons} 箱）`
        : "在途批次可覆盖当前窗口销量";

    const safeTone = s.safetyRate >= 80 ? "healthy" : s.safetyRate >= 50 ? "thin" : "loss";
    const safeBadge = s.safetyRate >= 80 ? "达标良好" : s.safetyRate >= 50 ? "需关注" : "安全偏低";
    const safeSub = `${s.safetyCompliantCount} / ${s.activeSkuCount} 款全程高于安全库存线`;

    const cards = [
      { label: "最近断货倒计时", value: nearestVal, unit: "天", badge: nearestBadge, sub: nearestSub, tone: nearestTone },
      { label: `未来${state.horizonDays}天缺口总件数`, value: fmtInt(s.totalNormalGap), unit: "件", badge: gapBadge, sub: gapSub, tone: gapTone },
      { label: "建议加急补货件数", value: fmtInt(s.totalNormalUrgentQty), unit: "件", badge: urgentBadge, sub: urgentSub, tone: urgentTone },
      { label: "安全库存达标率", value: `${s.safetyRate}%`, unit: "", badge: safeBadge, sub: safeSub, tone: safeTone },
    ];

    return U.h(
      "div",
      { class: "kpi-grid", id: "kpi-grid" },
      cards.map((c) =>
        U.h("article", { class: "kpi-card", "data-tone": c.tone }, [
          U.h("div", { class: "kpi-head" }, [
            U.h("span", { class: "kpi-label", text: c.label }),
            U.h("span", { class: "health-badge " + badgeClass(c.tone), text: c.badge }),
          ]),
          U.h("div", { class: "kpi-main" }, [
            U.h("strong", { class: "kpi-value", text: c.value }),
            c.unit ? U.h("span", { class: "kpi-unit", text: c.unit }) : null,
          ]),
          U.h("p", { class: "kpi-sub", text: c.sub }),
        ]),
      ),
    );
  }

  function renderOverviewTab() {
    const kpiEl = renderKpiCards();

    // 确认 chartFocus 有效
    const focusItem = state.chartFocus === "__ALL__"
      ? null
      : portfolio.items.find((i) => i.sku === state.chartFocus) || portfolio.items[0];
    if (focusItem && state.chartFocus !== "__ALL__") state.chartFocus = focusItem.sku;

    // 折线图主卡
    const chartCard = U.h("section", { class: "panel chart-panel", id: "trend-panel" });

    // 窗口切换（30/60/90天）
    const winGroup = U.h("div", { class: "ctrl-group", role: "group", "aria-label": "预测窗口" }, [
      U.h("span", { class: "ctrl-label", text: "窗口" }),
      ...[30, 60, 90].map((w) =>
        U.h("button", {
          type: "button",
          class: "seg-btn",
          "data-horizon": w,
          "aria-pressed": String(state.horizonDays === w),
          text: `${w}天`,
          onclick: () => {
            state.horizonDays = w;
            recomputeAndRender();
          },
        }),
      ),
    ]);

    // 延迟天数切换 + 滑块
    const delaySlider = U.h("input", {
      type: "range",
      class: "delay-slider",
      id: "overview-delay-slider",
      min: "0",
      max: "21",
      step: "1",
      value: String(state.delayDays),
      "aria-label": "物流延迟天数",
    });
    delaySlider.addEventListener("input", () => {
      state.delayDays = Number(delaySlider.value);
      recomputeAndRender();
    });
    const delayGroup = U.h("div", { class: "ctrl-group", role: "group", "aria-label": "延迟天数" }, [
      U.h("span", { class: "ctrl-label", text: "延迟" }),
      ...[0, 5, 7, 10, 15].map((d) =>
        U.h("button", {
          type: "button",
          class: "seg-btn",
          "data-delay": d,
          "aria-pressed": String(state.delayDays === d),
          text: d === 0 ? "正常" : `+${d}天`,
          onclick: () => {
            state.delayDays = d;
            recomputeAndRender();
          },
        }),
      ),
      U.h("div", { class: "delay-slider-wrap" }, [
        delaySlider,
        U.h("span", { class: "delay-readout", text: `+${state.delayDays}天` }),
      ]),
    ]);

    const titleText = focusItem
      ? `${focusItem.sku}${focusItem.name ? " · " + focusItem.name : ""}｜未来 ${state.horizonDays} 天库存消耗与分批到货趋势`
      : `全盘 ${portfolio.items.length} 款汇总｜未来 ${state.horizonDays} 天在库趋势`;

    const chartHeader = U.h("div", { class: "chart-header" }, [
      U.h("div", { class: "chart-title-wrap" }, [
        U.h("h2", { text: titleText }),
        U.h("div", { class: "chart-legend" }, [
          U.h("span", { class: "lg-item" }, [U.h("i", { class: "lg-line" }), "正常到货曲线"]),
          state.delayDays > 0
            ? U.h("span", { class: "lg-item" }, [U.h("i", { class: "lg-line dashed-amber" }), `延迟 +${state.delayDays} 天压力曲线`])
            : null,
          U.h("span", { class: "lg-item" }, [U.h("i", { class: "lg-line dashed-green" }), "安全库存线"]),
          U.h("span", { class: "lg-item" }, [U.h("i", { class: "lg-swatch-red" }), "断货缺口区"]),
          U.h("span", { class: "lg-item" }, [U.h("i", { class: "lg-node" }), "批次到货跃升"]),
        ]),
      ]),
      U.h("div", { class: "chart-controls" }, [winGroup, delayGroup]),
    ]);

    // SKU 切换胶囊
    const skuBar = U.h("div", { class: "sku-selector-bar", role: "group", "aria-label": "选择商品曲线" });
    for (const item of portfolio.items) {
      const label = shortSkuLabel(item);
      skuBar.append(
        U.h(
          "button",
          {
            type: "button",
            class: "sku-chip",
            "data-sku": item.sku,
            "aria-pressed": String(state.chartFocus === item.sku),
            onclick: () => {
              state.chartFocus = item.sku;
              state.editSku = item.sku;
              renderCurrentView();
            },
          },
          [U.h("i", { class: "chip-dot " + item.tone }), U.h("span", { text: label })],
        ),
      );
    }
    skuBar.append(
      U.h(
        "button",
        {
          type: "button",
          class: "sku-chip",
          "data-sku": "__ALL__",
          "aria-pressed": String(state.chartFocus === "__ALL__"),
          onclick: () => {
            state.chartFocus = "__ALL__";
            renderCurrentView();
          },
        },
        [U.h("i", { class: "chip-dot info" }), U.h("span", { text: "全盘汇总" })],
      ),
    );

    const chartHost = U.h("div", { id: "trend-chart-host" });

    // 图表底部焦点解读条
    let facts = [];
    let quickBtn = null;
    if (focusItem) {
      const n = focusItem.normal, d = focusItem.delayed;
      facts = [
        ["首个缺货日", n.firstStockoutDate || (d.firstStockoutDate ? `延迟后 ${d.firstStockoutDate}` : "无断货"), n.firstStockoutDate ? "neg" : d.firstStockoutDate ? "warn" : "ok"],
        ["正常断货", `${n.stockoutDays} 天 / 缺 ${fmtInt(n.totalGap)} 件`, n.stockoutDays > 0 ? "neg" : "ok"],
        [`延迟+${state.delayDays}天`, `${d.stockoutDays} 天 / 缺 ${fmtInt(d.totalGap)} 件`, d.stockoutDays > n.stockoutDays ? "warn" : d.stockoutDays > 0 ? "neg" : "ok"],
        ["建议加急", n.urgentQty > 0 ? `${fmtInt(n.urgentQty)} 件（${n.urgentCartons} 箱）` : d.urgentQty > 0 ? `备急 ${fmtInt(d.urgentQty)} 件（${d.urgentCartons} 箱）` : "0 件", n.urgentQty > 0 ? "neg" : ""],
      ];
      quickBtn = U.button("编辑该款分批排期 →", () => {
        state.editSku = focusItem.sku;
        state.tab = "batches";
        renderTabs();
        renderCurrentView();
      });
      quickBtn.classList.add("small");
    } else {
      const s = portfolio.summary;
      facts = [
        ["正常总缺口", `${fmtInt(s.totalNormalGap)} 件（${s.totalNormalStockoutDays} 商品·天）`, s.totalNormalGap > 0 ? "neg" : "ok"],
        [`延迟+${state.delayDays}天总缺口`, `${fmtInt(s.totalDelayedGap)} 件（+${fmtInt(s.extraDelayGap)} 件）`, s.extraDelayGap > 0 ? "warn" : "ok"],
        ["新增断货商品", `${s.newlyBrokenCount} 款`, s.newlyBrokenCount > 0 ? "warn" : "ok"],
      ];
      quickBtn = U.button("查看延迟压力对照 →", () => {
        state.tab = "delay";
        renderTabs();
        renderCurrentView();
      });
      quickBtn.classList.add("small");
    }

    const summaryStrip = U.h("div", { class: "chart-summary-strip" }, [
      U.h(
        "div",
        { class: "strip-facts" },
        facts.map(([k, v, cls]) =>
          U.h("span", { class: "strip-fact" }, [
            U.h("span", { text: k + "：" }),
            U.h("b", { class: cls, text: v }),
          ]),
        ),
      ),
      quickBtn,
    ]);

    chartCard.append(chartHeader, skuBar, chartHost, summaryStrip);

    // 底部精简 SKU 风险速览表
    const listPanel = U.h("section", { class: "panel" });
    const btnCopyAll = U.button("复制催货单", () => copyExpediteText(portfolio.items));
    btnCopyAll.classList.add("small");
    btnCopyAll.prepend(U.icon("copy"));
    const btnToBulk = U.button("批量导表与筛选", () => {
      state.tab = "bulk";
      renderTabs();
      renderCurrentView();
    });
    btnToBulk.classList.add("small");

    listPanel.append(
      U.h("div", { class: "panel-heading" }, [
        U.h("h2", { text: `全盘商品库存风险速览（按紧迫度排序 · ${portfolio.items.length} 款）` }),
        U.h("div", { class: "actions", style: "margin-top:0" }, [btnCopyAll, btnToBulk]),
      ]),
      buildPortfolioTable(portfolio.items, true),
    );

    viewHost.append(kpiEl, chartCard, listPanel);

    // 渲染交互式 SVG 折线图
    chartInstance = Chart.create(chartHost);
    if (focusItem) {
      chartInstance.render({ mode: "sku", item: focusItem });
    } else {
      chartInstance.render({ mode: "portfolio", portfolio });
    }
    // 暴露给测试与键盘快捷键使用
    window.__PANDAO_INVENTORY__ = {
      state,
      getPortfolio: () => portfolio,
      getChart: () => chartInstance,
    };
  }

  function buildPortfolioTable(items, clickableToChart = false) {
    if (!items.length) {
      return U.h("p", { class: "empty", text: "当前筛选条件下没有商品。" });
    }
    const headers = [
      "商品编号 / 名称",
      "风险状态",
      "日销",
      "现货可用",
      "在途批数/总量",
      "首个缺货日",
      "正常断货",
      `延迟+${state.delayDays}天断货`,
      "建议加急（MOQ/箱）",
      "操作",
    ];
    const thead = U.h("thead", {}, U.h("tr", {}, headers.map((h, i) => U.h("th", { class: [2, 3, 4, 6, 7, 8].includes(i) ? "numeric" : "", text: h }))));
    const tbody = U.h("tbody");
    for (const item of items) {
      const n = item.normal, d = item.delayed;
      const urgentNum = n.urgentQty > 0 ? n.urgentQty : d.urgentQty;
      const urgentCartons = n.urgentQty > 0 ? n.urgentCartons : d.urgentCartons;
      const urgentTag = n.urgentQty > 0 ? `${fmtInt(urgentNum)} 件 (${urgentCartons}箱)` : d.urgentQty > 0 ? `备急 ${fmtInt(urgentNum)} 件` : "—";
      const tr = U.h(
        "tr",
        {
          class: (clickableToChart ? "clickable " : "") + (state.chartFocus === item.sku ? "is-active" : ""),
          onclick: clickableToChart
            ? () => {
                state.chartFocus = item.sku;
                state.editSku = item.sku;
                renderCurrentView();
              }
            : null,
        },
        [
          U.h("td", {}, U.h("div", { class: "sku-cell" }, [U.h("strong", { text: item.sku }), item.name ? U.h("small", { text: item.name }) : null])),
          U.h("td", {}, U.h("span", { class: "health-badge " + badgeClass(item.tone), text: item.riskBucket })),
          U.h("td", { class: "numeric", text: fmtInt(n.daily) }),
          U.h("td", { class: "numeric", text: fmtInt(n.available) }),
          U.h("td", { class: "numeric", text: `${n.batches.length}批 / ${fmtInt(n.totalInbound)}` }),
          U.h("td", { class: n.firstStockoutDate ? "delta-neg" : d.firstStockoutDate ? "delta-warn" : "", text: n.firstStockoutDate || (d.firstStockoutDate ? `延迟 ${d.firstStockoutDate}` : "无断货") }),
          U.h("td", { class: "numeric " + (n.stockoutDays > 0 ? "delta-neg" : "delta-ok"), text: n.stockoutDays > 0 ? `${n.stockoutDays}天 / 缺${fmtInt(n.totalGap)}` : "0天" }),
          U.h("td", { class: "numeric " + (d.stockoutDays > 0 ? (d.stockoutDays > n.stockoutDays ? "delta-warn" : "delta-neg") : "delta-ok"), text: d.stockoutDays > 0 ? `${d.stockoutDays}天 / 缺${fmtInt(d.totalGap)}` : "0天" }),
          U.h("td", { class: "numeric", text: urgentTag }),
          U.h("td", {}, [
            U.h("button", {
              type: "button",
              class: "btn small",
              text: "排期",
              onclick: (ev) => {
                ev.stopPropagation();
                state.editSku = item.sku;
                state.chartFocus = item.sku;
                state.tab = "batches";
                renderTabs();
                renderCurrentView();
              },
            }),
          ]),
        ],
      );
      tbody.append(tr);
    }
    return U.h("div", { class: "table-wrap" }, U.h("table", {}, [thead, tbody]));
  }

  // ---------- Tab 2: 分批到货与单品精算 ----------
  function renderBatchesTab() {
    let skuObj = state.skus.find((s) => s.sku === state.editSku) || state.skus[0];
    if (!skuObj) return;
    state.editSku = skuObj.sku;
    const item = portfolio.items.find((i) => i.sku === skuObj.sku) || B.compareDelayScenarios(skuObj, { today: state.today, horizonDays: state.horizonDays, delayDays: state.delayDays });
    const n = item.normal, d = item.delayed;

    // 顶部单品选择栏 + 新增/删除
    const topSelector = U.h("section", { class: "panel", style: "padding:12px 16px" });
    const chips = U.h("div", { class: "sku-selector-bar" });
    for (const pItem of portfolio.items) {
      chips.append(
        U.h(
          "button",
          {
            type: "button",
            class: "sku-chip",
            "aria-pressed": String(state.editSku === pItem.sku),
            onclick: () => {
              state.editSku = pItem.sku;
              state.chartFocus = pItem.sku;
              renderCurrentView();
            },
          },
          [U.h("i", { class: "chip-dot " + pItem.tone }), U.h("span", { text: `${pItem.sku}${pItem.name ? " · " + pItem.name : ""}` })],
        ),
      );
    }
    const addSkuBtn = U.button("+ 新增商品", () => {
      const idx = state.skus.length + 1;
      const newSku = {
        sku: `NEW-SKU-0${idx}`,
        name: "新增测算商品",
        daily: 12,
        stock: 96,
        committed: 0,
        lead: 14,
        safety: 7,
        review: 10,
        pack: 24,
        moq: 48,
        expediteCostPerUnit: 12,
        batches: [{ id: `PO-N${idx}1`, eta: offsetDate(state.today, 12), qty: 240, mode: "海运" }],
      };
      state.skus.push(newSku);
      state.editSku = newSku.sku;
      state.chartFocus = newSku.sku;
      U.markEdited();
      U.source("手动编辑：" + newSku.sku);
      recomputeAndRender();
    }, true);
    addSkuBtn.classList.add("small");

    const delSkuBtn = U.button("删除当前款", () => {
      if (state.skus.length <= 1) throw Error("至少保留一个商品");
      state.skus = state.skus.filter((s) => s.sku !== skuObj.sku);
      state.editSku = state.skus[0].sku;
      state.chartFocus = state.skus[0].sku;
      U.markEdited();
      U.notice("已删除商品 " + skuObj.sku);
      recomputeAndRender();
    });
    delSkuBtn.classList.add("small", "danger");

    topSelector.append(
      U.h("div", { class: "toolbar-row", style: "margin-bottom:0" }, [
        chips,
        U.h("div", { class: "actions", style: "margin-top:0" }, [addSkuBtn, delSkuBtn]),
      ]),
    );

    // 左卡：单品库存参数表单
    const formPanel = U.h("section", { class: "panel" });
    formPanel.append(
      U.h("div", { class: "panel-heading" }, [
        U.h("h2", { text: "单品库存与补货参数" }),
        U.h("span", { class: "health-badge " + badgeClass(item.tone), text: item.riskBucket }),
      ]),
    );
    const paramGrid = U.h("div", { class: "grid" });
    const fieldSpecs = [
      ["商品编号", "sku", "text"],
      ["商品名称", "name", "text"],
      ["日均销量（件/天）", "daily", "number"],
      ["现有库存（件）", "stock", "number"],
      ["已占用库存（件）", "committed", "number"],
      ["采购周期（天）", "lead", "number"],
      ["安全库存（天）", "safety", "number"],
      ["补货间隔（天）", "review", "number"],
      ["每箱包装数", "pack", "number"],
      ["起订量 MOQ", "moq", "number"],
      ["加急单件附加成本（元）", "expediteCostPerUnit", "number"],
    ];
    let debounceTimer = null;
    for (const [label, key, type] of fieldSpecs) {
      const f = U.field(label, "edit_" + key, skuObj[key] ?? "", type);
      f.input.addEventListener("input", () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          try {
            const raw = f.input.value;
            if (key === "sku") {
              const trimmed = raw.trim();
              if (!trimmed) throw Error("商品编号不能为空");
              skuObj.sku = trimmed;
              state.editSku = trimmed;
              state.chartFocus = trimmed;
            } else if (key === "name") {
              skuObj.name = raw.trim();
            } else {
              const min = key === "pack" ? 0.000001 : 0;
              skuObj[key] = B.num(raw, label, min);
            }
            U.markEdited();
            U.source("手动精算：" + skuObj.sku);
            portfolio = B.analyzePortfolio(state.skus, { today: state.today, horizonDays: state.horizonDays, delayDays: state.delayDays });
            renderTabs();
            updateCompanion();
            refreshBatchSummaryOnly();
          } catch (e) {
            U.notice(e.message, true);
          }
        }, 180);
      });
      paramGrid.append(f.wrap);
    }
    formPanel.append(
      paramGrid,
      U.h("p", {
        class: "hint",
        text: "逐日扣减日均销量：在途货未到前产生的断货天数与缺口真实累计，绝不被迟到的大批货抹平。",
      }),
    );

    // 右卡：分批到货排期表
    const batchPanel = U.h("section", { class: "panel", id: "batch-schedule-panel" });
    const addBatchBtn = U.button("+ 添加到货批次", () => {
      const lastBatch = skuObj.batches[skuObj.batches.length - 1];
      const nextEta = lastBatch ? offsetDate(lastBatch.eta, 14) : offsetDate(state.today, 10);
      skuObj.batches.push({
        id: `PO-${String(skuObj.batches.length + 1).padStart(2, "0")}`,
        eta: nextEta,
        qty: Math.max(skuObj.moq || 24, skuObj.pack * 5),
        mode: "海运",
      });
      U.markEdited();
      recomputeAndRender();
    }, true);
    addBatchBtn.classList.add("small");

    batchPanel.append(
      U.h("div", { class: "panel-heading" }, [
        U.h("h2", { text: `${skuObj.sku} · 分批在途到货排期（${skuObj.batches.length} 批）` }),
        U.h("div", { class: "actions", style: "margin-top:0" }, [addBatchBtn]),
      ]),
    );

    const bTableWrap = U.h("div", { class: "table-wrap" });
    const bTable = U.h("table", { id: "batch-edit-table" }, [
      U.h("thead", {}, U.h("tr", {}, [
        U.h("th", { text: "批号" }),
        U.h("th", { text: "预计到货日" }),
        U.h("th", { class: "numeric", text: "到货数量" }),
        U.h("th", { text: "运输方式" }),
        U.h("th", { text: `延迟+${state.delayDays}天到货` }),
        U.h("th", { text: "操作" }),
      ])),
    ]);
    const bBody = U.h("tbody");
    if (!skuObj.batches.length) {
      bBody.append(U.h("tr", {}, U.h("td", { colspan: "6", class: "empty", text: "暂无在途批次，点击右上角「添加到货批次」录入。" })));
    } else {
      skuObj.batches.forEach((b, idx) => {
        const delayedEta = offsetDate(b.eta, state.delayDays);
        const inpId = U.h("input", { class: "inline-input", type: "text", value: b.id });
        inpId.addEventListener("change", () => { b.id = inpId.value.trim() || `PO-${idx + 1}`; U.markEdited(); recomputeAndRender(); });

        const inpEta = U.h("input", { class: "inline-input date", type: "date", value: b.eta });
        inpEta.addEventListener("change", () => {
          if (!inpEta.value) return;
          b.eta = inpEta.value;
          U.markEdited();
          recomputeAndRender();
        });

        const inpQty = U.h("input", { class: "inline-input num", type: "number", min: "1", step: "1", value: String(b.qty) });
        inpQty.addEventListener("change", () => {
          const val = Number(inpQty.value);
          if (!Number.isFinite(val) || val <= 0) { U.notice("到货数量须大于 0", true); return; }
          b.qty = val;
          U.markEdited();
          recomputeAndRender();
        });

        const selMode = U.h(
          "select",
          { class: "inline-select" },
          ["海运", "空运", "快递", "陆运"].map((m) => U.h("option", { value: m, text: m, selected: b.mode === m ? "selected" : null })),
        );
        selMode.value = b.mode || "海运";
        selMode.addEventListener("change", () => { b.mode = selMode.value; U.markEdited(); recomputeAndRender(); });

        const btnRm = U.h("button", {
          type: "button",
          class: "btn small danger",
          text: "移除",
          onclick: () => {
            skuObj.batches.splice(idx, 1);
            U.markEdited();
            recomputeAndRender();
          },
        });

        bBody.append(
          U.h("tr", {}, [
            U.h("td", {}, inpId),
            U.h("td", {}, inpEta),
            U.h("td", { class: "numeric" }, inpQty),
            U.h("td", {}, selMode),
            U.h("td", { class: state.delayDays > 0 ? "delta-warn" : "", text: state.delayDays > 0 ? delayedEta : "按期" }),
            U.h("td", {}, btnRm),
          ]),
        );
      });
    }
    bTable.append(bBody);
    bTableWrap.append(bTable);
    batchPanel.append(bTableWrap);

    // 单品推演核对区
    const summaryHost = U.h("div", { id: "single-sku-summary", style: "margin-top:14px" });
    batchPanel.append(summaryHost);

    function refreshBatchSummaryOnly() {
      const fresh = portfolio.items.find((i) => i.sku === skuObj.sku);
      if (!fresh) return;
      const fn = fresh.normal, fd = fresh.delayed;
      U.clear(summaryHost);
      summaryHost.append(
        U.metrics([
          ["首个缺货日（正常）", fn.firstStockoutDate || "无断货", fn.firstStockoutDay !== null ? `距今 ${fn.firstStockoutDay} 天` : `窗口 ${state.horizonDays} 天安全`],
          ["累计断货天数", `${fn.stockoutDays} 天`, state.delayDays > 0 ? `延迟+${state.delayDays}天为 ${fd.stockoutDays} 天` : "逐日真实累计"],
          ["累计缺口件数", `${fmtInt(fn.totalGap)} 件`, state.delayDays > 0 ? `延迟+${state.delayDays}天缺 ${fmtInt(fd.totalGap)} 件` : "迟到批次不抵消"],
          ["建议加急（MOQ/整箱）", `${fmtInt(fn.urgentQty)} 件`, `${fn.urgentCartons} 箱 · MOQ ${fn.moq} / 箱规 ${fn.pack}`],
        ]),
        U.h("div", { class: "actions", style: "margin-top:6px" }, [
          U.button("复制该款催货单", () => copyExpediteText([fresh]), true),
          U.button("回到总览折线图", () => {
            state.chartFocus = fresh.sku;
            state.tab = "overview";
            renderTabs();
            renderCurrentView();
          }),
          U.button(state.showDailyLedger ? "收起逐日明细" : `展开逐日扣减明细（${fn.days.length}天）`, () => {
            state.showDailyLedger = !state.showDailyLedger;
            refreshBatchSummaryOnly();
          }),
        ]),
      );
      const singlePo = B.formatExpediteOrder([fresh], { includeDelayRisk: true });
      if (singlePo) {
        summaryHost.append(
          U.h("div", { style: "margin-top:10px" }, [
            U.h("div", { style: "font-size:12px;font-weight:650;color:#475569;margin-bottom:4px", text: "该款供应商催货与加急采购单预览" }),
            U.h("pre", { class: "po-preview", style: "margin-top:0;padding:10px 12px;max-height:142px;line-height:1.55", text: singlePo }),
          ]),
        );
      }
      if (state.showDailyLedger) {
        const ledgerRows = fn.days.map((day, i) => {
          const dd = fd.days[i] || day;
          return {
            日期: day.date,
            正常到货: day.arrivalQty || "—",
            正常在库: day.onHand,
            正常当日缺口: day.dailyGap || "—",
            正常累计缺口: day.cumulativeGap,
            延迟在库: dd.onHand,
            延迟累计缺口: dd.cumulativeGap,
          };
        });
        summaryHost.append(
          U.h("div", { style: "margin-top:12px" }, U.table([
            { key: "日期", label: "日期" },
            { key: "正常到货", label: "正常到货", number: true },
            { key: "正常在库", label: "正常在库", number: true },
            { key: "正常当日缺口", label: "当日缺口", number: true },
            { key: "正常累计缺口", label: "正常累计缺口", number: true },
            { key: "延迟在库", label: `延迟+${state.delayDays}天在库`, number: true },
            { key: "延迟累计缺口", label: `延迟累计缺口`, number: true },
          ], ledgerRows)),
        );
      }
    }
    refreshBatchSummaryOnly();

    const split = U.h("div", { class: "split-grid" }, [formPanel, batchPanel]);
    viewHost.append(topSelector, split);
  }

  // ---------- Tab 3: 延迟压力对照 ----------
  function renderDelayTab() {
    const s = portfolio.summary;
    const ctrlPanel = U.h("section", { class: "panel" });
    const slider = U.h("input", {
      type: "range",
      class: "delay-slider",
      style: "width:160px",
      min: "0",
      max: "21",
      step: "1",
      value: String(state.delayDays),
    });
    slider.addEventListener("input", () => {
      state.delayDays = Number(slider.value);
      recomputeAndRender();
    });
    ctrlPanel.append(
      U.h("div", { class: "toolbar-row", style: "margin-bottom:0" }, [
        U.h("div", {}, [
          U.h("h2", { text: `物流整体延迟情景模拟（当前：延迟 +${state.delayDays} 天｜推演窗口 ${state.horizonDays} 天）` }),
          U.h("p", { class: "hint", style: "margin-top:3px", text: "对比全部在途批次按期到达 vs 统一延误后的断货天数、新增断货清单与加急附加成本。" }),
        ]),
        U.h("div", { class: "ctrl-group" }, [
          ...[0, 5, 7, 10, 15].map((d) =>
            U.h("button", {
              type: "button",
              class: "seg-btn",
              "aria-pressed": String(state.delayDays === d),
              text: d === 0 ? "0天（按期）" : `+${d}天`,
              onclick: () => {
                state.delayDays = d;
                recomputeAndRender();
              },
            }),
          ),
          U.h("div", { class: "delay-slider-wrap" }, [slider, U.h("span", { class: "delay-readout", text: `+${state.delayDays}天` })]),
        ]),
      ]),
    );

    const kpiRow = U.h("div", { class: "kpi-grid" }, [
      {
        label: "全盘累计断货天数",
        value: `${s.totalNormalStockoutDays} → ${s.totalDelayedStockoutDays}`,
        unit: "天",
        badge: s.totalDelayedStockoutDays > s.totalNormalStockoutDays ? `+${s.totalDelayedStockoutDays - s.totalNormalStockoutDays} 天` : "无增加",
        tone: s.totalDelayedStockoutDays > s.totalNormalStockoutDays ? "thin" : "healthy",
        sub: "各商品断货天数逐日真实累加",
      },
      {
        label: "延迟新增断货商品",
        value: String(s.newlyBrokenCount),
        unit: "款",
        badge: s.newlyBrokenCount > 0 ? "风险外溢" : "抗压良好",
        tone: s.newlyBrokenCount > 0 ? "loss" : "healthy",
        sub: s.newlyBrokenCount > 0
          ? portfolio.items.filter((x) => x.newlyBrokenByDelay).map((x) => x.sku).join("、")
          : "当前延迟下无新增断货款",
      },
      {
        label: "缺口总件数增量",
        value: `+${fmtInt(s.extraDelayGap)}`,
        unit: "件",
        badge: `共 ${fmtInt(s.totalDelayedGap)} 件`,
        tone: s.extraDelayGap > 0 ? "thin" : "healthy",
        sub: `正常 ${fmtInt(s.totalNormalGap)} 件 → 延迟 ${fmtInt(s.totalDelayedGap)} 件`,
      },
      {
        label: "预估加急附加成本",
        value: fmtCost(s.totalDelayedExpediteCost),
        unit: "",
        badge: s.extraExpediteCost > 0 ? `+${fmtCost(s.extraExpediteCost)}` : "成本持平",
        tone: s.extraExpediteCost > 0 ? "info" : "healthy",
        sub: `正常情景 ${fmtCost(s.totalNormalExpediteCost)} · 按 MOQ/整箱测算`,
      },
    ].map((c) =>
      U.h("article", { class: "kpi-card", "data-tone": c.tone }, [
        U.h("div", { class: "kpi-head" }, [
          U.h("span", { class: "kpi-label", text: c.label }),
          U.h("span", { class: "health-badge " + badgeClass(c.tone), text: c.badge }),
        ]),
        U.h("div", { class: "kpi-main" }, [
          U.h("strong", { class: "kpi-value", text: c.value }),
          c.unit ? U.h("span", { class: "kpi-unit", text: c.unit }) : null,
        ]),
        U.h("p", { class: "kpi-sub", text: c.sub }),
      ]),
    ));

    // 可视化条形对比 + 详细对照表
    const maxGap = Math.max(10, ...portfolio.items.map((x) => Math.max(x.normal.totalGap, x.delayed.totalGap)));
    const barsPanel = U.h("section", { class: "panel" });
    barsPanel.append(
      U.h("div", { class: "panel-heading" }, [
        U.h("h2", { text: "各商品正常 vs 延迟缺口与断货天数对比" }),
        U.h("div", { class: "chart-legend" }, [
          U.h("span", { class: "lg-item" }, [U.h("i", { class: "dot-blue" }), "正常到货缺口"]),
          U.h("span", { class: "lg-item" }, [U.h("i", { class: "dot-amber" }), `延迟 +${state.delayDays} 天缺口`]),
        ]),
      ]),
      U.h(
        "div",
        { class: "stress-bars" },
        portfolio.items.map((item) => {
          const nw = Math.round((item.normal.totalGap / maxGap) * 100);
          const dw = Math.round((item.delayed.totalGap / maxGap) * 100);
          return U.h("div", { class: "stress-row" }, [
            U.h("div", { class: "sku-cell" }, [
              U.h("strong", { text: item.sku }),
              U.h("small", { text: item.name || item.riskBucket }),
            ]),
            U.h("div", { class: "bar-tracks" }, [
              U.h("div", { class: "bar-line" }, [
                U.h("span", { style: "width:54px", text: "正常" }),
                U.h("div", { class: "bar-rail" }, U.h("div", { class: "bar-fill normal", style: `width:${nw}%` })),
                U.h("span", { style: "width:105px;text-align:right", text: `${item.normal.stockoutDays}天 / ${fmtInt(item.normal.totalGap)}件` }),
              ]),
              U.h("div", { class: "bar-line" }, [
                U.h("span", { style: "width:54px", text: `延迟+${state.delayDays}` }),
                U.h("div", { class: "bar-rail" }, U.h("div", { class: "bar-fill delayed", style: `width:${dw}%` })),
                U.h("span", { style: "width:105px;text-align:right", text: `${item.delayed.stockoutDays}天 / ${fmtInt(item.delayed.totalGap)}件` }),
              ]),
            ]),
            U.h("div", { style: "text-align:right" }, [
              U.h("span", { class: "health-badge " + badgeClass(item.tone), text: item.newlyBrokenByDelay ? "新增断货" : item.riskBucket }),
              U.h("div", { style: "font-size:11.5px;color:#536073;margin-top:4px", text: `加急 ${fmtInt(item.delayed.urgentQty)} 件 · ${fmtCost(item.delayed.expediteCost)}` }),
            ]),
          ]);
        }),
      ),
    );

    const compareTable = U.h("section", { class: "panel" });
    compareTable.append(
      U.h("div", { class: "panel-heading" }, [
        U.h("h2", { text: "延迟情景明细对照表" }),
        U.button("复制含延迟预警的催货单", () => copyExpediteText(portfolio.items), true),
      ]),
      U.table([
        { key: "sku", label: "商品编号" },
        { key: "name", label: "商品名称" },
        { key: "bucket", label: "状态" },
        { key: "nFirst", label: "正常首断日" },
        { key: "dFirst", label: "延迟首断日" },
        { key: "dayDelta", label: "断货天数变化", number: true },
        { key: "gapDelta", label: "缺口变化(件)", number: true },
        { key: "dUrgent", label: "延迟加急件数", number: true },
        { key: "cost", label: "加急附加成本", number: true },
      ], portfolio.items.map((x) => ({
        sku: x.sku,
        name: x.name || "—",
        bucket: x.newlyBrokenByDelay ? "延迟新增断货" : x.riskBucket,
        nFirst: x.normal.firstStockoutDate || "无",
        dFirst: x.delayed.firstStockoutDate || "无",
        dayDelta: `${x.normal.stockoutDays} → ${x.delayed.stockoutDays} (+${x.extraStockoutDays})`,
        gapDelta: `${fmtInt(x.normal.totalGap)} → ${fmtInt(x.delayed.totalGap)} (+${fmtInt(x.extraGap)})`,
        dUrgent: `${fmtInt(x.delayed.urgentQty)} (${x.delayed.urgentCartons}箱)`,
        cost: fmtCost(x.delayed.expediteCost),
      }))),
    );

    viewHost.append(ctrlPanel, kpiRow, barsPanel, compareTable);
  }

  // ---------- Tab 4: 批量导表与催货单 ----------
  function getFilteredBulkItems() {
    let list = portfolio.items.slice();
    if (state.bulkFilter !== "all") {
      list = list.filter((i) => i.riskBucket === state.bulkFilter);
    }
    if (state.bulkSort === "soonest") {
      list.sort((a, b) => (a.normal.firstStockoutDay ?? 9999) - (b.normal.firstStockoutDay ?? 9999));
    } else if (state.bulkSort === "gap") {
      list.sort((a, b) => b.delayed.totalGap - a.delayed.totalGap);
    } else if (state.bulkSort === "urgent") {
      list.sort((a, b) => b.delayed.urgentQty - a.delayed.urgentQty);
    }
    return list;
  }

  const BULK_TEMPLATE_HEADERS = [
    "商品编号", "商品名称", "日均销量", "现有库存", "在途库存", "已占用库存",
    "采购周期（天）", "安全库存（天）", "补货间隔（天）", "每包装数量", "起订量", "加急单件成本", "分批到货计划",
  ];

  function buildBulkTemplate() {
    return PRESETS[0].skus.map((s) => ({
      商品编号: s.sku,
      商品名称: s.name,
      日均销量: s.daily,
      现有库存: s.stock,
      在途库存: s.batches.reduce((sum, b) => sum + b.qty, 0),
      已占用库存: s.committed,
      "采购周期（天）": s.lead,
      "安全库存（天）": s.safety,
      "补货间隔（天）": s.review,
      每包装数量: s.pack,
      起订量: s.moq,
      加急单件成本: s.expediteCostPerUnit,
      分批到货计划: B.formatBatchText(s.batches),
    }));
  }

  function importSkuSpreadsheet(rows, fileName) {
    const imported = [];
    const errors = [];
    rows.forEach((row, idx) => {
      try {
        const sku = String(row["商品编号"] || "").trim();
        if (!sku) throw Error("缺少商品编号");
        const lead = B.num(row["采购周期（天）"] ?? row["采购周期"] ?? 14, "采购周期", 0);
        const rawBatchText = String(row["分批到货计划"] || "").trim();
        let batches = [];
        if (rawBatchText) {
          batches = B.parseBatchText(rawBatchText, state.today);
        } else {
          const inb = Number(String(row["在途库存"] ?? 0).replace(/,/g, ""));
          if (Number.isFinite(inb) && inb > 0) {
            batches = [{ id: `INB-${idx + 1}`, eta: offsetDate(state.today, Math.max(1, Math.round(lead))), qty: inb, mode: "海运" }];
          }
        }
        imported.push({
          sku,
          name: String(row["商品名称"] || "").trim(),
          daily: B.num(row["日均销量"], "日均销量", 0),
          stock: B.num(row["现有库存"], "现有库存", 0),
          committed: B.num(row["已占用库存"] ?? 0, "已占用库存", 0),
          lead,
          safety: B.num(row["安全库存（天）"] ?? row["安全库存天数"] ?? 7, "安全库存", 0),
          review: B.num(row["补货间隔（天）"] ?? row["补货间隔"] ?? 7, "补货间隔", 0),
          pack: B.num(row["每包装数量"] ?? row["包装数量"] ?? 1, "每包装数量", 0.000001),
          moq: B.num(row["起订量"] ?? 0, "起订量", 0),
          expediteCostPerUnit: B.num(row["加急单件成本"] ?? 0, "加急单件成本", 0),
          batches,
        });
      } catch (e) {
        errors.push(`第${idx + 2}行：${e.message}`);
      }
    });
    if (!imported.length) throw Error(errors[0] || "表格中没有可导入的有效商品行");
    state.skus = imported;
    state.chartFocus = imported[0].sku;
    state.editSku = imported[0].sku;
    state.bulkFilter = "all";
    U.markEdited();
    U.source("表格：" + fileName);
    U.notice(
      errors.length
        ? `已导入 ${imported.length} 款商品（跳过 ${errors.length} 行异常：${errors[0]}）`
        : `已导入 ${imported.length} 款商品并完成分批推演`,
      errors.length > 0,
    );
    recomputeAndRender();
  }

  function importBatchScheduleSpreadsheet(rows, fileName) {
    const map = new Map(state.skus.map((s) => [s.sku, s]));
    let added = 0;
    const touched = new Set();
    for (const row of rows) {
      const sku = String(row["商品编号"] || "").trim();
      const target = map.get(sku);
      if (!target) continue;
      if (!touched.has(sku)) {
        target.batches = [];
        touched.add(sku);
      }
      const eta = String(row["预计到货日"] || "").trim();
      const qty = B.num(row["到货数量"], "到货数量", 0.000001);
      const id = String(row["批号"] || `PO-${target.batches.length + 1}`).trim();
      const mode = String(row["运输方式"] || "海运").trim() || "海运";
      target.batches.push({ id, eta, qty, mode });
      added++;
    }
    if (!added) throw Error("未匹配到当前列表中的商品编号，请检查「商品编号」列");
    U.markEdited();
    U.source("分批表：" + fileName);
    U.notice(`已为 ${touched.size} 款商品更新 ${added} 条在途到货批次`);
    recomputeAndRender();
  }

  function renderBulkTab() {
    const importPanel = U.h("section", { class: "panel" });
    importPanel.append(
      U.h("div", { class: "panel-heading" }, [
        U.h("h2", { text: "批量导表与离线参数管理（支持 XLSX / CSV / TSV / JSON）" }),
      ]),
      U.h("div", { class: "grid" }, [
        U.fileInput("导入商品批量表（含分批计划）", async (f) => {
          const data = await U.readRows(f, [], BULK_TEMPLATE_HEADERS);
          importSkuSpreadsheet(data.rows, f.name);
        }),
        U.fileInput("导入独立分批到货排期表", async (f) => {
          const data = await U.readRows(f, ["预计到货日"], ["商品编号", "批号", "预计到货日", "到货数量", "运输方式"]);
          importBatchScheduleSpreadsheet(data.rows, f.name);
        }),
      ]),
      U.actions(
        U.button("下载商品导入模板", () => U.exportRows("库存补货导入模板.xlsx", buildBulkTemplate())),
        U.button("下载分批排期模板", () => {
          const sample = [];
          PRESETS[0].skus.forEach((s) =>
            s.batches.forEach((b) => sample.push({ 商品编号: s.sku, 批号: b.id, 预计到货日: b.eta, 到货数量: b.qty, 运输方式: b.mode })),
          );
          U.exportRows("分批到货排期模板.xlsx", sample);
        }),
        U.button("导出当前推演结果", () => exportPortfolioXlsx(true), true),
        U.button("保存离线 JSON 参数", () => btnSaveJson.click()),
        U.button("载入离线 JSON 参数", () => jsonInput.click()),
      ),
    );

    const listPanel = U.h("section", { class: "panel" });
    const buckets = portfolio.summary.buckets;
    const filterDefs = [
      ["all", "全部", buckets.all],
      ["即将断货", "即将断货", buckets.即将断货],
      ["延迟断货", "延迟断货", buckets.延迟断货],
      ["健康", "健康", buckets.健康],
    ];
    const pillsEl = U.h(
      "div",
      { class: "pills", role: "group", "aria-label": "按风险筛选" },
      filterDefs.map(([val, label, cnt]) =>
        U.h(
          "button",
          {
            type: "button",
            class: "pill",
            "data-filter": val,
            "aria-pressed": String(state.bulkFilter === val),
            onclick: () => {
              state.bulkFilter = val;
              renderCurrentView();
            },
          },
          [U.h("span", { text: label }), U.h("b", { text: String(cnt) })],
        ),
      ),
    );
    const sortSel = U.h(
      "select",
      { class: "sort-select", "aria-label": "排序方式" },
      [
        ["risk", "按风险优先级排序"],
        ["soonest", "按最快断货排序"],
        ["gap", "按延迟缺口从大到小"],
        ["urgent", "按建议加急数量排序"],
      ].map(([v, t]) => U.h("option", { value: v, text: t, selected: state.bulkSort === v ? "selected" : null })),
    );
    sortSel.value = state.bulkSort;
    sortSel.addEventListener("change", () => {
      state.bulkSort = sortSel.value;
      renderCurrentView();
    });

    const filtered = getFilteredBulkItems();
    listPanel.append(
      U.h("div", { class: "toolbar-row" }, [pillsEl, sortSel]),
      buildPortfolioTable(filtered, false),
    );

    // 供应商催货/加急采购单卡
    const poPanel = U.h("section", { class: "panel", id: "po-panel" });
    const chk = U.h("input", { type: "checkbox", checked: state.includeDelayInPO ? "checked" : null });
    chk.checked = state.includeDelayInPO;
    chk.addEventListener("change", () => {
      state.includeDelayInPO = chk.checked;
      renderCurrentView();
    });
    const poText = B.formatExpediteOrder(filtered, { includeDelayRisk: state.includeDelayInPO });
    poPanel.append(
      U.h("div", { class: "panel-heading" }, [
        U.h("h2", { text: "供应商催货与加急采购单" }),
        U.h("label", { class: "check" }, [chk, "包含延迟断货预警商品"]),
      ]),
      U.h("pre", { class: "po-preview", text: poText || "当前筛选范围内暂无需要催货或加急采购的商品。" }),
      U.actions(
        U.button("一键复制催货/加急单", () => copyExpediteText(filtered), true),
        U.button("打印白底 A4 补货决策单", () => {
          syncPrintSheet();
          window.print();
        }),
      ),
    );

    viewHost.append(importPanel, listPanel, poPanel);
  }

  // ---------- 白底 A4 打印决策单同步 ----------
  function syncPrintSheet() {
    if (!portfolio) return;
    const s = portfolio.summary;
    const poText = B.formatExpediteOrder(portfolio.items, { includeDelayRisk: true });
    U.clear(printSheet);

    const chartCloneWrap = U.h("div", { class: "print-chart-box" });
    if (chartInstance && chartInstance.getSvg()) {
      chartCloneWrap.append(chartInstance.getSvg().cloneNode(true));
    }

    const rowsHtml = U.table([
      { key: "sku", label: "商品编号" },
      { key: "name", label: "商品名称" },
      { key: "bucket", label: "风险分级" },
      { key: "avail", label: "现货可用", number: true },
      { key: "inb", label: "在途总量", number: true },
      { key: "first", label: "首个缺货日" },
      { key: "nGap", label: "正常断货(天/件)", number: true },
      { key: "dGap", label: `延迟+${state.delayDays}天(天/件)`, number: true },
      { key: "urgent", label: "建议加急(件/箱)", number: true },
    ], portfolio.items.map((x) => ({
      sku: x.sku,
      name: x.name || "—",
      bucket: x.riskBucket,
      avail: fmtInt(x.normal.available),
      inb: fmtInt(x.normal.totalInbound),
      first: x.normal.firstStockoutDate || x.delayed.firstStockoutDate || "无",
      nGap: `${x.normal.stockoutDays}天 / ${fmtInt(x.normal.totalGap)}`,
      dGap: `${x.delayed.stockoutDays}天 / ${fmtInt(x.delayed.totalGap)}`,
      urgent: `${fmtInt(x.normal.urgentQty || x.delayed.urgentQty)} (${x.normal.urgentQty ? x.normal.urgentCartons : x.delayed.urgentCartons}箱)`,
    })));

    printSheet.append(
      U.h("div", { class: "print-head" }, [
        U.h("h1", { text: "PANDAO 库存补货与延迟风险决策单" }),
        U.h("div", { class: "print-meta", text: `测算基准日：${state.today} ｜ 推演窗口：${state.horizonDays} 天 ｜ 延迟对照：+${state.delayDays} 天` }),
      ]),
      U.h("div", { class: "print-kpis" }, [
        U.h("div", { class: "print-kpi" }, [U.h("span", { text: "最近断货倒计时" }), U.h("strong", { text: s.nearestStockoutDays === null ? `>${state.horizonDays} 天` : `${s.nearestStockoutDays} 天` })]),
        U.h("div", { class: "print-kpi" }, [U.h("span", { text: `未来${state.horizonDays}天缺口` }), U.h("strong", { text: `${fmtInt(s.totalNormalGap)} 件（延迟 ${fmtInt(s.totalDelayedGap)}）` })]),
        U.h("div", { class: "print-kpi" }, [U.h("span", { text: "建议加急补货" }), U.h("strong", { text: `${fmtInt(s.totalNormalUrgentQty)} 件 / ${s.totalNormalUrgentCartons} 箱` })]),
        U.h("div", { class: "print-kpi" }, [U.h("span", { text: "安全库存达标率" }), U.h("strong", { text: `${s.safetyRate}%（${s.safetyCompliantCount}/${s.activeSkuCount}）` })]),
      ]),
      chartCloneWrap.childNodes.length ? chartCloneWrap : null,
      U.h("div", { class: "print-section-title", text: "一、全盘商品分批推演明细" }),
      rowsHtml,
      U.h("div", { class: "print-section-title", text: "二、供应商催货与加急采购清单" }),
      U.h("pre", { class: "print-po", text: poText || "当前推演窗口内暂无需要加急采购的商品。" }),
    );
  }

  function renderCurrentView() {
    U.clear(viewHost);
    if (state.tab === "overview") renderOverviewTab();
    else if (state.tab === "batches") renderBatchesTab();
    else if (state.tab === "delay") renderDelayTab();
    else renderBulkTab();
  }

  window.addEventListener("beforeprint", syncPrintSheet);

  function recomputeAndRender() {
    portfolio = B.analyzePortfolio(state.skus, {
      today: state.today,
      horizonDays: state.horizonDays,
      delayDays: state.delayDays,
    });
    renderTabs();
    updateCompanion();
    renderCurrentView();
  }

  // 初始启动
  U.source("", { isDemo: true });
  recomputeAndRender();
})();

const test=require('node:test'); const assert=require('node:assert/strict'); const B=require('../core.js');
const row={sku:'A',daily:8,stock:100,inbound:20,committed:10,lead:14,safety:7,review:7,pack:12,moq:24};
test("补货目标包装数量和占用库存核对",()=>{const r=B.inventory(row);assert.deepEqual(r,{sku:'A',position:110,reorder:168,target:224,suggestion:120,coverage:11.25,status:'需要补货'});});
test("库存充足无需起订量",()=>{assert.equal(B.inventory({...row,stock:1000,moq:100}).suggestion,0);});
test("起订量需要符合包装倍数",()=>{assert.equal(B.inventory({...row,moq:130}).suggestion,132);});
test("零销量没有可售天数",()=>{const r=B.inventory({...row,daily:0});assert.equal(r.coverage,null);assert.equal(r.status,'无销量参考');assert.equal(r.suggestion,0);});
test("已占用超过库存时保留缺口",()=>{const r=B.inventory({...row,committed:150});assert.equal(r.position,-30);assert.equal(r.coverage,0);assert.equal(r.suggestion,264);});
test("零包装和负采购周期被拒绝",()=>{assert.throws(()=>B.inventory({...row,pack:0}));assert.throws(()=>B.inventory({...row,lead:-1}));});
test("空编号被拒绝",()=>{assert.throws(()=>B.inventory({...row,sku:''}));});
test("全部参数为零时库存为零",()=>{assert.equal(B.inventory({sku:'B',daily:0,stock:0,inbound:0,committed:0,lead:0,safety:0,review:0,pack:1,moq:0}).suggestion,0);});

// v1.1.0：穿透在途库存遮蔽
test("在途库存不再遮蔽现货断货",()=>{
  const masked={sku:'S1',daily:8,stock:0,inbound:300,committed:0,lead:14,safety:7,review:7,pack:12,moq:24};
  const a=B.inventoryAnalysis(masked,'2026-12-30');
  assert.equal(a.stockoutRisk,'现货断货');
  assert.equal(a.coverage,0);
  assert.equal(a.available,0);
  assert.equal(a.tone,'loss');
  assert.equal(a.masked,true);
  assert.equal(B.inventory(masked).status,'库存充足');
});
test("现货低于采购周期报现货告急",()=>{
  const a=B.inventoryAnalysis({sku:'S2',daily:8,stock:16,inbound:400,committed:0,lead:14,safety:7,review:7,pack:12,moq:24},'2026-12-30');
  assert.equal(a.coverage,2);
  assert.equal(a.stockoutRisk,'现货告急');
  assert.equal(a.orderInDays,-12);
  assert.equal(a.tone,'loss');
});
test("整箱建议与预计断货日",()=>{
  const a=B.inventoryAnalysis(row,'2026-12-30');
  assert.equal(a.suggestion,120);
  assert.equal(a.cartons,10);
  assert.equal(a.coverage,11.25);
  assert.equal(a.stockoutDate,'2027-01-10');
  assert.equal(a.orderInDays,-3);
});
test("需要补货与库存充足的风险分级",()=>{
  const need=B.inventoryAnalysis({sku:'S3',daily:8,stock:120,inbound:20,committed:0,lead:14,safety:7,review:7,pack:12,moq:24},'2026-12-30');
  const fine=B.inventoryAnalysis({sku:'S4',daily:8,stock:200,inbound:0,committed:0,lead:14,safety:7,review:7,pack:12,moq:24},'2026-12-30');
  assert.equal(need.stockoutRisk,'需要补货');
  assert.equal(need.tone,'thin');
  assert.equal(fine.stockoutRisk,'库存充足');
  assert.equal(fine.tone,'healthy');
});
test("批量风险优先级排序与采购催货单",()=>{
  const list=[
    B.inventoryAnalysis({sku:'S4',daily:8,stock:200,inbound:0,committed:0,lead:14,safety:7,review:7,pack:12,moq:24},'2026-12-30'),
    B.inventoryAnalysis({sku:'S3',daily:8,stock:120,inbound:20,committed:0,lead:14,safety:7,review:7,pack:12,moq:24},'2026-12-30'),
    B.inventoryAnalysis({sku:'S2',daily:8,stock:16,inbound:400,committed:0,lead:14,safety:7,review:7,pack:12,moq:24},'2026-12-30'),
    B.inventoryAnalysis({sku:'S1',daily:8,stock:0,inbound:300,committed:0,lead:14,safety:7,review:7,pack:12,moq:24},'2026-12-30'),
  ];
  assert.deepEqual(B.sortByRisk(list).map(r=>r.stockoutRisk),['现货断货','现货告急','需要补货','库存充足']);
  const po=B.formatPurchaseOrder(list);
  assert.ok(po.includes('S1')&&po.includes('S2')&&po.includes('S3'));
  assert.ok(po.includes('箱')&&po.includes('现货断货'));
  assert.ok(!po.includes('S4'));
  assert.ok(!po.includes('undefined')&&!po.includes('NaN'));
  assert.equal(B.formatPurchaseOrder([list[0]]),'');
});

const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const read=file=>fs.readFileSync(path.join(__dirname,"..",file),"utf8");
test("个人与非商用授权、双语页脚及版本",()=>{
  assert.match(read("LICENSE"),/Personal & Non-Commercial License/);
  assert.ok(read("LICENSE").includes("tianchaodaxing@gmail.com"));
  assert.ok(read("ui.js").includes("个人与非商用免费 · 商用授权联系 "));
  assert.ok(read("ui.js").includes("mailto:tianchaodaxing@gmail.com"));
  assert.ok(read("i18n.js").includes("Free noncommercial use · Licensing"));
  assert.equal(JSON.parse(read("package.json")).version,"1.1.0");
});
test("离线熊猫与本地脚本",()=>{
  const html=read("index.html"),avatar=html.match(/data:image\/png;base64,([^"]+)/)[1];
  assert.equal(crypto.createHash("sha256").update(Buffer.from(avatar,"base64")).digest("hex"),"fd8d593e7527d7b0e12e492ad7e389a3257b41caca16b1ee7453a062fd3971b2");
  assert.doesNotMatch(html+read("app.js")+read("ui.js")+read("style.css"),/(?:src\s*[:=]\s*["']https?:|<link[^>]+href\s*=\s*["']https?:|url\(\s*["']?https?:|@import|fonts\.googleapis|cdn\.)/i);
  assert.match(read("style.css"),/@media print/);
  assert.match(read("style.css"),/#f6f7f9/i);
});
test("界面无演示数据徽标，编辑后来源标签更新",()=>{
  assert.equal(read("ui.js").includes('id: "demo-badge"'),false);
  assert.ok(read("ui.js").includes('id: "source"'));
  assert.ok(read("ui.js").includes("markEdited"));
  assert.ok(read("app.js").includes("U.markEdited()")||read("app.js").includes("isDemo: true"));
});

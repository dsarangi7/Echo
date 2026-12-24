/**
 * Split every Chinese practice line into word tiles for the "Build it" puzzle.
 *
 * Browsers segment Chinese differently (and old WebViews not at all), so the
 * split is made here once and stored in src/data/zh-words.json as
 * { "放门口就行。": ["放", "门口", "就行。"] }. Punctuation stays on the word before it.
 * WORDS keeps together (or apart) what the ICU segmenter gets wrong for these packs.
 *
 *   node scripts/build-word-chunks.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";

const read = (name) => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url), "utf8"));

/** Longest match wins, before the ICU segmenter is asked. Single characters keep pronouns and verbs apart. */
const WORDS = `
我 你 您 请 要 就 先 再 在 请问 请假 要求 您好 把 我们 你们 不要 要刷卡 就行 在家 在开会 在睡觉 在打折 跟我说 跟主管
采购订单 收到 报价单 交期 五百件 这版 起订量 订单号 增值税 专用发票 税号 微信 这张 送货单 寄来 这笔款 月底前 预付款 百分之三十
对账单 重开 装箱单 对上 外箱 贴好 净重 写上 提单号 出来 发到 群里 这票货 快递单号 签收单 回传 待办 负责人 记下来 做完
补上 这一点 标成 待确认 下班前 发出去 文档里 定在 周四 周五前 九点 工牌 补办 这个月 工资条 邮箱里 联系人 会议室 下周一 入职 交到
这条 贴在 公告栏 料号 末四位 幺零四二 最新版 第三版 超差 正负 零点一毫米 国标 图号 写在 标题栏里 左右件 装反 标准件 外购
放在 门前面 到了 上来 快递柜 电梯口 外卖 楼下 进不去 上不去 保温箱里 收货地址 尾号 走了 大门口 北门 上车点 陆家嘴 后备箱 付好 车牌
早茶 取号 等位 服务员 点餐 茶位费 网购 淘宝上 买东西 购物车 华为手机 苹果手机 优惠券 客服 退货 这件 卫衣 怎么样 这双 运动鞋 中号 试试
试一下 这条裙子 尺码 有点儿 蔬菜区 海鲜区 零食区 右转 收银台 结账 送上来 一室一厅 缴费 水电费 物业费 银行卡 高铁票 检票口 取件码
短信里 卖家 专家号 不舒服 饭前 饭后 一个月 一天 医保 地铁站 手机卡 每个月 话费 挂失 人民币 手续费 改签 几号车厢 晚点 出站口 哪边 拿好
还有点 联系不上 搬进来 帮我 帮我们 给我 给您 发你 等我 等您 等你 谢谢您 打你电话 问一下 不太对 能来 看到 拍个照 停一下 换人民币 退吗 退票
美国人 招牌菜 花生 香菜 再见 太好吃了 太客气 请客 小心 便宜点吧 拍张照 明天见 哪里人 喝杯 我家 您家 真香 吃饱 你好 少放点 爬山 扫你的码 会用
含税 这趟车 发我 本人的 打印流水 说一声 快一点 近一点 好几天
`.trim().split(/\s+/).sort((a, b) => b.length - a.length);

const lines = [
  ...read("pack-zh").map((row) => row.zh),
  ...read("coach-scenes").filter((s) => s.lang === "zh").flatMap((s) => s.turns.filter((t) => t.who === "you").map((t) => t.zh)),
  ...read("coach-courses").filter((c) => c.lang === "zh").flatMap((c) => c.lines.map((l) => l.zh)),
];

const seg = new Intl.Segmenter("zh", { granularity: "word" });
/** Particles read better glued to the word before them. */
const GLUE = /^(?:了|吗|的|呢|吧|着|过|们|儿|个)$/u;

function split(line) {
  const ends = [];
  for (const part of seg.segment(line)) ends.push(part.index + part.segment.length);
  const parts = [];
  let at = 0;
  while (at < line.length) {
    const own = WORDS.find((word) => line.startsWith(word, at));
    let end = own ? at + own.length : ends.find((e) => e > at);
    if (!own) for (let i = at + 1; i < end; i++) if (WORDS.some((w) => w.length > 1 && line.startsWith(w, i))) end = i;
    parts.push(line.slice(at, end));
    at = end;
  }
  return parts;
}

const out = {};
for (const line of new Set(lines)) {
  const words = [];
  for (const text of split(line)) {
    const prev = words.length - 1;
    const closed = prev >= 0 && /\p{P}$/u.test(words[prev]);
    if (prev >= 0 && (/^\p{P}+$/u.test(text) || (GLUE.test(text) && !closed))) words[prev] += text;
    else words.push(text);
  }
  out[line] = words;
}

for (const [line, words] of Object.entries(out)) {
  if (words.join("") !== line) throw new Error(`Chunks do not rebuild: ${line}`);
}
writeFileSync(new URL("../src/data/zh-words.json", import.meta.url), `${JSON.stringify(out, null, 0).replaceAll("],", "],\n")}\n`);
for (const words of Object.values(out)) console.log(words.join(" | "));

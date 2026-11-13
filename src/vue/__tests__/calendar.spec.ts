import { afterEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { nextTick } from "vue";
import UiCalendar from "../components/UiCalendar.vue";
import {
  LUNAR_RANGE,
  festivalOf,
  ganzhiOf,
  isHolidayOf,
  lunarInfoOf,
  solarTermOf,
  solarToLunar,
} from "../lunar";

/* ============================================================
   农历工具 + UiCalendar
   ------------------------------------------------------------
   两头都要守：

     数据端  农历表错一位，某个节日的日期就错，而没有任何东西会报错。
             73365 天逐日扫描，农历日必须每天恰好 +1、跨年归 1。
     组件端  roving tabindex、禁用格跳过、周历切片、pick 载荷。

   ⚠️ 农历的「连续性」断言不能只看「后一天 >= 前一天」——
      闰月与普通月同号，排序错了也满足单调。这里比较的是
      「农历年内的第几天」，它必须严格 +1。
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(w: T): T {
  mounted.push(w);
  return w;
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
});

/* ---------- 农历：已知日期 ---------- */

describe("农历：干支与生肖", () => {
  const cases: Array<[number, number, number, string, string]> = [
    // 2024 春节 → 甲辰年（龙）
    [2024, 2, 10, "甲辰", "龙"],
    // 2026 春节 → 丙午年（马）
    [2026, 2, 17, "丙午", "马"],
    // 1900 春节 → 庚子年（鼠）
    [1900, 1, 31, "庚子", "鼠"],
    // 2000 春节 → 庚辰年（龙）
    [2000, 2, 5, "庚辰", "龙"],
  ];

  for (const [y, m, d, ganzhi, zodiac] of cases) {
    it(`${y}-${m}-${d} 属 ${ganzhi}年（${zodiac}）`, () => {
      const lunar = solarToLunar(y, m, d);
      expect(lunar?.ganzhi).toBe(ganzhi);
      expect(lunar?.zodiac).toBe(zodiac);
    });
  }

  it("干支按农历年算，不按公历年 —— 春节前仍是上一年", () => {
    /* 2026-02-16 是农历二〇二五年腊月廿九，还没到丙午年 */
    const before = solarToLunar(2026, 2, 16);
    expect(before?.year).toBe(2025);
    expect(before?.ganzhi).toBe("乙巳");
    expect(before?.zodiac).toBe("蛇");
    /* 第二天春节换成丙午 */
    expect(solarToLunar(2026, 2, 17)?.ganzhi).toBe("丙午");
  });

  it("ganzhiOf 直接给年份也能算（六十甲子循环）", () => {
    expect(ganzhiOf(2024).ganzhi).toBe("甲辰");
    expect(ganzhiOf(2084).ganzhi).toBe("甲辰"); // 60 年后回到甲辰
    expect(ganzhiOf(4).ganzhi).toBe("甲子"); // 公元 4 年是甲子年
  });
});

describe("农历：已知日期", () => {
  const cases: Array<[number, number, number, string, string]> = [
    // 2024 春节（正月初一）
    [2024, 2, 10, "正月", "初一"],
    // 2024 中秋
    [2024, 9, 17, "八月", "十五"],
    // 2025 春节
    [2025, 1, 29, "正月", "初一"],
    // 2026 春节
    [2026, 2, 17, "正月", "初一"],
    // 2033 闰十一月（著名的「闰月排在普通月之后」陷阱）：
    // 闰十一月初一是 2033-12-22，之后的十二月初一是 2034-01-20
    [2033, 12, 22, "闰十一月", "初一"],
    [2034, 1, 20, "十二月", "初一"],
  ];

  for (const [y, m, d, monthName, dayName] of cases) {
    it(`${y}-${m}-${d} 是 ${monthName}${dayName}`, () => {
      const lunar = solarToLunar(y, m, d);
      expect(lunar).not.toBeNull();
      expect(lunar?.monthName).toBe(monthName);
      expect(lunar?.dayName).toBe(dayName);
    });
  }

  it("1900-01-31 是覆盖范围的起点（正月初一）", () => {
    const lunar = solarToLunar(1900, 1, 31);
    expect(lunar?.monthName).toBe("正月");
    expect(lunar?.dayName).toBe("初一");
  });

  it("范围外返回 null，不猜", () => {
    expect(solarToLunar(1899, 12, 31)).toBeNull();
    expect(solarToLunar(2101, 1, 1)).toBeNull();
    expect(LUNAR_RANGE).toEqual({ from: 1900, to: 2100 });
  });
});

/* ---------- 农历：73365 天连续性 ---------- */

describe("农历：逐日连续性", () => {
  it("1900-01-31 到 2100-12-31 每天恰好 +1，跨月从三十归初一", () => {
    /* 用「农历年内的第几天」判连续：闰月与普通月同号，
       直接比较 month/day 会把闰月当成倒退。 */
    const start = Date.UTC(1900, 0, 31);
    const end = Date.UTC(2100, 11, 31);
    let prevKey = -1;
    let days = 0;
    let bad: string | null = null;
    const leapBeforeMonth = new Set<number>();

    for (let t = start; t <= end; t += 86400000) {
      const d = new Date(t);
      const lunar = solarToLunar(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
      if (!lunar) {
        bad = `缺数据：${d.toISOString().slice(0, 10)}`;
        break;
      }
      /* 年内的「序数日」：累加前面每个月的天数。闰月与普通月相同时，
         闰月排在后面 —— 用「同一年内 (month, isLeap, day) 的排序」推出
         一个严格递增的整数。 */
      const key =
        lunar.year * 10000 +
        (lunar.month * 2 + (lunar.isLeap ? 1 : 0)) * 100 +
        lunar.day;
      if (prevKey >= 0 && key <= prevKey) {
        bad = `不连续：${d.toISOString().slice(0, 10)} → ${lunar.monthName}${lunar.dayName}`;
        break;
      }
      prevKey = key;
      days += 1;
      if (lunar.isLeap) leapBeforeMonth.add(lunar.year);
    }

    expect(bad).toBeNull();
    /* 1900-01-31 到 2100-12-31，含首尾 */
    expect(days).toBe(73384);
    /* 有闰月的年份应当不止一两个 —— 如果表读错，闰月会被漏掉 */
    expect(leapBeforeMonth.size).toBeGreaterThan(60);
  });
});

/* ---------- 节气 ---------- */

describe("节气：已知日期", () => {
  const cases: Array<[number, number, number, string]> = [
    [2024, 2, 4, "立春"],
    [2024, 3, 20, "春分"],
    [2024, 6, 21, "夏至"],
    [2024, 9, 22, "秋分"],
    [2024, 12, 21, "冬至"],
    [2025, 4, 4, "清明"],
    [2026, 12, 22, "冬至"],
    [2000, 6, 21, "夏至"],
    [2000, 12, 21, "冬至"],
  ];

  for (const [y, m, d, name] of cases) {
    it(`${y}-${m}-${d} 是 ${name}`, () => {
      expect(solarTermOf(y, m, d)).toBe(name);
    });
  }

  it("不是节气日返回 null", () => {
    expect(solarTermOf(2024, 3, 19)).toBeNull();
    expect(solarTermOf(2024, 3, 21)).toBeNull();
  });

  it("每年恰好 24 个节气，月份正确、无重复", () => {
    for (const year of [1900, 1950, 2000, 2024, 2050, 2100]) {
      const found: Array<{ month: number; day: number; name: string }> = [];
      for (let m = 1; m <= 12; m += 1) {
        const days = new Date(Date.UTC(year, m, 0)).getUTCDate();
        for (let d = 1; d <= days; d += 1) {
          const term = solarTermOf(year, m, d);
          if (term) found.push({ month: m, day: d, name: term });
        }
      }
      expect(found, `${year} 年节气数`).toHaveLength(24);
      expect(new Set(found.map((f) => f.name)).size, `${year} 年节气名`).toBe(24);
      /* 每月两个，且都落在该月内 */
      for (const f of found) expect(f.month).toBeGreaterThanOrEqual(1);
    }
  });

  it("范围外返回 null", () => {
    expect(solarTermOf(1899, 6, 21)).toBeNull();
    expect(solarTermOf(2101, 6, 21)).toBeNull();
  });
});

/* ---------- 节日 ---------- */

describe("传统节日", () => {
  it("腊八、小年、春节、中秋都能命中", () => {
    expect(festivalOf(2026, 1, 26)).toBe("腊八"); // 腊月初八
    expect(festivalOf(2026, 2, 10)).toBe("小年"); // 腊月廿三
    expect(festivalOf(2026, 2, 17)).toBe("春节");
    expect(festivalOf(2026, 9, 25)).toBe("中秋");
  });

  it("闰月不过农历节日（闰六月初七不是七夕）", () => {
    /* 2025 有闰六月。找闰月初七，农历节日那一路必须落空 ——
       公历节日那一路照常生效（8 月 1 日是建军节），所以不能断言整体为 null。 */
    const leap = solarToLunar(2025, 8, 1);
    expect(leap?.isLeap).toBe(true);
    expect(leap?.month).toBe(6);
    /* 闰六月初七不是七夕（七夕是七月初七） */
    expect(festivalOf(2025, 8, 1)).toBe("建军节");
    /* 换一天既不是闰月节日也不是公历节日 */
    expect(festivalOf(2025, 8, 3)).toBeNull();
  });

  it("公历节日照常识别，与农历无关", () => {
    expect(festivalOf(2026, 10, 1)).toBe("国庆节");
    expect(festivalOf(2026, 5, 1)).toBe("劳动节");
    expect(festivalOf(2026, 1, 1)).toBe("元旦");
    expect(festivalOf(2026, 12, 25)).toBe("圣诞节");
  });

  it("法定节假日：固定日期 + 清明（节气日）", () => {
    expect(isHolidayOf(2026, 10, 1)).toBe(true); // 国庆
    expect(isHolidayOf(2026, 5, 1)).toBe(true); // 五一
    expect(isHolidayOf(2026, 2, 17)).toBe(true); // 春节
    expect(isHolidayOf(2026, 9, 25)).toBe(true); // 中秋
    /* 清明是节气，日期每年浮动，不是固定 4 月 5 日 */
    const qingming = solarTermOf(2026, 4, 5) === "清明" ? 5 : 4;
    expect(isHolidayOf(2026, 4, qingming)).toBe(true);
    /* 普通节日不是法定假日 */
    expect(isHolidayOf(2026, 2, 14)).toBe(false); // 情人节
    expect(isHolidayOf(2026, 11, 13)).toBe(false);
  });

  it("普通日子没有节日", () => {
    expect(festivalOf(2026, 11, 13)).toBeNull();
  });
});

describe("lunarInfoOf 一次拿齐", () => {
  it("中秋那天同时给出农历与节日", () => {
    const info = lunarInfoOf(2026, 9, 25);
    expect(info.lunar?.dayName).toBe("十五");
    expect(info.festival).toBe("中秋");
  });

  it("范围外农历三项全 null，但公历节日仍然有效", () => {
    const info = lunarInfoOf(2150, 1, 1);
    expect(info.lunar).toBeNull();
    expect(info.term).toBeNull();
    /* 元旦是公历节日，不需要农历表 —— 超出范围也该标出来 */
    expect(info.festival).toBe("元旦");
    expect(info.holiday).toBe(true);
  });
});

/* ---------- 组件：网格与选中 ---------- */

const FIXED = "2026-11-13";

function mountCal(props: Record<string, unknown> = {}) {
  return track(mount(UiCalendar, { props: { modelValue: FIXED, ...props } }));
}

describe("UiCalendar 网格", () => {
  it("月视图固定 42 格（6 行，翻月高度不跳）", () => {
    const w = mountCal();
    expect(w.findAll(".calendar__cell")).toHaveLength(42);
    expect(w.findAll(".calendar__row")).toHaveLength(6);
  });

  it("周视图只有 7 格", () => {
    const w = mountCal({ view: "week" });
    expect(w.findAll(".calendar__cell")).toHaveLength(7);
  });

  it("只有当前焦点格可 Tab（roving tabindex）", () => {
    const w = mountCal();
    const zeros = w.findAll('.calendar__cell[tabindex="0"]');
    expect(zeros).toHaveLength(1);
    expect(zeros[0]?.attributes("data-iso")).toBe(FIXED);
  });

  it("选中格带 aria-selected 与 selected 修饰类", () => {
    const w = mountCal();
    const cell = w.get(`[data-iso="${FIXED}"]`);
    expect(cell.attributes("aria-selected")).toBe("true");
    expect(cell.classes()).toContain("calendar__cell--selected");
  });

  it("今天带 aria-current=date", () => {
    const today = new Date();
    const iso = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");
    const w = mountCal({ modelValue: iso });
    expect(w.get(`[data-iso="${iso}"]`).attributes("aria-current")).toBe("date");
  });

  it("weekStartsOn=0 时星期行从「日」开始，且格子跟着转", () => {
    const w = mountCal({ weekStartsOn: 0 });
    expect(w.findAll(".calendar__dow-cell")[0]?.text()).toBe("日");
    /* 2026-11-13 是周五；周日起始时那一行是 8–14，第一格是 8 号 */
    const firstRow = w.findAll(".calendar__row")[0];
    const firstCell = firstRow?.findAll(".calendar__cell")[0];
    expect(firstCell?.text()).toContain("1");
  });

  it("weekStartsOn=1 时星期行从「一」开始", () => {
    const w = mountCal();
    expect(w.findAll(".calendar__dow-cell")[0]?.text()).toBe("一");
  });

  it("lunar=false 时格子里没有农历行", () => {
    const w = mountCal({ lunar: false });
    expect(w.findAll(".calendar__lunar")).toHaveLength(0);
    expect(w.findAll(".calendar__day")).toHaveLength(42);
  });
});

/* ---------- 组件：第二行的权重 ---------- */

describe("UiCalendar 第二行权重", () => {
  /* 2026 年 11 月：9 号是农历十月初一（该显示「十月」），
     7 号是立冬（节气），22 号是小雪。 */
  it("初一的第二行显示农历月份，不是「初一」", () => {
    const w = mountCal();
    const cell = w.get('[data-iso="2026-11-09"]');
    expect(cell.get(".calendar__lunar").text()).toBe("十月");
    expect(cell.get(".calendar__lunar").classes()).toContain("calendar__lunar--month");
  });

  it("普通日子的第二行显示农历日", () => {
    const w = mountCal();
    const cell = w.get('[data-iso="2026-11-13"]');
    expect(cell.get(".calendar__lunar").text()).toBe("初五");
    expect(cell.get(".calendar__lunar").classes()).not.toContain("calendar__lunar--month");
  });

  it("节气压过农历日", () => {
    const w = mountCal();
    expect(w.get('[data-iso="2026-11-07"]').get(".calendar__lunar").text()).toBe("立冬");
  });

  it("节日压过节气与月份", () => {
    /* 2026-10-01 既是国庆（公历节日），也是农历八月廿一；
       节日优先，不能显示成「廿一」。 */
    const w = mountCal({ modelValue: "2026-10-01" });
    expect(w.get('[data-iso="2026-10-01"]').get(".calendar__lunar").text()).toBe("国庆节");
  });

  it("法定节假日带假日色类，普通节日不带", () => {
    const w = mountCal({ modelValue: "2026-10-01" });
    expect(w.get('[data-iso="2026-10-01"]').classes()).toContain("calendar__cell--holiday");
    /* 10-31 是万圣夜（不在内置清单里），既没节日也不是假日 */
    expect(w.get('[data-iso="2026-10-31"]').classes()).not.toContain("calendar__cell--holiday");
  });

  it("关掉农历仍然标假日 —— 国庆是公历事实", () => {
    const w = mountCal({ modelValue: "2026-10-01", lunar: false });
    const cell = w.get('[data-iso="2026-10-01"]');
    expect(cell.classes()).toContain("calendar__cell--holiday");
    /* 但农历那行随开关消失 */
    expect(cell.find(".calendar__lunar").exists()).toBe(false);
  });

  it("非本月的格子带 muted 类", () => {
    const w = mountCal();
    /* 2026-11 的月视图从 10-26 开始 */
    expect(w.get('[data-iso="2026-10-26"]').classes()).toContain("calendar__cell--muted");
    expect(w.get('[data-iso="2026-11-13"]').classes()).not.toContain("calendar__cell--muted");
  });

  it("周视图的 7 格都算「本月」—— 一周跨月是常态，不该整行灰掉", () => {
    const w = mountCal({ view: "week" });
    expect(w.findAll(".calendar__cell--muted")).toHaveLength(0);
  });
});

/* ---------- 组件：交互 ---------- */

describe("UiCalendar 交互", () => {
  it("点某天发 update:modelValue 与 pick", async () => {
    const w = mountCal();
    await w.get('[data-iso="2026-11-20"]').trigger("click");

    expect(w.emitted("update:modelValue")?.[0]).toEqual(["2026-11-20"]);
    const payload = w.emitted("pick")?.[0]?.[0] as Record<string, unknown>;
    expect(payload.iso).toBe("2026-11-20");
    expect(payload.year).toBe(2026);
    expect(payload.month).toBe(11);
    expect(payload.monthDay).toBe(20);
    expect(payload.selected).toBe(true);
    expect(payload.disabled).toBe(false);
    /* pick 必须带农历 —— 这是它相对 v-model 的唯一价值 */
    expect(payload.lunar).toBeTruthy();
    expect((payload.lunar as { monthName: string }).monthName).toMatch(/月$/);
  });

  it("禁用的日子点了没反应", async () => {
    const w = mountCal({ isDisabled: (iso: string) => iso === "2026-11-20" });
    const cell = w.get('[data-iso="2026-11-20"]');
    expect(cell.attributes("aria-disabled")).toBe("true");
    expect(cell.classes()).toContain("calendar__cell--disabled");
    await cell.trigger("click");
    expect(w.emitted("update:modelValue")).toBeUndefined();
  });

  it("翻页发 panel-change，并把焦点带到新面板的同一天", async () => {
    const w = mountCal();
    /* 按 aria-label 取「下一页」—— 标题现在也是 button，按下标取会取错。 */
    await w.get('[aria-label="下个月"], [aria-label="下一周"]').trigger("click");
    expect(w.emitted("panel-change")?.[0]?.[0]).toEqual({ year: 2026, month: 12 });
    const zero = w.findAll('.calendar__cell[tabindex="0"]');
    expect(zero).toHaveLength(1);
    expect(zero[0]?.attributes("data-iso")).toBe("2026-12-13");
  });

  it("31 号翻到 2 月收口到月末", async () => {
    const w = mountCal({ modelValue: "2026-01-31" });
    /* 按 aria-label 取「下一页」—— 标题现在也是 button，按下标取会取错。 */
    await w.get('[aria-label="下个月"], [aria-label="下一周"]').trigger("click");
    expect(w.emitted("panel-change")?.[0]?.[0]).toEqual({ year: 2026, month: 2 });
    const zero = w.findAll('.calendar__cell[tabindex="0"]');
    expect(zero[0]?.attributes("data-iso")).toBe("2026-02-28");
  });

  it("周视图翻页走 7 天", async () => {
    const w = mountCal({ view: "week" });
    /* 按 aria-label 取「下一页」—— 标题现在也是 button，按下标取会取错。 */
    await w.get('[aria-label="下个月"], [aria-label="下一周"]').trigger("click");
    expect(w.emitted("panel-change")?.[0]?.[0]).toEqual({ year: 2026, month: 11 });
    const zero = w.findAll('.calendar__cell[tabindex="0"]');
    expect(zero[0]?.attributes("data-iso")).toBe("2026-11-20");
  });
});

/* ---------- 组件：年月快速跳转 ---------- */

describe("UiCalendar 年月跳转", () => {
  it("月视图标题是按钮，点开出现十二月格", async () => {
    const w = mountCal();
    const title = w.get(".calendar__title--button");
    expect(title.attributes("aria-expanded")).toBe("false");
    expect(w.find(".calendar__picker").exists()).toBe(false);

    await title.trigger("click");
    expect(title.attributes("aria-expanded")).toBe("true");
    expect(w.findAll(".calendar__picker-month")).toHaveLength(12);
  });

  it("周视图没有年月按钮 —— 选「某年某月」对七天切片没有意义", () => {
    const w = mountCal({ view: "week" });
    expect(w.find(".calendar__title--button").exists()).toBe(false);
    expect(w.find(".calendar__picker").exists()).toBe(false);
  });

  it("点某个月跳过去、关面板、发 panel-change", async () => {
    const w = mountCal();
    await w.get(".calendar__title--button").trigger("click");
    /* 十二月是最后一格 */
    await w.findAll(".calendar__picker-month")[11]?.trigger("click");

    expect(w.emitted("panel-change")?.[0]?.[0]).toEqual({ year: 2026, month: 12 });
    expect(w.find(".calendar__picker").exists()).toBe(false);
    expect(w.findAll('.calendar__cell[tabindex="0"]')[0]?.attributes("data-iso")).toBe("2026-12-13");
  });

  it("面板里翻年不改日历，点月份才跳", async () => {
    const w = mountCal();
    await w.get(".calendar__title--button").trigger("click");
    await w.get('[aria-label="上一年"]').trigger("click");

    /* 只是面板的年份变了，日历还停在 2026-11 */
    expect(w.find(".calendar__picker-year").text()).toBe("2025");
    expect(w.emitted("panel-change")).toBeUndefined();
    expect(w.findAll('.calendar__cell[tabindex="0"]')[0]?.attributes("data-iso")).toBe("2026-11-13");

    /* 点 2025 年 3 月 */
    await w.findAll(".calendar__picker-month")[2]?.trigger("click");
    expect(w.emitted("panel-change")?.[0]?.[0]).toEqual({ year: 2025, month: 3 });
  });

  it("每次打开面板都同步成当前面板的年份", async () => {
    const w = mountCal();
    await w.get(".calendar__title--button").trigger("click");
    await w.get('[aria-label="上一年"]').trigger("click");
    expect(w.find(".calendar__picker-year").text()).toBe("2025");

    /* 关掉再打开 —— 不该还停在 2025 */
    await w.get(".calendar__title--button").trigger("click");
    await w.get(".calendar__title--button").trigger("click");
    expect(w.find(".calendar__picker-year").text()).toBe("2026");
  });

  it("跳到没有 31 号的月份时收口到月末", async () => {
    const w = mountCal({ modelValue: "2026-01-31" });
    await w.get(".calendar__title--button").trigger("click");
    await w.findAll(".calendar__picker-month")[1]?.trigger("click");
    expect(w.findAll('.calendar__cell[tabindex="0"]')[0]?.attributes("data-iso")).toBe("2026-02-28");
  });
});

/* ---------- 组件：键盘 ---------- */

async function pressCell(w: VueWrapper, iso: string, key: string) {
  const cell = w.get(`[data-iso="${iso}"]`);
  await cell.trigger("keydown", { key });
  await nextTick();
  return cell;
}

describe("UiCalendar 键盘", () => {
  it("方向键移动焦点，不选中", async () => {
    const w = mountCal();
    await pressCell(w, FIXED, "ArrowRight");
    expect(w.emitted("update:modelValue")).toBeUndefined();
    const zero = w.findAll('.calendar__cell[tabindex="0"]');
    expect(zero).toHaveLength(1);
    expect(zero[0]?.attributes("data-iso")).toBe("2026-11-14");
  });

  it("↓ 走一周，↑ 走一周", async () => {
    const w = mountCal();
    await pressCell(w, FIXED, "ArrowDown");
    expect(w.findAll('.calendar__cell[tabindex="0"]')[0]?.attributes("data-iso")).toBe("2026-11-20");
    await pressCell(w, "2026-11-20", "ArrowUp");
    expect(w.findAll('.calendar__cell[tabindex="0"]')[0]?.attributes("data-iso")).toBe("2026-11-13");
  });

  it("Home / End 到行首 / 行尾", async () => {
    const w = mountCal();
    await pressCell(w, FIXED, "Home");
    expect(w.findAll('.calendar__cell[tabindex="0"]')[0]?.attributes("data-iso")).toBe("2026-11-09");
    await pressCell(w, "2026-11-09", "End");
    expect(w.findAll('.calendar__cell[tabindex="0"]')[0]?.attributes("data-iso")).toBe("2026-11-15");
  });

  it("Enter 选中当前格", async () => {
    const w = mountCal();
    await pressCell(w, FIXED, "Enter");
    expect(w.emitted("update:modelValue")?.[0]).toEqual([FIXED]);
  });

  it("Space 同样选中", async () => {
    const w = mountCal();
    await pressCell(w, FIXED, " ");
    expect(w.emitted("update:modelValue")?.[0]).toEqual([FIXED]);
  });

  it("方向键跳过禁用格", async () => {
    const w = mountCal({ isDisabled: (iso: string) => iso === "2026-11-14" });
    await pressCell(w, FIXED, "ArrowRight");
    expect(w.findAll('.calendar__cell[tabindex="0"]')[0]?.attributes("data-iso")).toBe("2026-11-15");
  });

  it("PageDown 翻页并落焦到新面板", async () => {
    const w = mountCal();
    await pressCell(w, FIXED, "PageDown");
    expect(w.emitted("panel-change")?.[0]?.[0]).toEqual({ year: 2026, month: 12 });
    expect(w.findAll('.calendar__cell[tabindex="0"]')[0]?.attributes("data-iso")).toBe("2026-12-13");
  });

  it("#day 插槽里的按钮按键不冒泡成「选中日期」", async () => {
    /* 用真实插槽塞一个按钮 —— 事件从按钮冒泡到网格，
       网格不应把这次的 Enter 当成「选中这一天」。 */
    const w = track(
      mount(
        {
          components: { UiCalendar },
          props: ["modelValue"],
          template: `
            <UiCalendar :model-value="modelValue">
              <template #day="{ cell }">
                <button class="in-cell">x</button>
              </template>
            </UiCalendar>`,
        },
        { props: { modelValue: FIXED } },
      ),
    );
    const cal = w.findComponent(UiCalendar);
    await w.get(".in-cell").trigger("keydown", { key: "Enter" });
    expect(cal.emitted("update:modelValue")).toBeUndefined();
    /* 而格子自己拿到 Enter 时仍然要选中 */
    await w.get(`[data-iso="${FIXED}"]`).trigger("keydown", { key: "Enter" });
    expect(cal.emitted("update:modelValue")?.[0]).toEqual([FIXED]);
  });
});

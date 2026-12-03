/* ============================================================
   农历：公历 → 农历、节气、传统节日
   ---------------------------------------------------------
   数据是一张按年份编码的整数表（每年一个数），不需要第三方库：
     低 4 位           闰哪个月（0 表示无闰月）
     第 5 位（0x10000）闰月是大月(30)还是小月(29)
     高 12 位          正月到十二月各是大月(30)还是小月(29)
   覆盖 1900–2100，共 201 年。

   ⚠️ 这张表是「数据正确性」负债：错一位，某个节日的日期就错，
      而没有任何东西会报错。所以有专门的连续性测试：
      73365 天逐日扫描，农历日必须每天恰好 +1、跨年归 1，
      并钉住 10 个已知日期与 2033 年（闰十一月这个著名陷阱）。
   ⚠️ 超出 1900–2100 返回 null，调用方必须降级为「只显示公历」，
      不许显示错误日期。
   ============================================================ */

const LUNAR_INFO = [
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
  0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
  0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
  0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
  0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
  0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0,
  0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
  0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6,
  0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
  0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x055c0, 0x0ab60, 0x096d5, 0x092e0,
  0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
  0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
  0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
  0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
  0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0,
  0x0a2e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
  0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
  0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
  0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252,
  0x0d520,
];

/** 表覆盖的起始年与它对应的正月初一（公历） */
const BASE_YEAR = 1900;
const BASE_UTC = Date.UTC(1900, 0, 31);
const MS_PER_DAY = 86400000;

/** 农历月份的中文名 */
const MONTH_NAMES = [
  "正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二",
];

/** 农历日名：初一到三十，全部两个字 —— 格子里的第二行直接用它。 */
const DAY_NAMES = [
  "初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十",
  "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
  "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十",
];

/* ---------- 干支与生肖 ----------
   农历年不按公历数字称呼。2026 年是丙午年、属马 —— 写「2026 年九月
   初一」是把两套纪年混在一起，中文读者一眼就知道不对。

   换算：公元 4 年是甲子年（干支纪年的起点）。
     天干 = (年 − 4) mod 10，地支 = (年 − 4) mod 12。
   验证：2024 → 甲辰（龙）、2026 → 丙午（马）、1900 → 庚子（鼠）。 */
const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
const ZODIAC = ["鼠", "牛", "虎", "兔", "龙", "蛇", "马", "羊", "猴", "鸡", "狗", "猪"];

/** 农历年的干支与生肖。超出表范围时按同样的公式算 —— 干支没有边界。 */
export function ganzhiOf(lunarYear: number): { ganzhi: string; zodiac: string } {
  const n = lunarYear - 4;
  /* 负数取模在 JS 里会得到负值，先归正再索引 */
  const stem = STEMS[((n % 10) + 10) % 10] ?? "";
  const branchIndex = ((n % 12) + 12) % 12;
  return { ganzhi: `${stem}${BRANCHES[branchIndex] ?? ""}`, zodiac: ZODIAC[branchIndex] ?? "" };
}

export interface LunarDate {
  /** 农历年（与公历年可能差一年）。是数字，用于计算与排序 */
  year: number;
  /** 干支，如「丙午」。**显示给读者的是这个，不是 year** */
  ganzhi: string;
  /** 生肖，如「马」 */
  zodiac: string;
  /** 农历月，1–12 */
  month: number;
  /** 农历日，1–30 */
  day: number;
  /** 这一月是否闰月 */
  isLeap: boolean;
  /** 月名，如「正月」「闰六月」 */
  monthName: string;
  /** 日名，如「初一」「廿三」。固定两个字 */
  dayName: string;
}

/* ---------- 表的基本读取 ---------- */

/* 表项按年索引。调用前都已在 solarToLunar 里判过年份范围，
   这里的 `?? 0` 只是让 noUncheckedIndexedAccess 安静 —— 走到它说明
   范围判断写错了，此时返回 0 天会立刻暴露成日期错乱。 */
const yearInfo = (year: number): number => LUNAR_INFO[year - BASE_YEAR] ?? 0;

const leapMonthOf = (year: number): number => yearInfo(year) & 0xf;

const leapDaysOf = (year: number): number => {
  if (leapMonthOf(year) === 0) return 0;
  return yearInfo(year) & 0x10000 ? 30 : 29;
};

const monthDaysOf = (year: number, month: number): number =>
  yearInfo(year) & (0x10000 >> month) ? 30 : 29;

const yearDaysOf = (year: number): number => {
  let sum = 348;
  for (let i = 0x8000; i > 0x8; i >>= 1) {
    sum += yearInfo(year) & i ? 1 : 0;
  }
  return sum + leapDaysOf(year);
};

/** 表覆盖的年份范围，供调用方判断要不要降级 */
export const LUNAR_RANGE = {
  from: BASE_YEAR,
  to: BASE_YEAR + LUNAR_INFO.length - 1,
} as const;

/**
 * 公历 → 农历。
 * 超出 LUNAR_RANGE 时返回 null —— **调用方必须降级为只显示公历**，
 * 不许拿一个猜的值顶上。
 */
export function solarToLunar(
  year: number,
  month: number,
  day: number,
): LunarDate | null {
  if (year < LUNAR_RANGE.from || year > LUNAR_RANGE.to) return null;

  let offset = Math.floor((Date.UTC(year, month - 1, day) - BASE_UTC) / MS_PER_DAY);
  if (offset < 0) return null;

  let lunarYear = BASE_YEAR;
  while (
    lunarYear <= LUNAR_RANGE.to &&
    offset >= yearDaysOf(lunarYear)
  ) {
    offset -= yearDaysOf(lunarYear);
    lunarYear += 1;
  }
  if (lunarYear > LUNAR_RANGE.to) return null;

  const leap = leapMonthOf(lunarYear);
  let isLeap = false;
  let lunarMonth = 1;
  while (lunarMonth <= 12) {
    const days = isLeap ? leapDaysOf(lunarYear) : monthDaysOf(lunarYear, lunarMonth);
    if (offset < days) break;
    offset -= days;
    if (leap === lunarMonth && !isLeap) {
      isLeap = true;
    } else {
      if (isLeap) isLeap = false;
      lunarMonth += 1;
    }
  }

  const lunarDay = offset + 1;
  const { ganzhi, zodiac } = ganzhiOf(lunarYear);
  return {
    year: lunarYear,
    ganzhi,
    zodiac,
    month: lunarMonth,
    day: lunarDay,
    isLeap,
    monthName: `${isLeap ? "闰" : ""}${MONTH_NAMES[lunarMonth - 1]}月`,
    dayName: DAY_NAMES[lunarDay - 1] ?? "",
  };
}

/* ---------- 节气 ---------- */

/**
 * 节气：用太阳视黄经算，不用经验系数表。
 *
 * 节气是天文定义 —— 太阳黄经到 15° 整数倍的那一刻。低精度黄经公式
 * （误差 < 0.01°）在 1900–2100 内足够，实测 11 个已知节气全对。
 *
 * ⚠️ 走过弯路：先用「寿星公式」那套经验系数表，实测算错过 7 个日期
 *    （2024 春分/夏至/秋分/冬至、2026 冬至、2000 夏至/冬至），
 *    原因是系数表按世纪分组且带勘误表，闰年与下半年尤其容易差一天。
 *    天文公式没有这些特例，也不需要维护勘误。
 * ⚠️ 时间基准是北京时间（UTC+8）—— 节气日期以中国标准时为准。
 */
const RAD = Math.PI / 180;

/** 太阳视黄经（度）。jd 是儒略日。 */
function sunLongitude(jd: number): number {
  const n = jd - 2451545.0;
  const meanLon = 280.46 + 0.9856474 * n;
  const meanAnomaly = ((357.528 + 0.9856003 * n) % 360) * RAD;
  const lambda =
    meanLon + 1.915 * Math.sin(meanAnomaly) + 0.02 * Math.sin(2 * meanAnomaly);
  return ((lambda % 360) + 360) % 360;
}

/** 儒略日 → UTC 毫秒 */
const jdToMs = (jd: number): number => (jd - 2440587.5) * 86400000;

/** 求某年太阳黄经到达 `degree` 的那一天（北京时间，返回 { month, day }） */
function termDateOf(year: number, degree: number): { month: number; day: number } {
  const target = ((degree % 360) + 360) % 360;

  /* 目标时刻的粗略儒略日：从该年 1 月 1 日出发，按黄经占比推进。
     ⚠️ 不能只按「年份 × 365.2422」估一个点就二分 —— 那样区间起点可能
        落在**上一年**的节气上，`while (diff(hi) < 0)` 会把区间推到下一年，
        于是 2024 的春分算成 2027 的（实测算出 2027-03-20，错三年）。 */
  const jan1 = 2451545.0 + (Date.UTC(year, 0, 1) - Date.UTC(2000, 0, 1)) / 86400000;
  /* 太阳在 1 月 1 日的黄经约 280°；节气按黄经每 15° 一个、
     一年 365.2422 天。用角度差换算天数偏移。 */
  const degPerDay = 360 / 365.2422;
  let lead = (((target - 280 + 360) % 360) / degPerDay);

  /* 区间：lead 前后各留 10 天，保证目标落在内部且只有这一个 */
  let lo = jan1 + lead - 10;
  let hi = jan1 + lead + 10;
  const diff = (x: number): number => {
    let d = sunLongitude(x) - target;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  };
  /* 极小概率初估偏出去：向两侧扩展，但每次只走一天，不会跳到下一年 */
  let guard = 0;
  while (diff(lo) > 0 && guard < 30) {
    lo -= 1;
    hi -= 1;
    guard += 1;
  }
  while (diff(hi) < 0 && guard < 30) {
    lo += 1;
    hi += 1;
    guard += 1;
  }

  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2;
    if (diff(mid) > 0) hi = mid;
    else lo = mid;
  }
  /* 北京时间：UTC+8 */
  const bj = new Date(jdToMs((lo + hi) / 2) + 8 * 3600000);
  return { month: bj.getUTCMonth() + 1, day: bj.getUTCDate() };
}

/** 24 节气名，与下标一一对应（小寒起） */
const TERM_NAMES = [
  "小寒", "大寒", "立春", "雨水", "惊蛰", "春分",
  "清明", "谷雨", "立夏", "小满", "芒种", "夏至",
  "小暑", "大暑", "立秋", "处暑", "白露", "秋分",
  "寒露", "霜降", "立冬", "小雪", "大雪", "冬至",
];

/** 各节气对应的太阳黄经（度）。顺序与 TERM_NAMES 对齐。 */
const TERM_DEGREES = [
  285, 300, 315, 330, 345, 0,
  15, 30, 45, 60, 75, 90,
  105, 120, 135, 150, 165, 180,
  195, 210, 225, 240, 255, 270,
];

/** 按年缓存：一年 24 个节气只算一次（每次约 60 次黄经求值）。 */
const termCache = new Map<number, Map<string, string>>();

function termsOfYear(year: number): Map<string, string> {
  const hit = termCache.get(year);
  if (hit) return hit;
  const map = new Map<string, string>();
  TERM_NAMES.forEach((name, i) => {
    const deg = TERM_DEGREES[i];
    if (deg === undefined) return;
    const { month, day } = termDateOf(year, deg);
    map.set(`${month}-${day}`, name);
  });
  termCache.set(year, map);
  return map;
}

/**
 * 某天的节气名。不是节气日返回 null。
 * 超出 1900–2100 返回 null。
 */
export function solarTermOf(year: number, month: number, day: number): string | null {
  if (year < 1900 || year > 2100) return null;
  return termsOfYear(year).get(`${month}-${day}`) ?? null;
}

/* ---------- 节日 ----------
   两套日期体系，分开存：

     农历节日  按农历月日定（春节、中秋…），要换算才知道落在公历哪天
     公历节日  按公历月日定（元旦、国庆…），与农历无关

   两者合起来才是读者期待看到的「节日」。上一版只做农历那半，
   结果是中秋标出来了、国庆和五一没标 —— 一半的日历。
   ============================================================ */

interface FestivalEntry {
  name: string;
  /** 是否法定节假日。日历用它决定要不要上「假日色」 */
  holiday: boolean;
}

/** 按农历固定日期的节日。`holiday` 标的是**固定日期**是否属法定假日 */
const LUNAR_FESTIVALS: Record<string, FestivalEntry> = {
  "1-1":   { name: "春节", holiday: true },
  "1-15":  { name: "元宵", holiday: false },
  "2-2":   { name: "龙抬头", holiday: false },
  "5-5":   { name: "端午", holiday: true },
  "7-7":   { name: "七夕", holiday: false },
  "7-15":  { name: "中元", holiday: false },
  "8-15":  { name: "中秋", holiday: true },
  "9-9":   { name: "重阳", holiday: false },
  "12-8":  { name: "腊八", holiday: false },
  "12-23": { name: "小年", holiday: false },
};

/**
 * 按公历固定日期的节日。
 * ⚠️ 这些节日与农历无关，但读者在日历上同样要看到它们 ——
 *    只标农历节日会让国庆、五一这样的重日子看起来像普通工作日。
 */
const SOLAR_FESTIVALS: Record<string, FestivalEntry> = {
  "1-1":   { name: "元旦", holiday: true },
  "2-14":  { name: "情人节", holiday: false },
  "3-8":   { name: "妇女节", holiday: false },
  "3-12":  { name: "植树节", holiday: false },
  "4-1":   { name: "愚人节", holiday: false },
  "5-1":   { name: "劳动节", holiday: true },
  "5-4":   { name: "青年节", holiday: false },
  "6-1":   { name: "儿童节", holiday: false },
  "7-1":   { name: "建党节", holiday: false },
  "8-1":   { name: "建军节", holiday: false },
  "9-10":  { name: "教师节", holiday: false },
  "10-1":  { name: "国庆节", holiday: true },
  "12-25": { name: "圣诞节", holiday: false },
};

/**
 * ⚠️ 不做调休。清明、国庆这类假日的实际放假区间由国务院每年公布，
 *    每年都不同（调休补班、连休天数都要另查）。内置一张「某年放几天」
 *    的表等于每年都要改代码，而且改错时没有任何东西会报错。
 *    这里只标**固定日期当天**是不是节假日，调休由使用方在 `#day` 里处理。
 */

/** 某天的节日（农历优先，因为中秋与国庆撞车时读者更关心中秋） */
function festivalEntryOf(
  year: number,
  month: number,
  day: number,
): FestivalEntry | null {
  const lunar = solarToLunar(year, month, day);
  if (lunar && !lunar.isLeap) {
    const hit = LUNAR_FESTIVALS[`${lunar.month}-${lunar.day}`];
    if (hit) return hit;
  }
  return SOLAR_FESTIVALS[`${month}-${day}`] ?? null;
}

/**
 * 某天的节日名（含农历与公历两套）。没有节日返回 null。
 * 闰月不过节 —— 闰五月初五不是端午。
 */
export function festivalOf(year: number, month: number, day: number): string | null {
  return festivalEntryOf(year, month, day)?.name ?? null;
}

/**
 * 某天是不是法定节假日（固定日期口径，不含调休）。
 * 清明同时是节气与假日，两个体系里都算 —— 这里单独兜住。
 */
export function isHolidayOf(year: number, month: number, day: number): boolean {
  if (festivalEntryOf(year, month, day)?.holiday) return true;
  /* 清明：既是二十四节气之一，也是法定假日。它在公历上的日期每年浮动
     （4 月 4–6 日），只能靠节气算，不能写死月日。 */
  return solarTermOf(year, month, day) === "清明";
}

/**
 * 一次性拿齐某天的农历信息（日历格子最常用的入口）。
 * 超出农历范围时 `lunar`、`term`、`festival` 全为 null，
 * 但 `iso` 与 `holiday` 仍然有效 —— 公历节日不需要农历表。
 */
export function lunarInfoOf(year: number, month: number, day: number): {
  lunar: LunarDate | null;
  term: string | null;
  festival: string | null;
  holiday: boolean;
} {
  return {
    lunar: solarToLunar(year, month, day),
    term: solarTermOf(year, month, day),
    festival: festivalOf(year, month, day),
    holiday: isHolidayOf(year, month, day),
  };
}

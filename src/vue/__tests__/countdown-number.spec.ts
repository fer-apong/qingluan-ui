import { describe, expect, it, vi, afterEach } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { nextTick } from "vue";
import UiCountdown from "../components/UiCountdown.vue";
import UiNumberAnimation from "../components/UiNumberAnimation.vue";

/* ============================================================
   倒计时与数值动画
   ------------------------------------------------------------
   ⚠️ 只断言结构与文本，不断言像素 —— happy-dom 没有真实布局。
   ⚠️ 时间相关一律用假的 Date.now 与手动 rAF：
      真等一秒会让测试慢一个数量级，而且在 CI 上不稳。
   ============================================================ */

const mounted: VueWrapper[] = [];
function track<T extends VueWrapper>(w: T): T {
  mounted.push(w);
  return w;
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("UiCountdown", () => {
  /* 组件在挂载时读一次 Date.now()，之后按差值重算。
     打桩一个可推进的时钟，测试就不受真实时间影响。 */
  function clock(start: number) {
    let now = start;
    const stub = vi.spyOn(Date, "now").mockImplementation(() => now);
    return {
      advance(ms: number) {
        now += ms;
      },
      restore() {
        stub.mockRestore();
      },
    };
  }

  it("挂载前不显示数字，挂载后才开始走", async () => {
    const c = clock(1_700_000_000_000);
    const w = track(
      mount(UiCountdown, {
        props: { target: 1_700_000_000_000 + 90_000 },
      }),
    );
    /* 首帧是占位符（SSR 语义），onMounted 之后才是真实数字 */
    expect(w.text()).toContain("--:--:--");
    await nextTick();
    expect(w.text()).toContain("00:01:30");
    c.restore();
  });

  it("超过 24 小时时带上天数", async () => {
    const c = clock(1_700_000_000_000);
    const w = track(
      mount(UiCountdown, {
        props: { target: 1_700_000_000_000 + 2 * 86400_000 + 3 * 3600_000 + 4 * 60_000 + 5_000 },
      }),
    );
    await nextTick();
    expect(w.text()).toContain("天");
    expect(w.text()).toContain("03:04:05");
    c.restore();
  });

  it("format=dhms 时 0 天也写出来", async () => {
    const c = clock(1_700_000_000_000);
    const w = track(
      mount(UiCountdown, {
        props: { target: 1_700_000_000_000 + 3_600_000, format: "dhms" },
      }),
    );
    await nextTick();
    expect(w.text()).toContain("0");
    expect(w.text()).toContain("01:00:00");
    c.restore();
  });

  it("target 已过期：立刻落 0 并触发一次 finish", async () => {
    const c = clock(1_700_000_000_000);
    const w = track(
      mount(UiCountdown, { props: { target: 1_700_000_000_000 - 1 } }),
    );
    await nextTick();
    expect(w.text()).toContain("00:00:00");
    expect(w.emitted("finish")).toHaveLength(1);
    c.restore();
  });

  it("走到 0 时 finish 只触发一次", async () => {
    vi.useFakeTimers();
    const c = clock(1_700_000_000_000);
    const w = track(
      mount(UiCountdown, { props: { target: 1_700_000_000_000 + 2_000 } }),
    );
    expect(w.emitted("finish")).toBeUndefined();

    c.advance(3_000);
    /* 推进假定时器让下一次 tick 跑起来 */
    await vi.advanceTimersByTimeAsync(1_500);
    await nextTick();

    expect(w.emitted("finish")).toHaveLength(1);

    /* 再推一段时间，不应再触发 */
    c.advance(5_000);
    await vi.advanceTimersByTimeAsync(3_000);
    await nextTick();
    expect(w.emitted("finish")).toHaveLength(1);
    c.restore();
  });

  it("改 target 到未来会重新计时", async () => {
    const c = clock(1_700_000_000_000);
    const w = track(
      mount(UiCountdown, { props: { target: 1_700_000_000_000 - 1 } }),
    );
    expect(w.emitted("finish")).toHaveLength(1);

    await w.setProps({ target: 1_700_000_000_000 + 65_000 });
    await nextTick();
    expect(w.text()).toContain("00:01:05");
    expect(w.text()).not.toContain("--");
    c.restore();
  });

  it("首帧就过期时不播报", async () => {
    const c = clock(1_700_000_000_000);
    const w = track(
      mount(UiCountdown, { props: { target: 1_700_000_000_000 - 1 } }),
    );
    const live = w.find('[role="status"]');
    expect(live.text()).toBe("");
    c.restore();
  });

  it("正常走完时播报一次", async () => {
    vi.useFakeTimers();
    const c = clock(1_700_000_000_000);
    const w = track(
      mount(UiCountdown, { props: { target: 1_700_000_000_000 + 1_000 } }),
    );
    c.advance(2_000);
    await vi.advanceTimersByTimeAsync(1_500);
    await nextTick();
    expect(w.find('[role="status"]').text()).toContain("倒计时结束");
    c.restore();
  });

  it("announce=false 时不播报", async () => {
    vi.useFakeTimers();
    const c = clock(1_700_000_000_000);
    const w = track(
      mount(UiCountdown, {
        props: { target: 1_700_000_000_000 + 1_000, announce: false },
      }),
    );
    c.advance(2_000);
    await vi.advanceTimersByTimeAsync(1_500);
    await nextTick();
    expect(w.find('[role="status"]').text()).toBe("");
    c.restore();
  });

  it("根元素是 role=timer 且 aria-live=off", () => {
    const c = clock(1_700_000_000_000);
    const w = track(
      mount(UiCountdown, { props: { target: 1_700_000_000_000 + 60_000 } }),
    );
    const root = w.find(".countdown");
    expect(root.attributes("role")).toBe("timer");
    expect(root.attributes("aria-live")).toBe("off");
    c.restore();
  });

  it("label 渲染成仅读屏可见的前缀，不覆盖数字", async () => {
    const c = clock(1_700_000_000_000);
    const w = track(
      mount(UiCountdown, {
        props: { target: 1_700_000_000_000 + 60_000, label: "订单剩余支付时间" },
      }),
    );
    await nextTick();
    expect(w.find(".u-sr-only").text()).toBe("订单剩余支付时间");
    expect(w.find(".countdown").attributes("aria-label")).toBeUndefined();
    expect(w.text()).toContain("00:01:00");
    c.restore();
  });

  it("插槽拿到拆好的时分秒，并覆盖默认文本", async () => {
    const c = clock(1_700_000_000_000);
    const w = track(
      mount(UiCountdown, {
        props: { target: 1_700_000_000_000 + 3_725_000 },
        slots: {
          default: ({ hours, minutes, seconds }: Record<string, number>) =>
            `H${hours}M${minutes}S${seconds}`,
        },
      }),
    );
    await nextTick();
    expect(w.text()).toContain("H1M2S5");
    c.restore();
  });

  it("now 属性可以接管当前时间（对齐服务器时钟）", async () => {
    /* 本机时钟故意偏 10 分钟，now 返回服务器时间 */
    vi.spyOn(Date, "now").mockReturnValue(1_700_000_000_000 + 600_000);
    const w = track(
      mount(UiCountdown, {
        props: {
          target: 1_700_000_000_000 + 120_000,
          now: () => 1_700_000_000_000,
        },
      }),
    );
    /* 按服务器时间算还剩 2 分钟 */
    await nextTick();
    expect(w.text()).toContain("00:02:00");
  });

  it("卸载后清掉定时器，不再触发 finish", async () => {
    vi.useFakeTimers();
    const c = clock(1_700_000_000_000);
    const w = mount(UiCountdown, {
      props: { target: 1_700_000_000_000 + 1_000 },
    });
    w.unmount();
    c.advance(5_000);
    await vi.advanceTimersByTimeAsync(3_000);
    expect(w.emitted("finish")).toBeUndefined();
    c.restore();
  });
});

describe("UiNumberAnimation", () => {
  /* rAF 手动驱动：回调存在队列里，测试自己给时间戳。
     直接调用回调等价于「过了 ts 毫秒」。 */
  function frames() {
    const queue: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      queue.push(cb);
      return queue.length;
    });
    vi.stubGlobal("cancelAnimationFrame", () => {
      queue.length = 0;
    });
    return {
      /** 跑一帧，时间戳由调用方给 */
      step(ts: number) {
        const pending = queue.splice(0, queue.length);
        pending.forEach((cb) => cb(ts));
      },
      count: () => queue.length,
    };
  }

  it("不传 from：直接渲染终值，不播动画", async () => {
    const f = frames();
    const w = track(mount(UiNumberAnimation, { props: { to: 12480 } }));
    await nextTick();
    expect(w.text()).toBe("12,480");
    expect(f.count()).toBe(0);
  });

  it("传 from：从起点开始，播完落终值并触发一次 finish", async () => {
    const f = frames();
    const w = track(
      mount(UiNumberAnimation, { props: { from: 0, to: 1000, duration: 100 } }),
    );
    await nextTick();
    expect(w.text()).toBe("0");

    f.step(0); // 记起点
    await nextTick();
    f.step(50); // 中途
    await nextTick();
    const mid = Number(w.text().replace(/[^\d]/g, ""));
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1000);

    f.step(120); // 超过时长
    await nextTick();
    expect(w.text()).toBe("1,000");
    expect(w.emitted("finish")).toHaveLength(1);
  });

  it("from === to：立即 finish，不跳舞", async () => {
    const f = frames();
    const w = track(
      mount(UiNumberAnimation, { props: { from: 42, to: 42 } }),
    );
    expect(w.text()).toBe("42");
    expect(w.emitted("finish")).toHaveLength(1);
    expect(f.count()).toBe(0);
  });

  it("duration: 0 直接落终值并 finish", async () => {
    const f = frames();
    const w = track(
      mount(UiNumberAnimation, { props: { from: 0, to: 500, duration: 0 } }),
    );
    await nextTick();
    expect(w.text()).toBe("500");
    expect(w.emitted("finish")).toHaveLength(1);
    expect(f.count()).toBe(0);
  });

  it("from > to 也能从大数滚到小数", async () => {
    const f = frames();
    const w = track(
      mount(UiNumberAnimation, { props: { from: 100, to: 0, duration: 100 } }),
    );
    await nextTick();
    f.step(0);
    await nextTick();
    f.step(150);
    await nextTick();
    expect(w.text()).toBe("0");
    expect(w.emitted("finish")).toHaveLength(1);
  });

  it("目标值在动画中变化：从当前值继续，不回到起点", async () => {
    const f = frames();
    const w = track(
      mount(UiNumberAnimation, { props: { from: 0, to: 1000, duration: 100 } }),
    );
    f.step(0);
    await nextTick();
    f.step(50);
    await nextTick();
    const mid = Number(w.text().replace(/[^\d]/g, ""));

    await w.setProps({ to: 2000 });
    await nextTick();
    /* 不是从 0 重新开始：新的一段从当前显示值起步 */
    f.step(60); // 新动画第一帧记起点
    await nextTick();
    const afterRestart = Number(w.text().replace(/[^\d]/g, ""));
    expect(afterRestart).toBeGreaterThanOrEqual(mid);
    expect(afterRestart).toBeLessThan(2000);

    f.step(200);
    await nextTick();
    expect(w.text()).toBe("2,000");
  });

  it("播完之后改 to：直接换字，不重播", async () => {
    const f = frames();
    const w = track(
      mount(UiNumberAnimation, { props: { from: 0, to: 100, duration: 50 } }),
    );
    await nextTick();
    f.step(0);
    await nextTick();
    f.step(100);
    await nextTick();
    expect(w.text()).toBe("100");

    await w.setProps({ to: 300 });
    await nextTick();
    expect(w.text()).toBe("300");
    expect(f.count()).toBe(0);
  });

  it("precision 与 separator 生效", async () => {
    const f = frames();
    const w = track(
      mount(UiNumberAnimation, {
        props: { to: 1234567.891, precision: 2 },
      }),
    );
    expect(w.text()).toBe("1,234,567.89");
    expect(f.count()).toBe(0);
  });

  it("separator=false 时不写千分位", async () => {
    const f = frames();
    const w = track(
      mount(UiNumberAnimation, { props: { to: 1234567, separator: false } }),
    );
    expect(w.text()).toBe("1234567");
  });

  it("formatter 覆盖内置格式", async () => {
    const f = frames();
    const w = track(
      mount(UiNumberAnimation, {
        props: { to: 386.5, formatter: (v: number) => `¥${v.toFixed(2)}` },
      }),
    );
    expect(w.text()).toBe("¥386.50");
    expect(f.count()).toBe(0);
  });

  it("play() 从头再播一次", async () => {
    const f = frames();
    const w = track(
      mount(UiNumberAnimation, { props: { from: 0, to: 100, duration: 50 } }),
    );
    await nextTick();
    f.step(0);
    await nextTick();
    f.step(100);
    await nextTick();
    expect(w.text()).toBe("100");

    (w.vm as unknown as { play: () => void }).play();
    await nextTick();
    expect(w.text()).toBe("0");
    f.step(1000);
    await nextTick();
    f.step(1100);
    await nextTick();
    expect(w.text()).toBe("100");
  });

  it("不传 from 时 play() 无效", async () => {
    const f = frames();
    const w = track(mount(UiNumberAnimation, { props: { to: 50 } }));
    (w.vm as unknown as { play: () => void }).play();
    await nextTick();
    expect(w.text()).toBe("50");
    expect(w.emitted("finish")).toBeUndefined();
  });

  it("系统要求减少动效：直接落终值，finish 照常触发", async () => {
    const f = frames();
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduced-motion"),
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }));
    const w = track(
      mount(UiNumberAnimation, { props: { from: 0, to: 900, duration: 100 } }),
    );
    await nextTick();
    expect(w.text()).toBe("900");
    expect(w.emitted("finish")).toHaveLength(1);
    expect(f.count()).toBe(0);
  });

  it("label 是追加的 sr-only，不覆盖数字", () => {
    const f = frames();
    const w = track(
      mount(UiNumberAnimation, { props: { to: 1200, label: "本月销售额" } }),
    );
    expect(w.find(".u-sr-only").text()).toBe("本月销售额");
    expect(w.find(".number-anim").attributes("aria-label")).toBeUndefined();
    expect(w.text()).toContain("1,200");
    expect(f.count()).toBe(0);
  });
});

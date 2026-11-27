<template>
  <!-- 后台详情页装配（演示数据：审批后台，与「列表页」区块成对——
       相当于从列表点「详情」进来的那一屏）。
       面包屑 + 页头（单号与状态）+ 信息与流转记录两栏 + 账单式明细全宽表格
       + 状态驱动的操作区；加载 / 失败 / 无此单三态齐全，失败与无此单整页替换。 -->
  <div class="detail-page stack">
    <UiBreadcrumb :items="crumbs" />

    <UiPageHead fluid compact :title="detail.task">
      <template #lead>单号 {{ detail.id }} · 提交于 {{ detail.date }}</template>
      <template #meta>
        <span class="tag" :class="statusTag[detail.status]">{{ detail.status }}</span>
        <span>演示环境 · 不发起真实请求</span>
      </template>
    </UiPageHead>

    <!-- 演示装置：切三种数据状态看三态。真实项目里状态由接口结果决定，
         复制时删除这一块（连同脚本里的 view / viewOptions）。 -->
    <div class="detail-page__view">
      <span class="detail-page__view-label">演示视角</span>
      <UiSegmented v-model="view" :options="viewOptions" label="演示视角" />
    </div>

    <UiSkeleton v-if="loading" preset="paragraph" :rows="7" label="正在加载详情" />

    <!-- 失败 / 无此单：整页替换。列表页查询失败保留原列表，
         详情页没有「原内容」可保，这一屏整个换成说明 + 出路 -->
    <UiEmpty v-else-if="view === 'fail'" title="加载失败" desc="服务暂时不可用，请稍后重试。">
      <template #action>
        <button type="button" class="btn btn--primary" :disabled="loading" @click="reload">重试</button>
        <button type="button" class="btn btn--text" @click="backToList">返回列表</button>
      </template>
    </UiEmpty>
    <UiEmpty v-else-if="view === 'missing'" title="没有这个单据" desc="单据不存在或已被删除。">
      <template #action>
        <button type="button" class="btn btn--text" @click="backToList">返回列表</button>
      </template>
    </UiEmpty>

    <template v-else>
      <div class="detail-page__grid">
        <div class="detail-page__main stack">
          <p class="detail-page__group">申请信息</p>
          <UiDescList :items="infoFields" />
          <p class="detail-page__group">附件</p>
          <!-- 只读清单：详情页只管查看与下载，上传是表单页的活 -->
          <ul class="detail-page__files">
            <li v-for="file in files" :key="file.name">
              <a href="#" class="detail-page__file" @click.prevent="download(file)">{{ file.name }}</a>
              <span class="detail-page__file-size">{{ file.size }}</span>
            </li>
          </ul>
        </div>
        <div class="detail-page__side stack">
          <p class="detail-page__group">流转记录</p>
          <!-- 审批人与意见都在节点里（author / desc）：
               同一份数据不渲染两遍，读者不会疑惑两处看哪个 -->
          <UiTimeline :items="records" label="流转记录" />
        </div>
      </div>

      <hr class="divider" />

      <!-- 采购明细：账单式全宽表格。行项目是同构数据，用文档表（UiTable）
           而不是数据表——没有排序 / 分页 / 勾选需求，数据表是重装备。
           合计行走 tfoot（语义内置），金额列 .num：右对齐 + 等宽数字，
           个位对齐才读得快。单元格带 data-label，卡片化时当列名显示。 -->
      <p class="detail-page__group">采购明细</p>
      <UiTable caption="采购明细">
        <template #head>
          <tr>
            <th scope="col">品名</th>
            <th scope="col" class="num">数量</th>
            <th scope="col" class="num">单价</th>
            <th scope="col" class="num">小计</th>
          </tr>
        </template>
        <tr v-for="item in billItems" :key="item.name">
          <th scope="row">{{ item.name }}</th>
          <td class="num" data-label="数量">{{ item.qty }}</td>
          <td class="num" data-label="单价">{{ item.price }}</td>
          <td class="num" data-label="小计">{{ item.subtotal }}</td>
        </tr>
        <template #foot>
          <tr>
            <!-- 合计行不写 data-label：卡片化时标签由 th 承担，
                 再写一个「合计：」就重复了 -->
            <th scope="row" colspan="3">合计（含税）</th>
            <td class="num">¥2,400</td>
          </tr>
        </template>
      </UiTable>

      <hr class="divider" />

      <!-- 状态驱动的操作区：只有待审单有操作，已结单据这一条不渲染 -->
      <div v-if="detail.status === '待审'" class="row row--end">
        <button type="button" class="btn btn--primary" @click="approve">通过</button>
        <button type="button" class="btn btn--danger" @click="openReject">驳回</button>
      </div>
    </template>

    <!-- 驳回要说明原因：意见必填，为空提交不出去 -->
    <UiModal
      v-model:open="rejectOpen"
      title="驳回申请"
      description="驳回会通知申请人，需要说明原因。"
      ok-text="确认驳回"
      ok-type="danger"
      cancel-text="取消"
      @ok="rejectSubmit"
    >
      <UiField label="驳回意见" required :error="rejectError">
        <UiTextarea
          v-model="rejectReason"
          :rows="3"
          placeholder="例如：预算超出季度额度，请调整后重新提交"
        />
      </UiField>
    </UiModal>

    <!-- 提示容器整页一个：本页所有提示都在它里面渲染 -->
    <UiToast />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from "vue";
import {
  UiBreadcrumb,
  UiDescList,
  UiEmpty,
  UiField,
  UiModal,
  UiPageHead,
  UiSegmented,
  UiSkeleton,
  UiTable,
  UiTextarea,
  UiTimeline,
  UiToast,
  useToast,
} from "@/vue";
import type { TimelineItem } from "@/vue";

/* ============================================================
   详情页装配
   ------------------------------------------------------------
   装配要点：
     · 面包屑指「在哪一层」，标题指「是哪一个」——两者别写同一串文字；
       状态胶囊放页头 meta，与单号同行可见
     · 信息区 UiDescList 按语义分组（组名一行小标），字段两列展示；
       流转记录 UiTimeline 放右侧栏，窄屏折到信息区下方
     · 审批人与意见进时间线节点（author / desc），不另起一块——
       同一份数据渲染两遍，读者会疑惑两处看哪个；
       还没人签字的节点不写 author，数据保持诚实
     · 明细是账单式全宽表格：行项目是同构数据，用文档表 UiTable
       （没有排序 / 分页 / 勾选需求，数据表在这里是重装备）；
       合计行走 tfoot，金额列 .num 右对齐 + 等宽数字；
       单元格带 data-label，窄容器卡片化时当列名显示
     · 附件是只读清单：详情页只管查看与下载，上传是表单页的活
     · 操作区跟着状态走：只有「待审」渲染通过 / 驳回；
       驳回弹窗必须填意见，空意见提交不出去
     · 三态是整页替换：加载中骨架、失败重试页、无此单空态——
       列表页查询失败保留原列表，详情页没有「原内容」可保

   接真实数据要改四处：
     detail / records / billItems / files 的初始值（换成按单号查详情
     接口：主信息、流转记录、明细、附件一次返回或分开取，单号从
     路由取）、onMounted 里的 setTimeout（换成详情接口：失败把 view
     置 'fail'，404 置 'missing'）、approve 与 rejectSubmit（换成审批
     接口，成功后用接口返回刷新详情与流转记录；追加节点的 author
     给当前登录人）、附件下载与面包屑、「返回列表」的地址（按你的
     路由与文件服务替换）。
     「演示视角」装置整块删除：模板里一处，脚本里 view / viewOptions
     与 reload 里的视角复位。

   ⚠️ 演示里重试必定成功、审批在本地数据上完成；合计金额写死且
      与明细行对得上——真实项目由接口返回或前端汇总，别算错账。
   ============================================================ */

const toast = useToast();

/* 面包屑最后一项是当前页，不给地址 */
const crumbs = [
  { label: "审批列表", href: "#" },
  { label: "审批详情" },
];

/* 详情数据。真实项目按路由里的单号查详情接口；这里是本地演示数据 */
const detail = reactive({
  id: "A-1025",
  name: "李冉",
  task: "设备采购申请",
  status: "待审",
  date: "2026-11-21",
});

/* 状态 → 胶囊色。与列表页同一套映射 */
const statusTag: Record<string, string> = {
  通过: "tag--success",
  待审: "tag--info",
  驳回: "tag--error",
};

/* 字段两列展示；值为空时组件显示占位符而不是留白 */
const infoFields = [
  { label: "申请人", value: "李冉" },
  { label: "所属部门", value: "行政部" },
  { label: "联系方式", value: "内线 8042" },
  { label: "申请事由", value: "工位打印机老化卡纸频繁，申请更换设备" },
  { label: "期望到货", value: "2026-11-30" },
  { label: "验收安排", value: "到货后由行政部验收登记" },
];

/* 附件清单。真实项目换成详情接口返回的附件列表；
   download 里的地址换成你的文件服务 */
const files = [
  { name: "设备比价单.pdf", size: "1.2 MB", url: "#" },
  { name: "供应商报价函.pdf", size: "386 KB", url: "#" },
];

function download(file: { name: string; url: string }): void {
  toast.info(`演示环境：${file.name} 的下载未接入`);
}

/* 流转记录。审批人与意见都在节点里（author / desc）；
   「采购部审批」还没人签字，所以没有 author。tone 只标圆点语义色 */
const records = ref<TimelineItem[]>([
  { id: 1, title: "提交申请", desc: "设备采购申请已提交，进入审批流程。", time: "2026-11-21 09:12", tone: "default", author: { name: "李冉" } },
  { id: 2, title: "部门初审", desc: "同意采购，预算在季度额度内。", time: "2026-11-21 14:30", tone: "success", author: { name: "王总监" } },
  { id: 3, title: "采购部审批", desc: "当前节点，等待处理。", time: "2026-11-21 14:31", tone: "warning" },
]);

/* 明细行项目。合计行写死且与明细行对得上——真实项目由接口返回
   或前端汇总，别算错账 */
const billItems = [
  { name: "激光打印机 HP-1136", qty: "1 台", price: "¥1,850", subtotal: "¥1,850" },
  { name: "原装硒鼓 CF229A", qty: "2 支", price: "¥240", subtotal: "¥480" },
  { name: "A4 复印纸 70g（5 包 / 箱）", qty: "1 箱", price: "¥70", subtotal: "¥70" },
];

/* 演示装置：三态视角。真实项目删除这一段 */
const view = ref("ok");
const viewOptions = [
  { value: "ok", label: "正常" },
  { value: "fail", label: "加载失败" },
  { value: "missing", label: "无此单" },
];
const loading = ref(true);

function load(): void {
  loading.value = true;
  /* 模拟请求。真实项目换成按单号查详情接口：成功填 detail 与
     records，失败把 view 置 'fail'，404 置 'missing' */
  window.setTimeout(() => {
    loading.value = false;
  }, 800);
}
onMounted(() => load());

/* 失败页的重试。演示里必定成功；真实项目重发请求，结果决定视角 */
function reload(): void {
  view.value = "ok";
  load();
}

function backToList(): void {
  toast.info("演示环境：路由未接入，返回列表见区块 · 列表页");
}

function approve(): void {
  detail.status = "通过";
  records.value = [
    ...records.value,
    { id: records.value.length + 1, title: "审批通过", desc: "同意采购，按报价单下单。", time: "2026-11-27 10:24", tone: "success" },
  ];
  toast.success("已通过", { description: "演示环境：本地演示数据已变更" });
}

const rejectOpen = ref(false);
const rejectReason = ref("");
const rejectError = ref("");

function openReject(): void {
  rejectReason.value = "";
  rejectError.value = "";
  rejectOpen.value = true;
}

function rejectSubmit(): void {
  const reason = rejectReason.value.trim();
  if (!reason) {
    rejectError.value = "请填写驳回意见";
    return;
  }
  detail.status = "驳回";
  records.value = [
    ...records.value,
    { id: records.value.length + 1, title: "驳回", desc: reason, time: "2026-11-27 10:24", tone: "error" },
  ];
  rejectOpen.value = false;
  toast.success("已驳回", { description: "演示环境：驳回意见已随流转记录留痕" });
}

/* 组件卸载时清掉未关闭的提示：提示队列是全局单例，不随组件销毁 */
onBeforeUnmount(() => toast.clear());
</script>

<style scoped>
/* 信息区与流转记录 8:4 两栏；窄屏折成纵排，流转记录落到信息区下方。
   采购明细表格在这组两栏之外，天然占满整行宽度——账单需要全宽。 */
.detail-page__grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: var(--space-4) var(--space-6);
  align-items: start;
}
@media (max-width: 720px) {
  .detail-page__grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

/* 组名：一行小标。分组靠小标与留白，不靠卡片包 */
.detail-page__group {
  margin: 0;
  color: var(--text-secondary);
  font-weight: var(--fw-medium);
}

/* 附件只读清单：文件名可点（下载），大小弱化 */
.detail-page__files {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: var(--space-2);
}
.detail-page__files li {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
}
.detail-page__file {
  color: var(--text-body);
  text-underline-offset: 2px;
}
.detail-page__file:hover {
  color: var(--text-heading);
}
.detail-page__file-size {
  color: var(--text-secondary);
  font-size: var(--fs-ui);
}

/* 演示视角装置：复制时删除 */
.detail-page__view {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.detail-page__view-label {
  color: var(--text-secondary);
  font-size: var(--fs-ui);
}
</style>

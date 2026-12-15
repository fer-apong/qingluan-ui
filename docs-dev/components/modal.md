# UiModal 对话框

打断当前流程、让用户先处理一件事：确认一个不可逆操作，或者填完一张表单。
基于原生 `<dialog>`。

## ① 外观

电脑上浮在窗口正中央，四周留白，四角圆角。**窄屏（≤640px）贴到底部、
从下往上滑出**，上面两个角小一级 —— 键盘弹出时面板往上抬就够了，
不用把整张表单压进半屏里自己滚。

每种形式都配一段产出它的代码，左右并排；窄屏时自动上下堆叠。
所有演示都要先点按钮才看得到面板 —— 弹窗是浮层，不点开页面上什么都没有。

演示和代码不并排时（弹窗要先点开、展开后会盖住右边），生成器会把代码
放在下面。这不是排版疏忽，是交互型演示不适合分栏。

### 一句话确认

不可逆操作用 `ok-type="danger"`，确定按钮变红。这类弹窗只该承载一件事：
「你知道后果吗」。

<!-- demo: modal-confirm -->

```vue
<UiModal
  v-model:open="open"
  title="删除这条记录？"
  description="删除后无法恢复，相关联的 3 条附件会一起移除。"
  ok-text="删除"
  ok-type="danger"
>
  记录「2026-10 采购单」将从列表中永久移除。
</UiModal>
```

`description` 会接进 `aria-describedby`，读屏打开时会念这一段。
只写「这是什么、要做什么」—— 整段表单塞进去会被从头念到尾。

### 表单

模态框的主要用途。打开时焦点直接落在第一个输入框，不用先按 Tab。
确定按钮**不自动关闭**：关闭是提交成功的结果，由你决定。

<!-- demo: modal-form -->

```vue
<UiModal
  v-model:open="open"
  title="新建联系人"
  description="填写后保存到当前客户的联系人列表。"
  ok-text="保存"
  :ok-loading="saving"
  initial-focus="#contact-name"
  @ok="submit"
>
  <UiInput
    id="contact-name"
    v-model="form.name"
    label="姓名"
    required
    placeholder="请输入姓名"
    :error="errors.name"
  />
  <UiInput
    v-model="form.phone"
    label="手机号"
    type="tel"
    required
    placeholder="11 位手机号"
    :error="errors.phone"
  />
  <UiSelect v-model="form.role" label="角色" :options="roles" placeholder="请选择角色" />
  <UiTextarea v-model="form.note" label="备注" optional :rows="3" placeholder="选填" />
</UiModal>
```

```ts
const form = reactive({ name: "", phone: "", role: "", note: "" });
const errors = reactive({ name: "", phone: "" });
const saving = ref(false);

const roles = [
  { value: "owner", label: "负责人" },
  { value: "finance", label: "财务对接" },
  { value: "tech", label: "技术支持" },
];

async function submit() {
  errors.name = form.name.trim() ? "" : "请填写姓名";
  errors.phone = /^1\d{10}$/.test(form.phone) ? "" : "请填写 11 位手机号";
  if (errors.name || errors.phone) return;   // 校验没过：面板不关，错误显示在字段下方

  saving.value = true;
  try {
    await api.saveContact(form);
    open.value = false;
  } finally {
    saving.value = false;
  }
}
```

字段之间的间距由你自己控制：这个例子里四个字段紧挨着，用 `UiInput` 自带的
下外边距；需要更大间隔时在外层包一层 `div` 加 `margin-top`。
`UiModal` 不管正文内部的排版。

`initial-focus` 传 CSS 选择器。不传时按这个顺序找落点：
正文里第一个表单控件 → 底部取消按钮 → 第一个可聚焦元素。
**不会落在「删除」上** —— 那是给误触铺路。

### 异步提交

`ok-loading` 为真时，确定按钮转圈，同时 Esc、点遮罩、右上角 X、取消按钮
**全部失效**。请求在飞的时候界面还允许关，就会出现「关了但没存上」。

<!-- demo: modal-loading -->

```vue
<UiModal
  v-model:open="open"
  title="发布这份规范？"
  ok-text="确认发布"
  :ok-loading="publishing"
  @ok="publish"
>
  发布后所有使用方都能看到这一版。
</UiModal>
```

```ts
async function publish() {
  publishing.value = true;
  try {
    await api.publish();
    open.value = false;
  } catch (error) {
    /* 失败时不关：关掉了，用户就再也看不到那条错误 */
    toast.error("发布失败，请重试");
  } finally {
    publishing.value = false;
  }
}
```

### 长内容

头部与底部固定，只有中间那块滚。内容再长，标题和按钮也一直在。
滚动区带 `overscroll-behavior: contain`，滚到底不会带动背后的页面。

<!-- demo: modal-long -->

```vue
<UiModal v-model:open="open" title="服务条款" size="lg" ok-text="我已阅读">
  <p v-for="item in terms" :key="item.no">{{ item.text }}</p>
</UiModal>
```

### 尺寸 · sm

400px。一句话确认用。放不下表格或两个以上字段的表单。

<!-- demo: modal-size-sm -->

```vue
<UiModal v-model:open="open" title="退出登录？" size="sm" ok-text="退出">
  未保存的草稿会保留在本地。
</UiModal>
```

### 尺寸 · md（默认）

560px。短表单、说明、两三个字段的编辑。

<!-- demo: modal-size-md -->

```vue
<UiModal v-model:open="open" title="重命名项目" size="md" ok-text="保存">
  <UiInput v-model="name" label="项目名" />
</UiModal>
```

### 尺寸 · lg

760px。两列表单、表格、需要并排对照的内容。

<!-- demo: modal-size-lg -->

```vue
<UiModal v-model:open="open" title="批量调整" size="lg" ok-text="应用">
  <!-- 两列字段或一张表 -->
</UiModal>
```

### 尺寸 · full

最大 1120px，接近满屏。需要同时看到大量数据时用。

<!-- demo: modal-size-full -->

```vue
<UiModal v-model:open="open" title="编辑数据集" size="full" ok-text="保存">
  <!-- 表格、分页、筛选都放得下 -->
</UiModal>
```

### 两层嵌套

弹窗里再开一层，用来放「挑一个对象」这类子任务。**最多两层**：
第三层不会打开，开发环境会在控制台说明原因。更深的流程请改成抽屉或分步页面。

嵌套时只有最上面那一层拦 Tab；关掉内层，外层的陷阱自动恢复。

<!-- demo: modal-nested -->

```vue
<UiModal v-model:open="outer" title="选择负责人" ok-text="确定">
  <UiInput v-model="picked" label="负责人" />
  <button class="btn btn--outline btn--sm" @click="inner = true">浏览全部成员</button>

  <UiModal v-model:open="inner" title="成员列表" size="sm" ok-text="关闭">
    <button v-for="m in members" :key="m" @click="pick(m)">{{ m }}</button>
  </UiModal>
</UiModal>
```

### 焦点落点

打开后焦点在第一个输入框，不是右上角的 X。连续按 Tab 只在面板内循环；
Esc 关闭后回到打开它的按钮。

<!-- demo: modal-keyboard -->

```vue
<UiModal
  v-model:open="open"
  title="焦点落在哪"
  description="打开后直接就能打字，不用先按 Tab。"
  ok-text="关闭"
  @ok="open = false"
>
  <UiInput v-model="first" label="第一个字段" />
  <UiInput v-model="second" label="第二个字段" />
</UiModal>
```

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiModal } from "ui-standards";

const open = ref(false);
</script>

<template>
  <button class="btn btn--primary" type="button" @click="open = true">新建项目</button>

  <UiModal
    v-model:open="open"
    title="新建项目"
    ok-text="创建"
    :ok-loading="creating"
    @ok="create"
  >
    <UiInput v-model="form.name" label="项目名" required />
  </UiModal>
</template>
```

`v-model:open` 是双向的。点取消、按 Esc、点遮罩都会让它变成 `false`；
**点确定不会** —— 确定只发出 `ok` 事件，关不关由你决定。

### 和抽屉怎么选

| 场景 | 用哪个 | 原因 |
|---|---|---|
| 必须处理完才能继续（确认、强制填表） | 对话框 | 遮住背景，逼用户表态 |
| 顺手看一眼、边看边操作（筛选、详情） | `UiDrawer` | 不阻断主流程，可以并排看 |
| 轻量提示、不需要决定 | `UiToast` | 不打断操作 |
| 从某个按钮旁边展开一小块 | `UiPopover` | 有锚点，不遮全屏 |

判据是：**这件事不做完，用户还能不能继续干别的**。不能 → 对话框。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `open` | `boolean` | `false` | 是否打开（配 `v-model:open`） |
| `title` | `string` | `""` | 标题；也可用 `#title` 插槽 |
| `description` | `string` | `""` | 标题下一句说明，接进 `aria-describedby` |
| `size` | `"sm" \| "md" \| "lg" \| "full"` | `"md"` | 400 / 560 / 760 / 1120px |
| `closable` | `boolean` | `true` | 是否显示右上角关闭按钮 |
| `dismissOnBackdrop` | `boolean` | `true` | 点遮罩是否关闭 |
| `dismissOnEsc` | `boolean` | `true` | 按 Esc 是否关闭 |
| `restoreFocus` | `boolean` | `true` | 关闭后焦点回到触发元素 |
| `closeLabel` | `string` | `"关闭"` | 关闭按钮的可访问名称 |
| `okText` | `string` | `""` | 确定按钮文字；为空则不渲染 |
| `cancelText` | `string` | `"取消"` | 取消按钮文字；传空串则不渲染 |
| `okType` | `"primary" \| "danger"` | `"primary"` | 确定按钮的语气 |
| `okLoading` | `boolean` | `false` | 提交中：按钮转圈，所有主动关闭失效 |
| `destroyOnClose` | `boolean` | `true` | 关闭后销毁内容，下次打开是全新状态 |
| `beforeClose` | `(reason) => boolean \| Promise<boolean>` | — | 返回 `false` 时不关闭 |
| `initialFocus` | `string` | `""` | 初始焦点的 CSS 选择器 |

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:open` | `(open: boolean)` | 用户放弃时（取消 / Esc / 遮罩 / X）变 `false` |
| `ok` | 无 | 点击确定。**组件不自动关闭** |
| `cancel` | `(reason: ModalCloseReason)` | 用户主动放弃，关闭之前 |
| `close` | `(reason: ModalCloseReason)` | 关闭动画结束、面板已移除之后 |

`reason` 的取值：`esc` / `backdrop` / `close-button` / `cancel` / `ok` / `programmatic`。
区分它才能做「只在用户主动取消时提示未保存」这类判断 —— `programmatic`
说明是你自己置的 `open = false`。

```vue
<UiModal v-model:open="open" title="编辑" @cancel="onCancel" @close="onClosed">
  …
</UiModal>
```

```ts
function onCancel(reason: ModalCloseReason) {
  /* 点遮罩取消时先把草稿存一份，别让用户白填 */
  if (reason === "backdrop") draft.save();
}

function onClosed(reason: ModalCloseReason) {
  if (reason === "cancel") form.reset();
}
```

### 插槽

| 插槽 | 内容 | 替换掉什么 | 换来的效果 |
|---|---|---|---|
| 默认 | 正文 | —— | 中间可滚动区。任意内容：表单、表格、列表 |
| `#title` | 标题行内容 | `title` 属性 | 标题里加图标、状态徽章、标签；只放图标不行，读屏会失去名称 |
| `#footer` | 底部操作区 | `okText` / `cancelText` 画出的按钮 | 三个以上操作、不同按钮语气、按钮里带图标 |

`#footer` 替换的是**按钮**，不是规则：`okLoading` 为真时 Esc、遮罩、
右上角 X 照样失效。

`destroyOnClose` 为真时，默认插槽的内容在关闭后会被真的销毁 ——
表单里的值不会留到下次打开。

#### 标题插槽

`#title` 替换默认的标题文字（`title` 属性）。值得替换的原因是标题那一行
不止能放文字：加一个警示图标、加一个「不可恢复」徽章、加一条状态标签，
都能在这里做。

<!-- demo: modal-title-slot -->

```vue
<UiModal v-model:open="open" ok-text="我已知晓" cancel-text="取消">
  <template #title>
    <span class="dialog-title">
      <UiIcon name="alert-triangle" :size="20" />
      <span>删除这条记录？</span>
      <span class="tag tag--error">不可恢复</span>
    </span>
  </template>

  记录「2026-10 采购单」将从列表中永久移除，相关联的 3 条附件会一起删除。
</UiModal>
```

- `.dialog-title` 不是组件提供的类，是示例里的三行 CSS：

  ```css
  .dialog-title { display: inline-flex; align-items: center; gap: var(--space-2); }
  ```

  不放这条，图标会和文字基线错开。徽章用的 `.tag` / `tag--error` 是框架
  自带标签类，四种语气：`tag--brand` / `tag--success` / `tag--warning` /
  `tag--error`。
- 标题元素本身是 `<h2>`，插槽内容是**行内**的 —— 这也是为什么需要上面
  那条 `inline-flex`。
- 标题仍然接在 `aria-labelledby` 上。所以插槽里**必须有文字**——
  只放一个图标，读屏打开面板时听不到这是哪个对话框。
- 替换后就不会再读 `title` 属性，两者不要同时写。

#### 自定义底部

`#footer` 替换默认的「取消 / 保存」。**替换能达到的效果**是操作数量与
主次由你排：默认只有两个按钮、确定永远在右；换成三个时，「稍后设置」做成
文字按钮、「重置为默认」做成描边、「保存」做实心，一眼能看出哪个是主操作。

<!-- demo: modal-footer-slot -->

```vue
<UiModal v-model:open="open" title="调整配额" :ok-loading="saving">
  <UiInput v-model="quota" label="每月调用上限" suffix="万次" />

  <template #footer>
    <button class="btn btn--text" type="button" :disabled="saving" @click="open = false">
      稍后设置
    </button>
    <button class="btn btn--outline" type="button" :disabled="saving" @click="resetQuota">
      重置为默认
    </button>
    <button
      class="btn btn--primary"
      :class="{ 'btn--loading': saving }"
      type="button"
      @click="saveQuota"
    >保存</button>
  </template>
</UiModal>
```

**「提交中不许关闭」不跟着还给你。** `ok-loading` 为真时，Esc、遮罩、
右上角 X 仍然全部失效 —— 组件守的是「关闭途径」，与底部怎么画无关。
但自己写的按钮要自己接 `:disabled`，否则它们看起来还能点。

## ⑤ 边界

- **没有隐藏取消按钮的开关。** 显隐由 `cancel-text` 控制：传空串即
  不渲染。写成 `hide-cancel` 这类不存在的属性不会报错——Vue 把
  未声明的属性当透明属性落在根元素上，静默无效。
- **最多嵌套两层。** 第三层不会打开，控制台会说明原因。更深的流程请改成
  抽屉或分步页面。
- **确定按钮不自动关闭。** 这是刻意的：自动关就没机会显示提交中。
  校验失败、请求失败时保持打开，用户才能看到原因。
- **`okLoading` 只拦「用户主动关闭」。** 父组件自己置 `open = false`
  仍然生效 —— 否则请求结束后就关不掉了。
- **不提供静态方法**（`Modal.confirm()` 之类）。那类 API 要自己维护一份
  独立的挂载树与状态，也拿不到 `v-model` 带来的可撤销性。确认框直接写一个
  `UiModal` 只有几行。
- **`okLoading` 期间不重算焦点。** 如果提交后把面板内容换成「成功」页，
  焦点需要自己管。
- **不能拖动。** 对话框的语义是「先处理这件事」，可拖动等于鼓励把它挪到一边。
- **没有任意宽度。** 只有四个尺寸档，与字号阶梯同一条规矩：档位之外不存在值。
- **不是抽屉。** 左右滑出的面板用 `UiDrawer`。
- **关闭动画跟随系统设置。** 系统开了「减少动态效果」时直接切换，没有单独开关。

## ⑥ 交互与键盘

- **打开**：焦点自动移入。顺序是正文第一个表单控件 → 底部取消按钮 →
  第一个可聚焦元素。`initialFocus` 可以指定。
- **Tab / Shift+Tab**：在面板内循环，不会跑到背后的页面。嵌套时只有
  最上层拦截，关掉内层外层自动恢复。
- **Esc**：关闭。`dismissOnEsc="false"` 可以关掉这条；`okLoading` 为真时
  也会失效。
- **点遮罩**：关闭。`dismissOnBackdrop="false"` 可以关掉。
  在内容里拖选文字、松手时落在遮罩上不算点击 —— 浏览器不触发 `click`，
  不会误关。
- **关闭后**：焦点回到打开它的那个按钮（`restoreFocus`）。
- **滚动**：打开期间页面本身不能滚，滚动条消失带来的宽度差会被补偿，
  页面不会横向抖一下。嵌套时计数，关掉内层不会提前解锁。
- **读屏**：`role="dialog"` 由原生 `<dialog>` 提供；标题接 `aria-labelledby`，
  `description` 接 `aria-describedby`；提交中面板带 `aria-busy="true"`。
- **动效**：电脑上是「淡入 + 上移 12px」，160–180ms；手机上整块从底滑入。
  退场动画跑完才真正移除，减动效时直接切换。

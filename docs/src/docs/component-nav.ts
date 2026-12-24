/* ============================================================
   组件页导航数据 —— 由 docs/build-component-pages.mjs 生成
   ------------------------------------------------------------
   不要手改。改组件页请编辑 docs-dev/components/*.md 后重新生成：
     node docs/build-component-pages.mjs
   ============================================================ */

export interface ComponentNavItem {
  slug: string;
  title: string;
}

export interface ComponentNavGroup {
  id: string;
  title: string;
  items: ComponentNavItem[];
}

export const COMPONENT_NAV: ComponentNavGroup[] = [
  {
    "id": "form",
    "title": "表单字段",
    "items": [
      {
        "slug": "button",
        "title": "按钮"
      },
      {
        "slug": "field",
        "title": "字段容器"
      },
      {
        "slug": "input",
        "title": "单行输入框"
      },
      {
        "slug": "textarea",
        "title": "多行文本"
      },
      {
        "slug": "select",
        "title": "下拉选择"
      },
      {
        "slug": "switch",
        "title": "开关"
      },
      {
        "slug": "checkbox-group",
        "title": "多选组"
      },
      {
        "slug": "radio-group",
        "title": "单选组"
      },
      {
        "slug": "segmented",
        "title": "分段控件"
      },
      {
        "slug": "filter-chips",
        "title": "行内筛选胶囊"
      },
      {
        "slug": "stepper",
        "title": "数字步进器"
      },
      {
        "slug": "upload",
        "title": "文件上传"
      },
      {
        "slug": "slider",
        "title": "滑块"
      },
      {
        "slug": "card-select",
        "title": "卡片式单选"
      },
      {
        "slug": "multi-select",
        "title": "多选下拉"
      },
      {
        "slug": "date-picker",
        "title": "日期选择"
      },
      {
        "slug": "tree",
        "title": "树形结构"
      }
    ]
  },
  {
    "id": "overlay",
    "title": "浮层与反馈",
    "items": [
      {
        "slug": "modal",
        "title": "对话框"
      },
      {
        "slug": "drawer",
        "title": "抽屉"
      },
      {
        "slug": "lightbox",
        "title": "图片灯箱"
      },
      {
        "slug": "popover",
        "title": "浮层"
      },
      {
        "slug": "command-palette",
        "title": "命令面板"
      },
      {
        "slug": "tooltip",
        "title": "文字提示"
      },
      {
        "slug": "toast",
        "title": "轻提示"
      },
      {
        "slug": "alert",
        "title": "行内提示"
      },
      {
        "slug": "tabs",
        "title": "标签页"
      },
      {
        "slug": "pagination",
        "title": "分页"
      }
    ]
  },
  {
    "id": "structure",
    "title": "结构与导航",
    "items": [
      {
        "slug": "site-header",
        "title": "页头"
      },
      {
        "slug": "site-footer",
        "title": "页脚"
      },
      {
        "slug": "page-head",
        "title": "页面标题区"
      },
      {
        "slug": "card",
        "title": "卡片"
      },
      {
        "slug": "prose",
        "title": "长文排版"
      },
      {
        "slug": "side-nav",
        "title": "后台侧边导航"
      },
      {
        "slug": "breadcrumb",
        "title": "面包屑"
      },
      {
        "slug": "list",
        "title": "列表"
      },
      {
        "slug": "steps",
        "title": "步骤条"
      },
      {
        "slug": "step-tabs",
        "title": "步骤导航"
      },
      {
        "slug": "back-to-top",
        "title": "回到顶部"
      },
      {
        "slug": "separator",
        "title": "分割线"
      },
      {
        "slug": "scroll-area",
        "title": "滚动区"
      },
      {
        "slug": "desc-list",
        "title": "描述列表"
      },
      {
        "slug": "timeline",
        "title": "时间线"
      },
      {
        "slug": "carousel",
        "title": "轮播图"
      }
    ]
  },
  {
    "id": "content",
    "title": "内容占位",
    "items": [
      {
        "slug": "empty",
        "title": "空状态"
      },
      {
        "slug": "skeleton",
        "title": "骨架屏"
      }
    ]
  },
  {
    "id": "data",
    "title": "数据展示",
    "items": [
      {
        "slug": "data-table",
        "title": "数据列表表格"
      },
      {
        "slug": "countdown",
        "title": "倒计时"
      },
      {
        "slug": "number-animation",
        "title": "数值动画"
      },
      {
        "slug": "progress",
        "title": "进度条"
      },
      {
        "slug": "badge",
        "title": "状态标签"
      },
      {
        "slug": "count-badge",
        "title": "计数角标"
      }
    ]
  },
  {
    "id": "theme",
    "title": "主题与语言",
    "items": [
      {
        "slug": "brand-picker",
        "title": "主色选择"
      },
      {
        "slug": "dark-mode-toggle",
        "title": "明暗模式切换"
      },
      {
        "slug": "locale-provider",
        "title": "语言包作用域"
      }
    ]
  },
  {
    "id": "common",
    "title": "通用",
    "items": [
      {
        "slug": "icon",
        "title": "图标"
      },
      {
        "slug": "icon-button",
        "title": "图标按钮"
      },
      {
        "slug": "visually-hidden",
        "title": "仅读屏可见"
      }
    ]
  },
  {
    "id": "other",
    "title": "其他",
    "items": [
      {
        "slug": "table",
        "title": "表格"
      },
      {
        "slug": "collapse",
        "title": "折叠面板"
      },
      {
        "slug": "avatar",
        "title": "头像"
      },
      {
        "slug": "calendar",
        "title": "日历"
      }
    ]
  }
];

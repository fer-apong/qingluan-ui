/**
 * 组织域共享类型（契约 components.yaml #Dept / #DeptNode 的前端镜像，
 * OrgPage / UsersPage / DeptTreeSelect 三处同源）。
 */
export interface DeptUser {
  id: string;
  displayName: string;
  username: string;
}

export interface DeptNode {
  id: string;
  parentId: string | null;
  name: string;
  /** 完整路径（一级单位 / 部门 / 小组），契约 Dept.path */
  path: string;
  sortOrder: number;
  /** 直接隶属用户（选人组件与管理页计数的数据源；ghost 账号不入列） */
  users: DeptUser[];
  children: DeptNode[];
}

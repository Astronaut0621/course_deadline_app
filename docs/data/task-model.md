
---

# task-model.md

---

# 1. 模型名称

Task（任务）

---

# 2. 模型目标

Task 模型用于表示系统中的学业任务，是整个应用最核心的数据实体。该模型承担以下职责：

1. 表示用户需要完成的具体事项
2. 关联所属课程
3. 提供截止时间管理能力
4. 提供状态跟踪能力
5. 提供优先级区分能力
6. 支撑首页统计、课程进度、任务筛选与排序

本模型必须始终围绕“课程 + 截止时间 + 状态”三条主线运作。

---

# 3. 使用范围

Task 模型必须用于以下模块：

1. 首页统计与最近截止任务展示
2. 任务页展示、筛选、排序、删除、状态切换
3. 任务表单页创建与编辑
4. 课程页的课程统计信息计算
5. 本地存储中的任务持久化
6. 全局状态管理中的任务集合维护

禁止将 Task 模型扩展到与学业任务无关的领域。

---

# 4. 数据结构定义

Task 模型必须定义为：

```ts
type TaskStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED'

type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH'

type Task = {
  id: string
  title: string
  description: string
  courseId: string
  dueAt: string
  priority: TaskPriority
  status: TaskStatus
  createdAt: string
  updatedAt: string
}
```

---

# 5. 字段说明

## 5.1 id

类型：string
是否必填：是

说明：

1. 任务唯一标识
2. 用于编辑、删除、状态切换和列表渲染
3. 必须在创建任务时生成

规则：

1. 必须唯一
2. 不允许为空字符串
3. 不允许在编辑时修改
4. 必须为稳定字符串格式

---

## 5.2 title

类型：string
是否必填：是

说明：

1. 任务标题
2. 用于列表展示与详情识别
3. 是任务最主要的显示字段

规则：

1. 不能为空
2. 去除首尾空格后不能为空
3. 不允许只包含空白字符
4. 必须限制最大长度
5. 必须可读、可展示

错误示例（禁止）：

* 空字符串
* 仅空格
* null
* undefined

---

## 5.3 description

类型：string
是否必填：否，但字段必须存在

说明：

1. 任务补充说明
2. 用于承载额外备注信息

规则：

1. 允许为空字符串
2. 不允许为 undefined
3. 必须在数据结构中始终存在
4. 编辑模式下必须可回填

---

## 5.4 courseId

类型：string
是否必填：是

说明：

1. 表示该任务所属课程
2. 是 Task 与 Course 的关联字段

规则：

1. 必须指向一个合法的 Course.id
2. 不允许为空
3. 不允许引用不存在的课程
4. 不允许创建无课程任务

这是系统强制约束，任何 Task 都必须依附于 Course。

---

## 5.5 dueAt

类型：string
是否必填：是

说明：

1. 任务截止时间
2. 是任务排序、统计、逾期判断、首页展示的核心字段

规则：

1. 必须存在
2. 必须使用统一时间格式
3. 必须可被日期工具函数正确解析
4. 不允许为空字符串
5. 不允许为 null 或 undefined

说明：

dueAt 是整个系统最关键的任务字段之一，所有时间相关逻辑必须依赖该字段。

---

## 5.6 priority

类型：TaskPriority
是否必填：是

允许值：

* LOW
* MEDIUM
* HIGH

说明：

1. 表示任务重要程度
2. 参与同截止时间任务之间的排序
3. 用于 UI 标签展示

规则：

1. 只能取上述三个固定值
2. 不允许扩展
3. 不允许自由输入文本
4. 创建任务时必须有默认值

---

## 5.7 status

类型：TaskStatus
是否必填：是

允许值：

* NOT_STARTED
* IN_PROGRESS
* COMPLETED

说明：

1. 表示任务当前进展状态
2. 参与首页统计
3. 参与课程进度计算
4. 影响最近截止任务展示

规则：

1. 只能取上述三个固定值
2. 不允许扩展其他状态
3. 不允许为空
4. 创建任务时必须有默认值

---

## 5.8 createdAt

类型：string
是否必填：是

说明：

1. 任务创建时间
2. 用于记录任务初次进入系统的时间

规则：

1. 创建时必须赋值
2. 创建后不得修改
3. 必须使用统一时间格式

---

## 5.9 updatedAt

类型：string
是否必填：是

说明：

1. 任务最后更新时间
2. 用于追踪任务最近一次被修改的时间

规则：

1. 创建时必须初始化
2. 每次编辑任务或切换状态时必须更新
3. 必须使用统一时间格式

---

# 6. 字段约束规则

Task 模型必须满足以下全局约束：

1. 所有字段必须存在
2. 不允许出现 undefined 字段
3. 不允许使用 null 替代必填字段
4. 不允许缺失时间字段
5. courseId 必须合法
6. priority 必须为允许值
7. status 必须为允许值
8. description 必须始终存在，即使为空字符串

---

# 7. 默认值规则

创建新任务时必须使用以下默认值规则：

1. id：生成唯一字符串
2. title：用户输入
3. description：空字符串
4. courseId：用户选择
5. dueAt：用户选择
6. priority：MEDIUM
7. status：NOT_STARTED
8. createdAt：当前时间
9. updatedAt：当前时间

编辑任务时：

1. id 和 createdAt 不得修改
2. updatedAt 必须更新为当前时间
3. 其余字段按用户修改结果更新

---

# 8. 与 Course 的关系（强制约束）

Task 与 Course 必须满足以下关系：

1. 每个 Task 必须且只能属于一个 Course
2. Task.courseId 必须引用现有 Course.id
3. 不允许孤立任务存在
4. 删除 Course 时必须删除该 Course 下全部 Task

级联删除必须执行：

1. 找出所有 courseId 匹配的任务
2. 删除这些任务
3. 更新 task-store
4. 更新首页统计
5. 更新课程统计

---

# 9. 状态规则

Task.status 必须遵循以下业务规则：

1. NOT_STARTED 表示尚未开始
2. IN_PROGRESS 表示正在进行
3. COMPLETED 表示已完成

全局规则：

1. 已完成任务必须参与课程完成比例计算
2. 已完成任务不进入首页“最近截止任务”列表
3. 未完成任务必须参与首页待完成统计
4. 状态切换必须即时同步到全部页面

---

# 10. 优先级规则

Task.priority 必须遵循以下规则：

1. LOW 为低优先级
2. MEDIUM 为中优先级
3. HIGH 为高优先级

全局规则：

1. 优先级必须参与排序
2. 同一截止时间下，HIGH 排在 MEDIUM 前，MEDIUM 排在 LOW 前
3. UI 必须用统一标签展示优先级

---

# 11. 截止时间规则

Task.dueAt 必须遵循以下规则：

1. 所有任务都必须有截止时间
2. 任务列表默认按 dueAt 升序排序
3. 首页最近截止任务必须按 dueAt 提取
4. 逾期判断必须基于 dueAt 与当前时间比较
5. 剩余时间文案必须统一由工具函数生成

禁止：

1. 不设置截止时间
2. 在页面内手写时间差计算
3. 使用多个不同时间格式

---

# 12. 统计规则

Task 数据必须支撑以下统计：

1. 总任务数
2. 待完成任务数
3. 已完成任务数
4. 7 天内到期任务数
5. 每门课程总任务数
6. 每门课程已完成任务数
7. 每门课程未完成任务数

计算规则：

* 总任务数：全部任务数量
* 待完成任务数：status !== COMPLETED
* 已完成任务数：status === COMPLETED
* 7 天内到期任务数：dueAt 在当前时间起 7 天内且 status !== COMPLETED

所有统计必须实时从 Task 集合计算，不允许维护冗余缓存字段。

---

# 13. 筛选规则

Task 模型必须支持以下筛选维度：

1. 按 courseId 筛选
2. 按 status 筛选
3. 按 priority 筛选

规则：

1. 筛选逻辑必须通过 features/tasks/task.filters.ts 实现
2. 筛选必须基于原始 Task 集合
3. 不允许在页面中手写筛选逻辑

---

# 14. 排序规则

Task 模型必须支持固定排序规则：

1. 第一排序键：dueAt 升序
2. 第二排序键：priority（HIGH > MEDIUM > LOW）

规则：

1. 排序必须通过 features/tasks/task.sorters.ts 实现
2. 页面不得直接实现排序逻辑
3. 排序结果必须稳定且可重复

---

# 15. 存储规则

Task 必须进行本地持久化。

写入必须通过：

* services/task-service.ts
* storage/task-storage.ts

读取必须通过：

* store/task-store.ts

规则：

1. 页面不得直接访问 storage
2. 持久化结构必须与 Task 模型一致
3. 写入失败时不得假定成功
4. 读取到非法数据时必须清理或过滤

---

# 16. 状态同步规则

所有 Task 数据变更必须同步影响：

1. 首页统计
2. 首页最近截止任务
3. 课程页课程统计
4. 任务页列表
5. 任务表单页编辑结果

规则：

1. 新建任务后必须立刻同步所有页面
2. 编辑任务后必须立刻同步所有页面
3. 删除任务后必须立刻同步所有页面
4. 状态切换后必须立刻同步所有页面

---

# 17. 校验规则

创建或更新 Task 前必须进行校验：

1. id 是否存在（更新时）
2. title 是否为空
3. title 去空格后是否为空
4. courseId 是否存在且合法
5. dueAt 是否存在
6. priority 是否为允许值
7. status 是否为允许值
8. createdAt 和 updatedAt 是否存在

校验逻辑必须定义于：

* features/tasks/task.validators.ts

校验失败时：

1. 不允许写入 store
2. 不允许写入 storage
3. 必须返回错误状态
4. 页面必须显示错误提示

---

# 18. 与页面关系

## 首页

用途：

1. 统计任务数量
2. 展示最近截止任务
3. 计算 7 天内到期任务数

## 课程页

用途：

1. 计算每门课程的任务统计
2. 支撑课程完成比例展示

## 任务页

用途：

1. 展示全部任务
2. 实现筛选与排序
3. 执行删除与状态切换

## 任务表单页

用途：

1. 创建任务
2. 编辑任务
3. 删除任务

---

# 19. 类型定义要求

Task 基础类型必须定义于：

* types/task.ts

建议定义如下：

```ts
export type TaskStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED'

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH'

export type Task = {
  id: string
  title: string
  description: string
  courseId: string
  dueAt: string
  priority: TaskPriority
  status: TaskStatus
  createdAt: string
  updatedAt: string
}
```

---

# 20. 允许的衍生类型

允许存在以下衍生类型：

1. TaskFormValues
2. TaskWithCourseName
3. TaskWithDeadlineMeta
4. TaskFilterOptions

但这些类型必须基于基础 Task 类型扩展，不能替代 Task 的唯一实体定义。

---

# 21. 错误处理规则

以下情况必须视为非法 Task：

1. id 缺失
2. title 为空
3. courseId 缺失
4. courseId 指向不存在课程
5. dueAt 缺失
6. priority 非法
7. status 非法
8. 时间字段缺失
9. 数据结构不是对象

处理方式：

1. 拒绝写入
2. 从非法数据集中清理
3. 返回错误状态
4. 页面显示失败提示

---

# 22. 禁止行为

以下行为严格禁止：

1. 允许无课程任务存在
2. 允许缺失截止时间
3. 在多个模块定义不同版本的 Task 结构
4. 使用 any 表示任务类型
5. 在页面中直接写筛选逻辑
6. 在页面中直接写排序逻辑
7. 在页面中直接访问本地存储
8. 使用未定义的 status 或 priority
9. 删除课程后保留其任务
10. 为 Task 添加未在文档中定义的业务字段

---

# 23. 验收标准

必须满足以下条件：

1. 能创建合法 Task
2. Task 必须绑定合法 Course
3. 能编辑 Task
4. 能删除 Task
5. 能正确切换状态
6. 首页统计正确
7. 首页最近截止任务正确
8. 课程页统计正确
9. 任务页筛选正确
10. 任务页排序正确
11. 逾期识别正确
12. 非法 Task 数据会被识别和拒绝
13. store 与 storage 中 Task 结构始终一致

---

# 24. 依赖模块

本模型必须被以下模块使用：

* types/task.ts
* store/task-store.ts
* services/task-service.ts
* storage/task-storage.ts
* features/tasks/task.validators.ts
* features/tasks/task.filters.ts
* features/tasks/task.sorters.ts
* features/tasks/task.selectors.ts
* utils/task-date.ts
* constants/task-status.ts
* constants/task-priority.ts
* app/(tabs)/home.tsx
* app/(tabs)/tasks.tsx
* app/task-form.tsx

---

# 25. 实现优先级

最高优先级，必须在任务相关页面与服务实现前完成定义。

---

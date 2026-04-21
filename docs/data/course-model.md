
---

# course-model.md

---

# 1. 模型名称

Course（课程）

---

# 2. 模型目标

Course 模型用于表示用户的课程信息，并承担以下职责：

1. 作为任务的归属容器
2. 提供任务分组维度
3. 支撑课程视图展示
4. 支撑首页课程进度计算
5. 提供任务筛选依据

本模型是整个系统的核心结构之一，所有 Task 必须依附于 Course。

---

# 3. 使用范围

Course 模型必须用于：

1. 课程页（展示、创建、编辑、删除）
2. 任务页（筛选任务）
3. 任务表单页（选择所属课程）
4. 首页（展示课程进度）
5. 数据统计（任务分组计算）

禁止在非课程相关场景扩展该模型。

---

# 4. 数据结构定义

Course 模型必须定义为：

```ts
type Course = {
  id: string
  name: string
  color: string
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

1. 课程唯一标识
2. 用于关联 Task.courseId

规则：

1. 必须唯一
2. 不允许为空字符串
3. 必须在创建课程时生成
4. 不允许在更新过程中改变

---

## 5.2 name

类型：string
是否必填：是

说明：

1. 课程名称
2. 用于 UI 展示

规则：

1. 不能为空
2. 去除首尾空格后不能为空
3. 不允许重复（全局唯一）
4. 必须可读（用于展示）
5. 必须限制最大长度

错误示例（禁止）：

* 空字符串
* 仅空格
* 重复课程名称

---

## 5.3 color

类型：string
是否必填：是

说明：

1. 课程视觉标识
2. 用于 UI 区分课程

来源：

* constants/course-colors.ts

规则：

1. 必须从预设颜色列表中选择
2. 不允许自定义颜色值
3. 不允许为空
4. UI 必须展示该颜色

---

## 5.4 createdAt

类型：string
是否必填：是

说明：

1. 课程创建时间

规则：

1. 创建时必须赋值
2. 必须使用统一时间格式
3. 创建后不得修改

---

## 5.5 updatedAt

类型：string
是否必填：是

说明：

1. 最后更新时间

规则：

1. 创建时必须初始化
2. 每次更新课程时必须更新
3. 必须使用统一时间格式

---

# 6. 字段约束规则

Course 模型必须满足：

1. 所有字段必须存在
2. 不允许 undefined
3. 不允许 null 替代必填字段
4. 不允许缺少时间字段
5. name 必须唯一
6. color 必须合法

---

# 7. 默认值规则

创建课程时必须：

1. 生成 id
2. 设置 name（用户输入）
3. 设置 color（用户选择）
4. 设置 createdAt（当前时间）
5. 设置 updatedAt（当前时间）

---

# 8. 唯一性规则

课程名称必须全局唯一：

1. 创建时必须校验
2. 编辑时必须校验（排除自身）
3. 不允许存在重复课程名称

校验必须在：

* features/courses/course.validators.ts

---

# 9. 与 Task 的关系（强制约束）

Course 与 Task 必须满足：

1. Task.courseId 必须指向合法 Course.id
2. 不允许存在未绑定 Course 的 Task
3. Course 删除时必须删除所有关联 Task

级联删除必须执行：

1. 删除课程
2. 查找所有 Task（courseId 匹配）
3. 删除这些 Task
4. 更新 task-store
5. 更新 course-store

---

# 10. 数据统计规则

课程必须支持以下统计：

1. 总任务数
2. 已完成任务数
3. 未完成任务数
4. 完成比例

计算规则：

```text
total = tasks.length
completed = status === COMPLETED
pending = total - completed
progress = completed / total
```

规则：

1. total 为 0 时 progress = 0
2. 不允许出现 NaN
3. 必须通过 selector 或 utils 实现

---

# 11. 存储规则

Course 必须持久化存储：

写入：

* services/course-service.ts
* storage/course-storage.ts

读取：

* store/course-store.ts

规则：

1. 不允许页面直接读写 storage
2. 必须通过 service 层封装
3. 必须同步 store

---

# 12. 状态同步规则

所有课程操作必须同步：

1. 首页课程进度
2. 任务页筛选
3. 任务表单课程选择器

规则：

1. 更新课程 → 全局同步
2. 删除课程 → 同步删除任务
3. 不允许数据不同步

---

# 13. 校验规则

创建或更新课程前必须校验：

1. name 非空
2. name 去空格后非空
3. name 唯一
4. color 在合法列表中
5. id 存在（更新时）

校验失败：

1. 不允许写入
2. 返回错误
3. 页面展示错误提示

---

# 14. 与页面关系

## 课程页

1. 展示课程列表
2. 创建/编辑/删除课程

## 任务页

1. 用于筛选任务

## 任务表单页

1. 提供课程选择器

## 首页

1. 展示课程进度

---

# 15. 类型定义要求

必须定义在：

* types/course.ts

示例：

```ts
type Course = {
  id: string
  name: string
  color: string
  createdAt: string
  updatedAt: string
}
```

---

# 16. 衍生类型

允许存在：

1. CourseWithStats
2. CourseFormValues

但必须基于基础 Course 类型扩展，不允许替代。

---

# 17. 错误处理规则

以下情况必须视为无效课程：

1. id 缺失
2. name 为空
3. name 重复
4. color 非法
5. 时间字段缺失

处理方式：

1. 不写入数据
2. 返回错误
3. 页面提示

---

# 18. 禁止行为

严格禁止：

1. 允许重复课程名称
2. 允许课程无颜色
3. 删除课程不删除任务
4. 页面中直接修改课程数据
5. 使用任意字符串作为颜色
6. 在多个地方定义 Course 类型
7. 使用 any 表示课程

---

# 19. 验收标准

必须满足：

1. 能创建课程
2. 课程名称唯一
3. 能编辑课程
4. 能删除课程
5. 删除课程后任务同步删除
6. 首页课程进度正确
7. 任务页筛选正常
8. 任务表单课程选择正常
9. 所有数据结构一致
10. 无 NaN 或异常值

---

# 20. 依赖模块

必须依赖：

* types/course.ts
* store/course-store.ts
* store/task-store.ts
* services/course-service.ts
* storage/course-storage.ts
* features/courses/course.validators.ts
* features/courses/course.selectors.ts
* utils/course-progress.ts
* constants/course-colors.ts

---

# 21. 实现优先级

高优先级（核心数据模型）

---

这份文档的作用是：

锁死“课程”作为系统核心容器的结构与行为，确保任务体系稳定依附。

---

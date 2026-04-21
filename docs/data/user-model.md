

---

# user-model.md

---

# 1. 模型名称

User（用户）

---

# 2. 模型目标

User 模型用于表示当前应用中的登录用户信息，并承担以下职责：

1. 标识当前正在使用应用的用户
2. 提供首页欢迎区展示所需信息
3. 提供认证状态判断所需信息
4. 支撑正式登录与体验模式两种进入方式

本项目基础版只支持单用户本地使用场景，因此 User 模型只用于表示“当前会话用户”，不涉及多用户协作、远程账号体系或复杂权限系统。

---

# 3. 使用范围

User 模型必须用于以下模块：

1. 启动页登录状态判断
2. 登录页认证结果写入
3. 首页欢迎信息展示
4. 退出登录时清理当前用户会话
5. 本地存储中的认证信息持久化

禁止将 User 模型扩展到课程、任务之外的业务领域。

---

# 4. 数据结构定义

User 模型必须包含以下字段：

```ts
type User = {
  id: string
  name: string
  email: string
  mode: 'AUTHENTICATED' | 'GUEST'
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

1. 用户唯一标识
2. 用于区分当前用户身份
3. 必须在创建用户时生成
4. 不允许为空字符串
5. 不允许重复使用无意义占位值

规则：

1. 正式登录用户和体验用户都必须有 id
2. id 必须为稳定字符串类型
3. id 一旦生成，不得在当前会话中随意变更

---

## 5.2 name

类型：string

是否必填：是

说明：

1. 用户显示名称
2. 用于首页欢迎区显示
3. 用于本地会话展示

规则：

1. 不能为空
2. 去除首尾空格后不能为空
3. 必须为可展示文本
4. 体验模式下必须使用固定名称

示例：

* 正式登录：用户输入或系统生成的显示名
* 体验模式：体验用户

---

## 5.3 email

类型：string

是否必填：是

说明：

1. 用户邮箱
2. 用于登录标识
3. 用于认证状态持久化

规则：

1. 必须为合法邮箱格式
2. 不允许为空
3. 体验模式必须使用固定体验邮箱
4. 必须为字符串，不允许为 null

示例：

* 正式登录：[student@example.com](mailto:student@example.com)
* 体验模式：[guest@example.com](mailto:guest@example.com)

---

## 5.4 mode

类型：枚举字符串

允许值：

* AUTHENTICATED
* GUEST

是否必填：是

说明：

1. 标识当前用户进入系统的方式
2. 用于区分正式登录与体验模式

规则：

1. 只能取两个固定值
2. 不允许扩展其他模式
3. 登录页写入用户时必须明确赋值

---

## 5.5 createdAt

类型：string

是否必填：是

说明：

1. 用户记录创建时间
2. 用于本地会话数据追踪

规则：

1. 必须使用统一时间格式
2. 创建后不得修改
3. 必须在创建用户对象时赋值

---

## 5.6 updatedAt

类型：string

是否必填：是

说明：

1. 用户记录最后更新时间
2. 用于本地会话更新追踪

规则：

1. 必须使用统一时间格式
2. 创建时必须初始化
3. 若用户信息更新，必须同步修改

---

# 6. 字段约束规则

User 模型必须满足以下全局约束：

1. 所有字段必须存在
2. 不允许出现 undefined 字段
3. 不允许出现 null 替代必填字段
4. 不允许出现空对象
5. 不允许缺失时间字段
6. 不允许 mode 为未定义值

---

# 7. 默认值规则

## 7.1 正式登录用户

创建正式登录用户时必须生成：

* id：合法唯一字符串
* name：根据登录逻辑生成的显示名
* email：来自登录表单
* mode：AUTHENTICATED
* createdAt：当前时间
* updatedAt：当前时间

---

## 7.2 体验模式用户

创建体验用户时必须生成：

* id：固定规则生成的体验用户 id
* name：体验用户
* email：[guest@example.com](mailto:guest@example.com)
* mode：GUEST
* createdAt：当前时间
* updatedAt：当前时间

体验模式用户的数据结构必须与正式用户完全一致，只允许 mode 和默认身份值不同。

---

# 8. 存储规则

User 模型必须被持久化到本地存储中。

存储职责：

1. 启动页读取当前用户
2. 登录页写入当前用户
3. 退出登录时清除当前用户
4. auth-store 初始化时读取当前用户

规则：

1. 不允许页面直接读写 User 原始存储
2. 必须通过 storage/auth-storage.ts 操作
3. 必须通过 services/auth-service.ts 封装写入流程

---

# 9. 状态同步规则

User 模型必须同步到：

* store/auth-store.ts

必须满足：

1. 登录成功后立即写入 store
2. 启动页恢复会话时立即同步到 store
3. 退出登录时立即从 store 清除
4. 首页读取用户信息必须来自 store，而不是直接读 storage

---

# 10. 校验规则

User 模型在写入前必须校验：

1. id 是否存在
2. name 是否为空
3. email 是否为合法邮箱
4. mode 是否为允许值
5. createdAt 是否存在
6. updatedAt 是否存在

若任一校验失败：

1. 不允许写入 store
2. 不允许写入 storage
3. 必须返回错误状态

---

# 11. 数据恢复规则

启动页恢复用户会话时，必须校验本地 User 数据是否合法。

若合法：

1. 写入 auth-store
2. 进入首页

若不合法：

1. 清空本地认证数据
2. 不写入 auth-store
3. 跳转登录页

---

# 12. 与认证状态的关系

User 模型本身不等于登录状态，但它是登录状态的核心组成部分。

必须配合以下信息共同判断是否已登录：

1. 是否存在合法 User
2. 是否存在登录标记或认证状态字段

禁止仅凭一个 name 或 email 判断已登录。

---

# 13. 与页面的关系

## 启动页

用途：

1. 判断本地是否存在合法用户
2. 决定跳转登录页或首页

## 登录页

用途：

1. 创建正式登录用户或体验用户
2. 写入认证状态

## 首页

用途：

1. 展示欢迎信息
2. 显示用户名称

除上述页面外，User 模型不得承担课程或任务业务职责。

---

# 14. 类型定义要求

在代码中，User 模型必须定义于：

* types/auth.ts

若存在表单或存储衍生类型，可以扩展定义，但必须保证基础 User 类型唯一且一致。

建议至少包含：

```ts
type UserMode = 'AUTHENTICATED' | 'GUEST'

type User = {
  id: string
  name: string
  email: string
  mode: UserMode
  createdAt: string
  updatedAt: string
}
```

---

# 15. 衍生类型要求

允许存在以下衍生类型：

1. AuthSession
2. LoginPayload
3. GuestUserFactoryInput

但这些类型不能替代基础 User 类型。

User 始终是系统唯一用户实体定义。

---

# 16. 错误处理规则

若 User 数据存在以下问题，必须视为无效用户：

1. id 缺失
2. name 为空
3. email 非法
4. mode 非法
5. 时间字段缺失
6. 数据结构不是对象

处理方式：

1. 拒绝写入
2. 清除本地错误数据
3. 跳转登录页或返回失败状态

---

# 17. 禁止行为

以下行为严格禁止：

1. 在不同模块定义多份 User 结构
2. 使用 any 表示用户类型
3. 省略 mode 字段
4. 省略 createdAt 或 updatedAt
5. 允许 guest 用户结构与正式用户结构不一致
6. 在页面中直接拼装 User 存储格式
7. 使用不合法邮箱作为正式登录用户 email

---

# 18. 验收标准

必须满足以下条件：

1. 正式登录能创建合法 User
2. 体验模式能创建合法 User
3. 首页能正确读取并显示用户名称
4. 启动页能识别合法 User 并恢复会话
5. 非法 User 数据会被识别并清理
6. auth-store 中的用户数据结构始终一致
7. storage 中持久化的用户数据结构始终一致

---

# 19. 依赖模块

本模型必须被以下模块使用：

* types/auth.ts
* store/auth-store.ts
* storage/auth-storage.ts
* services/auth-service.ts
* features/auth/auth.validators.ts
* hooks/useAuthBootstrap.ts
* app/index.tsx
* app/login.tsx
* app/(tabs)/home.tsx

---

# 20. 实现优先级

高优先级，必须在认证流程实现前完成定义。

---
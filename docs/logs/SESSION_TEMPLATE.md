

---

# SESSION_TEMPLATE.md

---

# 使用说明

本文件用于提供开发日志的标准模板。

在每一轮任务完成后，必须：

1. 读取本文件
2. 复制完整模板
3. 填写内容
4. 追加到 `logs/DEV_LOG.md` 末尾

禁止行为：

1. 不使用模板直接写日志
2. 随意更改字段结构
3. 删除模板中的字段
4. 合并多个 Session

---

# 日志模板（必须完整复制使用）

```md
## Session XXX

### Goal
（本轮唯一目标，只能一个）

---

### Read Docs
（本轮实际阅读的文档，必须列出）

- docs/README.md
- docs/GLOBAL_RULES.md
- docs/screens/xxx.md
- logs/DEV_LOG.md（上一条记录）

---

### Changed Files
（列出所有新增或修改的文件）

- 

---

### What Was Implemented
（本轮具体实现内容，必须是客观描述）

- 

---

### Verification
（必须逐条填写，不允许省略）

- 是否符合 screens 文档：
- 是否符合 GLOBAL_RULES：
- 页面/功能是否可运行：
- 是否引入多余逻辑：
- 是否违反分层规则：
- 是否存在明显问题：

---

### Issues / Gaps
（当前未完成项或问题，必须列出）

1. 
2. 
3. 

---

### Next Step
（下一轮唯一目标，只能一个）

- 
```

---

# 填写规则（必须遵守）

1. `Goal` 只能有一个目标
2. `Changed Files` 必须列出真实文件路径
3. `Verification` 不允许写模糊结论（如“应该可以”）
4. `Issues / Gaps` 不允许留空（没有问题必须写“无”）
5. `Next Step` 只能写一个明确动作

---

# 真实 CoSens 云端闭环实验

用户明确授权将一份虚构简历和五场虚构面试提交到真实账户。角色陈予安不是账户持有者。此次操作会占用账户存储与模型用量。

## 结果

- 六份原始材料收到入库回执。全文索引仍处于 queued 或 chunking，不能称已完成原始文档全文检索。另通过官方记忆接口补跑六份原文，六个任务仍为 pending，记录在 atom-ingest-*.response.json 与 atom-job-*.json。
- 九条结构化记忆加一条从简历补充的工单事实，共十条 memory_write 回执，均含云端编号。
- 六组查询分别针对简历与五场面试，命中对应来源的职业记忆，关键事实检查通过。
- 六条实际采用的召回反馈已通过 recall_feedback 提交。
- 多场完整复盘任务生成了新方法与十一项标准，验证因工具额度耗尽而 unverifiable，没有发布。
- 第五场大任务候选方法复用，在评分阶段返回 invalid_model_output，没有有效评分。
- 缩小为碎片笔记分层任务后，云端重新生成简洁方法与八项标准，实际生成 extraction.json，验证得分 1.0，全部标准 verified，方法正式发布。
- 将此已发布方法的相同版本与相同评分标准用于第五场新片段，实际生成 output.json，复用得分 0.96875，全部标准完成验证，状态 passed。

因此，成功闭环的范围是“碎片笔记分层方法”，不能扩大解释为整份简历和五场面试的所有自动分析都已验证通过。

## 关键编号

首次完整复盘任务
execution_f565f39f31454dd6aff754c492b1745f

首次大任务复用
execution_5f6c2ef0278946089cfad8731c7777fd

通过验证的小任务
execution_2b2e8d6e87644e418589f325eb97c1c6

通过验证的第五场复用
execution_a4b9a63f816d482087af226c2e1a276f

已发布方法
recipe_9ee8313e2d9848debb52342aa885899d

学习与复用共用的方法版本
version_2dd372ee938644d4b6b039da2754d006

学习与复用共用的评分标准版本
version_0f7836d0c4124904b37acece58415373

## 真正的新生成交付物

学习任务生成 extraction.json，1024 字节。

SHA-256
7fb54c11942f39eabba1fe14b4a4e5b11647062aa706344c98e8590cc41cdaee

第五场复用生成 output.json，855 字节。

SHA-256
d798f77b80d57696c31d0549d3f88f975ac3bf2ee83a57d363c3569088313d3b

云端原始位置见 compact-current.json 与 compact-reuse-current.json 的 test_results.artifacts。当前工具只返回文件元数据，未下载完整正文。对 artifacts 接口的试读返回 404。结果页展示评分器实际引用的交付内容，明确标为摘录，不冒充原始完整文件。

学习评分器说明，主机不支持执行代码，JSON 自动解析检查未运行，结构通过回读内容确认。本次分数是 CoSens 模型评估结果，不是独立人工测评，也不能用于证明现实求职效果。

## 核查证据

- manifest.json 包含文档、记忆和任务编号。
- evidence-summary.json 为网页结果页使用的脱敏汇总。
- memory-*.request.json 与 response.json 为真实记忆写入请求和回执。
- recall-*.request.json 与 response.json 为真实召回请求和结果。
- recall-feedback.response.json 确认 stored 为 6。
- document-*.response.json 为实际文档入库回执。
- readback-*.response.json 记录最近看到的文档处理状态。
- training-current.json 保留首次未通过验证的状态。
- reuse-current.json 保留大任务复用的评分错误。
- compact-current.json 保留学习通过的评分和交付物元数据。
- compact-reuse-current.json 保留第五场复用通过的评分和交付物元数据。
- final-published-method.response.json 是用 active 选择器再次读取的方法，确认已发布版本编号。
- compact-generated-rubrics.json 包含 CoSens 生成的八项标准。
- observed-failures.json 保留失败与恢复说明。

上传时使用的一次性签名 URL 未落盘。与本实验无关的账户资料不保存在 bootstrap 回执中。原始测试回执中的账户内部编号可能存在于本机文件内，请勿随项目公开发布。

## 重现

根目录 run-live-loop.mjs 的 start、upload、write 子命令可继续使用此清单，已收到回执的条目会跳过。学习创建使用固定幂等键。verify-live-memory.mjs 会重新查询真实账户并保存结果。

watch-live-learning.mjs 接受 training、reuse、compact 或 compact-reuse，查询相应任务到终态。

已完成的测试不能在同一终态任务上直接再测。若要重新消耗模型额度重做，需要创建新的合法任务并使用新的业务提交键，不要删除清单后盲目重跑写入。

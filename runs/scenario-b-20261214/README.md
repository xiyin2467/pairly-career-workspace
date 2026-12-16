# 新测试组 B

虚构候选人林知夏，非账户持有者。1 份简历、5 场面试、5 条记忆、3 份方法草稿。

五条记忆写入并按云端编号和文本逐条核对召回成功。第四场学习 passed，分数 1，方法发布。第五场首次同版本复用 failed，分数 0.7999999999999999；历史回执保留于 reuse-current.response.json。

第五场人工修订方法后修复复测 passed，得分 0.9857142857142858。原七项 Rubrics、0.8 门槛、第五场原文和验收参考不变，c2 与 c7 均为 1.0。修订移除内部自查，允许唯一最终交付文件并禁止回读、重写、自评分和额外说明。修订方法为独立上传的人工版本，不冒充第四场原方法的新学习结果。此次为相同样本回归，不代表新增独立样本泛化通过。回执及验证记录位于 repair-01/。

汇总为 evidence-summary.json，可视化为 report.html；云端交付文件目前仅有元数据和评分器引用，没有取得完整原始正文。

原闭环重现：依次运行 node run-scenario-b.mjs start / write / recall / poll / reuse / poll reuse。修复复测重现：依次运行 node repair-scenario-b.mjs start、poll（查询到终态）、verify；固定幂等键与清单使重复 start 继续同一修复任务，不创建新任务。每次命令单独执行。

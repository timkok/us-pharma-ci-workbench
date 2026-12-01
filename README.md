# 美国制药商业情报工作台（公开只读站点，R02）

**公开手机链接（免登录、免安装）**：https://timkok.github.io/us-pharma-ci-workbench/

这是一个静态只读站点。访客筛选、打开原文和把事件加入“我的简报”都在浏览器本地完成，**不调用模型、不修改已发布数据**。简报清单只保存在本机 `localStorage`。

资料截止：2026-12-01 11:30 ET（America/New_York）。相对 2026-12-01 07:00 ET 的 R01 快照新纳入 5 条主事件，其中最值得先看的是 DEA 远程医疗 Special Registration 终版规则（事件日 2026-11-30）。

## 工作日 07:00 ET 更新（尚未启用）

仓库含可启用的 GitHub Actions 工作流 `.github/workflows/weekday-morning-update.yml`，但**日程触发已注释，默认未启用**。请只在指定候选上由用户自行打开。工作流使用两条 UTC cron（10:30 与 11:30 UTC，对应夏令时/标准时的 06:30 ET）并在作业内用 America/New_York 守卫。周一覆盖周五最近一次完整核查截止之后的周末。

程序负责下载、哈希、对比和去重：文件哈希未变则跳过模型。本环境无法确认轻量模型或低推理强度，因此日常文本核验为规则核验；复杂项记入“待核实”。

## 本地重建

```bash
cd source
node pipeline/cli.mjs reset
PCI_CUTOFF='2026-12-01T11:30:00-05:00' node pipeline/cli.mjs build
# 打开 app/index.html
node --test tests/pipeline.test.mjs tests/r02_pipeline.test.mjs
python3 tests/ui_test.py
python3 tests/r02_ui_test.py
```

站点不含任何个人或财务信息。

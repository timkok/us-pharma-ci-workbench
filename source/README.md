# 美国制药商业情报工作台 · R01（源码）

研究截止：**2026-12-01 07:00 ET**。近 7 天窗口为 2026-11-25 至 2026-12-01，其中 12/1 只覆盖到 07:00。

本工具只用 Node 18 及以上版本，**零依赖**。UI 测试需要 Python 3、Playwright 和 Chrome/Chromium。

## 目录
| 路径 | 内容 |
|---|---|
| `data/batches/` | 正式研究批次（真实公开来源）：`01_R01-A-research.json`（34 个来源、24 个主事件、12 个缺口）和 `02_R01-B-evidence.json`（1 条实质更新、5 条重复报道） |
| `scripts/seed_part*.py`, `scripts/build_seed_batches.py` | 生成上面两个批次的研究录入脚本（人工研究成果的结构化录入） |
| `pipeline/store.mjs` | 入库逻辑：逐条校验、内容哈希幂等、修订历史、去重（`canonical_doc`）、部分失败与重试、运行状态 |
| `pipeline/export.mjs`, `pipeline/cli.mjs` | 导出 JSON/CSV 和截止时点快照，并生成 `app/data.js` |
| `app/` | 静态站点：`index.html`、`app.js`、`logic.js`（前端与测试共用的业务逻辑）、`styles.css`、`data.js` |
| `tests/` | `pipeline.test.mjs`（验收 ①②③⑥）、`ui_test.py`（验收 ④⑤），`fixtures/`（只供测试使用的隔离夹具，带 TEST- 前缀），`results/` |
| `data/store/store.json` | 本地库（可删除后重建） |
| `data/export/` | 导出结果（与 Drive 中的 `data/` 相同） |

## 初始化 / 更新 / 启动
```bash
node pipeline/cli.mjs reset      # 清空本地库
node pipeline/cli.mjs build      # 按文件名顺序导入 data/batches/*.json，然后导出 data/export 和 app/data.js
node pipeline/cli.mjs status     # 查看最近运行、最近完整成功、实际覆盖和待重试项
# 增量更新：把新批次放进 data/batches/（例如 03_xxx.json）后执行
node pipeline/cli.mjs ingest data/batches/03_xxx.json && node pipeline/cli.mjs export
# 启动：双击 app/index.html（可直接用 file:// 打开），或执行
python3 -m http.server 8080 -d app   # 然后访问 http://localhost:8080
```
批次的格式是 `{batch_id, collected_at, coverage, items:[{op:'add_source'|'upsert_event'|'append_evidence', ...}], gaps}`。每条记录单独校验：失败的条目不写入，本次运行记为 `partial`；修复后重跑同一批次即可补齐，已成功的条目不会重复记修订。

## 测试
```bash
node --test tests/pipeline.test.mjs   # ①②③⑥ + 数据完整性
python3 tests/ui_test.py              # ④⑤（可用环境变量 CHROME=/path/to/chrome 指定浏览器）
```

## 关键规则
- “今天”和“近 7 天”只按事件本身的日期（ET）判断：主事件看 `event_date`，实质更新看 `change_date`，重复报道看 `report_date`。入库时间不参与判断。
- 日期按原有精度保存：日精度写 `YYYY-MM-DD`，月份精度写 `YYYY-MM`，年度精度写 `YYYY`，不会补成某一天。月份精度的日期不能证明落在某个按天划分的窗口内。
- 重复报道和程序性更新挂在主事件下，只计 1 次。
- 首页“今日”只收 A/B 级证据；只有媒体线索（C 级）的条目归入“待核实”。

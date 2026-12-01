# 验收测试报告 · R02

研究截止：2026-12-01 11:30 ET（America/New_York）。测试时间：2026-12-01 约 12:53–13:05 ET。

## 汇总

| 套件 | 通过 | 失败 | 说明 |
|---|---:|---:|---|
| node:test 逻辑与入库（含 R01 ①②③⑥ + R02） | 10 | 0 | `tests/pipeline.test.mjs` + `tests/r02_pipeline.test.mjs` |
| Playwright UI（桌面/键盘/移动 + 简报） | 17 | 0 | `tests/ui_test.py` |
| Playwright 匿名手机路径（390×844） | 10 | 0 | `tests/r02_ui_test.py`（本地 file://；公开站点复测见后） |
| 真实更新写入生产并回读 | 1 | 0 | 见下 |
| 同一批次重提 | 1 | 0 | 见下 |
| 首个快照（R01 07:00）可恢复 | 1 | 0 | 见下 |
| 隔离失败（一来源不可达） | 1 | 0 | 见下 |
| 哈希未变跳过模型（真实 CMS MFP ZIP） | 1 | 0 | 见下 |

公开站点上的匿名 curl + 无头 Chrome 复测记录在 `qa/evidence/public_anonymous_verify.json`（部署后写入）。

## 真实更新试跑（写入生产并回读）

输入：公开来源窗口批次 `03_R02-A-window-1130.json`（采集于 2026-12-01 12:48:30 ET，资料截止 11:30 ET），在已恢复的 R01 库上入库。

预期：新主事件 5，对已有事件的实质修订 0，本批重复 0，正式集未核实 0。

实际：`created: 5, updated: 0, unchanged: 0, duplicates_linked: 0, sources_added: 6, failed: 0`，状态 success。回读记录数：主事件 29，更新 1，重复 5，来源 40。新增 5 个 event_id：`EVT-20261130-DEA-TELEMED-SPECIAL-REG`、`EVT-20261201-FDA-HTLV-DRAFT-GUIDANCE`、`EVT-20261201-DEA-MYLAN-IMPORT-APP`、`EVT-20261201-DEA-GROFF-BULK-APP`、`EVT-20261201-FDA-DEVICE-BMD-CLASS`。

状态：PASS。

## 同一批次再提交

输入：再次 `ingest` 同一 `R02-A-window-2026-12-01-1130`。

预期：记录数不变，无新修订（除新增一次运行记录），created=0。

实际：`created: 0, updated: 0, unchanged: 5, sources_added: 0, failed: 0`。记录数仍为 29/1/5/40。运行历史从 3 条变为 4 条（R01-A、R01-B、R02 首次、R02 重提）。修订数保持 35。

状态：PASS。

## 首个快照可恢复

输入：`node pipeline/cli.mjs restore --from data/snapshots/snapshot_2026-12-01T0700ET.store.json`。

预期：回到 R01 07:00 库：24 个主事件，不含 DEA 远程医疗终规；该快照文件哈希与 R01 原件一致。

实际：恢复后 master=24、update=1、duplicate=5、sources=34、runs=2，无 `EVT-20261130-DEA-TELEMED-SPECIAL-REG`。快照 SHA-256 `1b5438b5b876803af86270c44dc606d0464d9d85278e5a88238ad5a376429d34` 与 `/workspace/pharma-ci-r01/source/data/export/snapshot_2026-12-01T0700ET.json` 相同。随后已把生产库恢复为含 R02 数据的版本。

状态：PASS。

## 隔离失败（一来源不可达）

输入：独立目录，监视 CMS MFP ZIP + 故意不可达地址 `https://example.invalid/pci-r02-isolated-failure`；另在隔离库上对 R02 批次注入 `--fail EVT-20261201-FDA-DEVICE-BMD-CLASS`。不写入生产库。

预期：失败计数 ≥1，未变化的已核实来源仍记 skip_model，已核实内容保留，总体不标记为完整成功。

实际：监视 `unchanged: 1`（CMS-MFP-ZIP，skip_model=true，HTTP 200），`failed: 1`（ISO-DEAD-SOURCE, fetch_failed）。入库 `status: partial`，`created: 4, failed: 1`，DEA 终规等已核实事件仍在，失败项未入库，`outstanding_failures` 含该 id。

状态：PASS。日志：`qa/evidence/isolated_watch_failure.json`。

## 源文件未变化则跳过模型（真实检查）

输入：对照 R01 保存的 CMS MFP ZIP SHA-256 `70b90c5daa3e733dc7a906f303dc2e6d7e1cd15ca2b58fafe22d494caa62fced`（60269 字节），于 2026-12-01 12:53 ET 重新下载。

预期：哈希相同，skip_model=true，模型调用 0，token 记“未提供”。

实际：4 个来源未变化并跳过模型（CMS-MFP-ZIP、CMS-MFP-PAGE、CMS-NEWSROOM、FDA-PRESS）；4 个 FR API 为首次纳入；失败 0；`token_usage.calls = 0`，input/output tokens = 未提供。

状态：PASS。日志：`qa/evidence/watch_log.json`。

## 匿名手机路径（本地）

输入：无登录态、390×844 触屏，打开本地站点。路径：发现事件 → 旧/新差异 → 打开原文链接 → 加入简报 → 返回列表；并确认匿名者不能改数据。

实际：10 项全部通过。原文为 Federal Register Public Inspection 页 https://www.federalregister.gov/public-inspection/2026-24421/special-registrations-for-telemedicine-and-limited-state-telemedicine-registrations 。无 POST/PUT/PATCH/DELETE。简报只在本机。

状态：PASS。

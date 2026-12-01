# 如何运行

公开站点：用手机浏览器直接打开 GitHub Pages 链接，无需登录或安装。

本地：

```bash
cd source
node pipeline/cli.mjs reset
PCI_CUTOFF='2026-12-01T11:30:00-05:00' node pipeline/cli.mjs build
# 打开 app/index.html
node --test tests/pipeline.test.mjs tests/r02_pipeline.test.mjs
python3 tests/ui_test.py
python3 tests/r02_ui_test.py [可选：公开 URL]
```

恢复 R01 07:00 快照：

```bash
node pipeline/cli.mjs restore --from data/snapshots/snapshot_2026-12-01T0700ET.store.json
```

日更监视（不调用模型）：

```bash
node pipeline/cli.mjs watch --baseline data/watch_cache/r01_baseline_manifest.json
```

命令还支持：`ingest`、`export`、`status`、`snapshot`。隔离测试请使用 `--store` 指向临时目录，不要写生产库。

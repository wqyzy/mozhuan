---
title: 工作区 A 批清理验证记录
status: accepted
owner: AI
created: 2026-12-11
updated: 2026-12-11
source: 2026-12-11 用户确认后的 A 批清理执行与清理后自动检查
tags: [cleanup, validation, workspace, storage]
---

# 工作区 A 批清理验证记录

## 1. 执行范围

用户于 2026-12-11 确认执行 A 批清理，并同步修复主项目目录校验规则。B 批历史验收临时克隆与调研第三方仓库克隆**未执行**。

- 删除目标：65 个文件或目录。
- 实际释放：**1,759,505,766 字节**，约 **1,678.0 MiB（1.639 GiB）**。
- 未删除：备份、旧构建、正式验收证据、原始素材、两个已登记开发工作树。
- 未提交或推送 Git。

## 2. 实际清理内容

| 类别 | 内容 | 体积 |
|---|---|---:|
| Chrome 临时配置 | MVP `_temp/` 下 14 个浏览器配置目录 | 1,396.37 MiB |
| 大体积构建日志 | 主项目 `_temp/cocos-build-stderr-3.log` | 127.05 MiB |
| Cocos 生成缓存 | 两个项目的 `game/library/`、`game/temp/`、`game/build/`、`game/profiles/` | 135.89 MiB |
| Python 字节码缓存 | 两个项目脚本与 MVP fonttools 的 `__pycache__/` | 5.91 MiB |
| 重复素材包 | MVP 中与主项目同哈希的正式素材 ZIP | 12.78 MiB |
| 未引用素材 | B09 `tea-lift-32/64/128.png` 与对应 `.meta` | 8,382 字节 |
| 空目录 | `douyin-minigame-contest-mvp/`、主项目 `_temp/design/`、`_temp/cocos-tmp/` | 0 字节 |

Cocos 生成目录会在下次打开编辑器或执行构建时自动重建；本次没有修改游戏源码、场景、Prefab 或正式素材。

## 3. 清理后验证

| 检查 | 结果 | 证据 |
|---|---|---|
| MVP 自动测试 | **162/162 通过** | `node --import ./tests/register-ts-loader.mjs --test tests/*.test.mjs` |
| 主项目工作区 validator | **通过** | 42 个必需目录、127 个必需文件、14 个允许根目录 |
| MVP 工作区 validator | **通过** | 42 个必需目录、116 个必需文件、14 个允许根目录 |
| 架构检查 | **通过** | core 8、services 3、data 10，无违规 |
| Cocos 兼容检查 | **通过** | 未发现不支持的 Set spread |
| UI 规格检查 | **未通过（既有问题）** | `GrayboxView.ts:1146` 仍使用表外颜色 `#D97836`，与清理前一致 |

## 4. 规则修复

- 主项目 validator 已允许 `.agents/` 工作树目录。
- 主项目 validator 已允许仅含 `.log` 文件的 `log/` 目录。
- `directory-standard.md` 与 `README.md` 已同步补充 `.agents/` 和 `log/` 的职责。
- MVP `2026-12-11-ui-polish-path.md` 已补齐 `updated` frontmatter，MVP validator 随之通过。

## 5. 保留项与后续建议

1. 备份目录仍为 4.38 GiB，受 30 天保留规则约束；最新一次 `2026-12-10-233940` 备份缺少完成清单，需另行修复备份流程并验证完整备份。
2. MVP 历史构建仍保留；当前工作树有大量未提交改动，旧候选包可能承担回滚点职责。
3. 正式验收证据、原始素材和已登记工作树均未清理。
4. UI 规格检查的表外颜色问题应在当前 UI 任务中按规格锁定流程处理，不属于文件清理范围。

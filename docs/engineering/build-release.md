---
title: 构建与发布流程
status: active
owner: AI
created: 2026-11-29
updated: 2026-12-08
source: Cocos 3.8.8 正式工程与当前构建尝试
tags: [engineering, build, release, bytedance]
---

# 构建与发布流程

## 当前状态

v0.1.0-rc.25-remaining-assets 全素材候选已完成 Web/Release 构建、自动化 API 裁剪、分包与包体门禁。Release 主包 2,074,444 字节，总包 14,045,426 字节，真实 AppID 已写入，自动化 API 缺席。真机矩阵、稳定性与盲测尚未验证。

## 环境

- Cocos Creator：`D:\Cocos\CocosCreator-v3.8.8\CocosCreator.exe`
- 项目：`D:\ccproject\douyin-minigame-competition-mvp\game`
- 启动前移除子进程 `ELECTRON_RUN_AS_NODE`。

## 最低流程

1. 关闭占用 game/ 的 Cocos 编辑器窗口。
2. 运行静态检查与核心逻辑测试。
3. 编辑器内完成 Main 场景回归。
4. 构建 bytedance-minigame。
5. 检查 game.js、game.json、project.config.json、AppID、方向、资源路径。
6. 运行 scripts/configure-v05-subpackages.mjs，写入官方 subPackages 配置与分包 game.js 入口。
7. 统计主包/总包体积。
8. 导入抖音开发者工具，编译、预览。
9. 真机验证触摸、生命周期、音频、安全区、性能。
10. 归档构建、校验和与验证记录到 builds/。

## 构建命令（待复验）

```powershell
$env:ELECTRON_RUN_AS_NODE = $null
& "D:\Cocos\CocosCreator-v3.8.8\CocosCreator.exe" --project "D:\ccproject\douyin-minigame-competition-mvp\game" --build "platform=bytedance-mini-game;debug=false"
```

## Debug 空构建结果

- 产物目录：`game/build/bytedance-mini-game/`。
- 必需启动文件齐全。
- 32 个文件，约 5.62MB。
- 日志明确 `Finished`；进程退出码 36 伴随默认参数警告，需以产物和日志共同判定。
- 已通过 `scripts/prepare-bytedance-build.ps1` 写入正式 AppID `tt92ade4100cde33e202`。

## 通过条件

- 构建日志出现 `build Task (bytedance-mini-game) Finished`，并生成可检查的 bytedance-mini-game 产物；Cocos 进程退出码 36 需结合默认参数警告、语法、包体与 IDE 编译共同判定。
- 生成可检查的 bytedance-mini-game 产物。
- game.js/game.json/project.config.json 齐全。
- 抖音开发者工具编译通过。
- 真机冒烟通过。

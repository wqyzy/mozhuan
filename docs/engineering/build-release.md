---
title: 构建与发布流程
status: active
owner: AI
created: 2026-11-29
updated: 2026-12-01
source: Cocos 3.8.8 正式工程与当前构建尝试
tags: [engineering, build, release, bytedance]
---

# 构建与发布流程

## 当前状态

正式工程已初始化，Main 2D 场景存在。已尝试 bytedance-minigame 空构建，但本机 Cocos 进程占用项目日志，出现 `EPERM: game/temp/logs/project.log`；隔离副本构建未产生可验证产物。当前不宣称构建通过。

## 环境

- Cocos Creator：`D:\Cocos\CocosCreator-v3.8.8\CocosCreator.exe`
- 项目：`D:\ccproject\douyin-minigame-competition\game`
- 启动前移除子进程 `ELECTRON_RUN_AS_NODE`。

## 最低流程

1. 关闭占用 game/ 的 Cocos 编辑器窗口。
2. 运行静态检查与核心逻辑测试。
3. 编辑器内完成 Main 场景回归。
4. 构建 bytedance-minigame。
5. 检查 game.js、game.json、project.config.json、AppID、方向、资源路径。
6. 统计主包/总包体积。
7. 导入抖音开发者工具，编译、预览。
8. 真机验证触摸、生命周期、音频、安全区、性能。
9. 归档构建、校验和与验证记录到 builds/。

## 构建命令（待复验）

```powershell
$env:ELECTRON_RUN_AS_NODE = $null
& "D:\Cocos\CocosCreator-v3.8.8\CocosCreator.exe" --project "D:\ccproject\douyin-minigame-competition\game" --build "platform=bytedance-minigame;debug=true"
```

## 通过条件

- 命令退出码 0。
- 生成可检查的 bytedance-minigame 产物。
- game.js/game.json/project.config.json 齐全。
- 抖音开发者工具编译通过。
- 真机冒烟通过。

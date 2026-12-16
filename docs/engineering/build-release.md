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

正式工程已初始化，Main 2D 场景存在。使用正确平台 ID `bytedance-mini-game` 的 debug/release 空构建均已完成，产物齐全；当前包体约 5.62MB，主包 ≤4MB 仍需优化。抖音 CLI、模拟器编译、预览二维码与首次真机启动已通过；完整真机矩阵与稳定性待验证。

## 环境

- Cocos Creator：`D:\Cocos\CocosCreator-v3.8.8\CocosCreator.exe`
- 项目：`D:\ccproject\douyin-minigame-competition\game`
- 启动前移除子进程 `ELECTRON_RUN_AS_NODE`。

## 最低流程

日常开发验证到预览为止；需要上传测试通道时，先按 [抖音预览与测试通道上传 SOP](../operations/douyin-preview-upload-sop.md) 完成预检，不按“先传一次看报错”的方式试错。

1. 关闭占用 game/ 的 Cocos 编辑器窗口。
2. 运行静态检查与核心逻辑测试。
3. 编辑器内完成 Main 场景回归。
4. 构建 bytedance-minigame。
5. 检查 game.js、game.json、project.config.json、AppID、方向、资源路径。
6. 统计主包/总包体积。
7. 导入抖音开发者工具，编译、预览；确需上传时按 SOP 执行并保存回执。
8. 真机验证触摸、生命周期、音频、安全区、性能。
9. 归档构建、校验和与验证记录到 builds/。

## 常用构建命令

```powershell
$env:ELECTRON_RUN_AS_NODE = $null
& "D:\Cocos\CocosCreator-v3.8.8\CocosCreator.exe" --project "D:\ccproject\douyin-minigame-competition\game" --build "platform=bytedance-mini-game;debug=true"
```

## Debug 空构建结果

- 产物目录：`game/build/bytedance-mini-game/`。
- 必需启动文件齐全。
- 32 个文件，约 5.62MB。
- 日志明确 `Finished`；进程退出码 36 伴随默认参数警告，需以产物和日志共同判定。
- 已通过 `scripts/prepare-bytedance-build.ps1` 写入正式 AppID `tt92ade4100cde33e202`。

## 通过条件

- 命令退出码 0。
- 生成可检查的 bytedance-minigame 产物。
- game.js/game.json/project.config.json 齐全。
- 抖音开发者工具编译通过。
- 真机冒烟通过。

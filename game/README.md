# Cocos Creator 游戏工程

## 当前状态

- 引擎：Cocos Creator 3.8.8。
- 项目：furnace-fire，2D 竖屏。
- 基线：furnace-fire v0.1 + game-design v0.4 draft。
- 正式工程已初始化；编辑器与抖音空构建结果见 [基线验证](../../docs/validation/2026-12-01-furnace-fire-baseline-validation.md)。

## 目录

- assets/：场景、脚本、Prefab、动画、资源与 .meta。
- settings/：项目设置。
- library/、temp/、local/、build/、profiles/：生成目录，不提交。

## 启动

```powershell
$env:ELECTRON_RUN_AS_NODE = $null
& "D:\Cocos\CocosCreator-v3.8.8\CocosCreator.exe" --project "D:\ccproject\douyin-minigame-competition\game"
```

## 下一步

1. 在编辑器创建 Main 场景与基础节点。
2. 建立 bootstrap/scenes/gameplay/ui/services/data/common 分层。
3. 实现 1 个手工订单灰盒。
4. 完成 bytedance-minigame 空构建与真机链路。

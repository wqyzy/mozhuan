---
title: 抖音开发者工具编译与预览验收
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: douyinide CLI、抖音开发者工具 V4.5.7、Console 与截图实测
tags: [validation, douyin, preview, compile, furnace-fire]
---

# 抖音开发者工具编译与预览验收

## 环境

- IDE：抖音开发者工具 V4.5.7。
- CLI：`D:\抖音开发者工具\@bytedminiprogram-ide\resources\douyin-ide-skill\douyinide.cmd`。
- 登录状态：有效。
- 项目类型：microgame。
- 项目路径：`D:\ccproject\douyin-minigame-competition\game\build\bytedance-mini-game`。
- 窗口 ID：3。

## 编译

命令：

```powershell
douyinide simulator-compile -c DeepSeek --window-id 3
```

结果：`ok: true`。

Console 证据：

- `LoadScene db://assets/main.scene: 17.647216796875 ms`
- 无 error 级日志。
- 有 2 条 es6→es5 大文件忽略警告（>500KB），需在包体优化阶段处理。

## 截图

- 路径：`C:\Users\yzywq\AppData\Local\Temp\1796100140712.png`
- 尺寸：786 × 1704，scale 2.0，viewport 393 × 852。
- 结果：空场景全黑，符合当前 Main 场景无内容预期；不代表游戏已完成。

## 预览

命令：

```powershell
douyinide preview -c DeepSeek --window-id 3 --show-in-ide --file-name "C:\Users\yzywq\AppData\Local\Temp\furnace-fire-preview.png"
```

结果：

- `ok: true`
- `currentPage: qrcode`
- schema：`https://t.zijieimg.com/i4RLschv/`
- 二维码：`C:\Users\yzywq\AppData\Local\Temp\furnace-fire-preview.png`

## 结论

- 抖音模拟器编译：通过。
- 预览二维码：已生成并在 IDE 显示。
- 真机扫码：用户已确认可正常打开，无报错。
- 稳定性、性能、包体 ≤4MB：待完成。

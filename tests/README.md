# 测试

保存引擎外自动测试、规则测试和验收脚本。引擎内测试场景和 Cocos 测试代码随 game/ 工程管理。

## 运行方式

Cocos 源码使用无扩展名 TypeScript 导入；Node 测试通过本地 resolver 兼容该写法：

```powershell
node --import ./tests/register-ts-loader.mjs --test tests/*.test.mjs
```

架构门禁与包体门禁：

```powershell
node scripts/check-architecture.mjs
node scripts/check-package-size.mjs
```

# 自动修改器 · Auto Trainer

GP-Next 脚本模组：进游戏后**自动开启「自动收集 / 无冷却 / 解除融合数量限制」**，不用每次再手点修改器面板。

A GP-Next script mod for PvZ2 Gardendless: **switches on auto-collect, no plant-card cooldown and unlimited fusion count** automatically, so you don't have to re-toggle the trainer panel every session.

---

## 中文

### 自动开启的三项

- **自动收集** —— 阳光、金币等掉落物一出现就收走；
- **无冷却** —— 植物卡片冷却视为完成，卡片随时可点；
- **解除融合数量限制** —— 融合植物不再受数量上限约束。

装上即生效，没有面板也没有快捷键；想临时关掉就在「模组」列表里禁用，不想用了直接删除。

### 安装

1. 设置 → 实验性功能 → 开启 **JS Modding**；
2. 下载 Releases 里的 `auto-trainer-x.y.z.zip`；
3. 模组 → 导入 ZIP → 重启游戏。

### 要求

- 游戏版本 `0.16.31`
- GP-Next `>= 1.5.6`
- 已开启 `experimental.jsModding`

### 原理

运行时挂钩三处：掉落物更新后补一次自动收取、卡片冷却结算时视为完成、融合登记时放开数量上限。不写存档、不改数据文件、不刷资源。退出时恢复原接口，避免重复挂钩。

### 已知限制

- 与其它挂钩同样三处接口的模组可能互相覆盖；
- 个别自定义关卡自带融合逻辑时，数量限制可能仍按其规则执行。

### 更新日志

- **1.0.4** — 修复部分环境找不到引擎模块导致三项全不生效；改为更稳健的模块/类查找并加诊断日志
- 1.0.3 — 改为可热重载，修复「非可重载 JS 模组不支持」的导入报错
- 1.0.0 — 首个版本

### 许可证

MIT，见 [LICENSE](LICENSE)。

---

## English

### What it turns on

- **Auto-collect** — sun, coins and other drops are picked up as soon as they appear;
- **No cooldown** — a plant card's cooldown counts as finished, so cards stay clickable;
- **Unlimited fusion count** — fused plants are no longer capped.

Install and it works: no panel, no hotkey. Disable it in the Mods list to turn it off temporarily, delete it to remove it.

### Install

1. Settings → Experimental Features → enable **JS Modding**;
2. Download `auto-trainer-x.y.z.zip` from Releases;
3. Mods → Import ZIP → restart the game.

### Requirements

- Game `0.16.31`
- GP-Next `>= 1.5.6`
- `experimental.jsModding` enabled

### How it works

Runtime hooks in three places: an auto-collect pass after a drop updates, a cooldown treated as finished while it settles, and the count cap lifted when a fusion is registered. No save writes, no data-file edits, no resource grants. Originals are restored on dispose.

### Known limitations

- Other mods hooking the same three entry points may override each other;
- A few custom levels with their own fusion logic may still enforce their cap.

### Changelog

- **1.0.4** — fix engine modules not found in some environments; more robust lookup plus diagnostics
- 1.0.3 — made reloadable, fixing the "non-reloadable JS mods are not supported" import error
- 1.0.0 — first release

### License

MIT, see [LICENSE](LICENSE).

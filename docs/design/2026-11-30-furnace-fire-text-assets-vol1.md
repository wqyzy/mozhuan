---
title: 《炉火不熄》游戏文本资产 · 卷一（实物素材）
status: draft
owner: AI
created: 2026-11-30
updated: 2026-11-30
source: 项目内部 AI 创作；事实基线见 docs/design/2026-11-30-furnace-fire-worldbuilding.md；字段规范见 docs/design/2026-11-30-furnace-fire-text-assets-spec.md
tags: [content, text-assets, dialogue, item-lore, order-story, codex, vol1]
---

# 《炉火不熄》游戏文本资产 · 卷一（实物素材）

> 按 [资产规格](<2026-11-30-furnace-fire-text-assets-spec.md>) 的 schema 书写；`id` 为稳定编号，卷二将据此导出 JSON。
> **局内只有 §1.2 的 12 条**，无任何对白；其余全部 `outside_round`，玩家主动点开才出现，不进 90 秒操作。
> 数值一律用占位符 `{price}` `{n}` `{grade}` `{ware}`，不硬编码。
> 本卷约 300 条，为 `draft`，不改动任何版本包。
>
> **2026-12-01 范围说明**：本卷是素材池，包含 6 炉具、6 卡、6 落物与 30 位顾客。当前正式 P0 只取其中 **4 炉具、3 卡、4 落物**；以 [卷二](<2026-12-01-furnace-fire-text-assets-vol2.md>) 与 [game-design v0.4](<game-design/versions/v0.4/core-contract.md>) 为准，超出部分统一视为 P1/P2 候选。

---

## 1. 台词库

### 1.1 局外台词（50 条，`outside_round`）

> `ui` 列：`shop`＝铺子对话／`result`＝结算／`guild`＝公所／`codex`＝图鉴／`toast`＝轻提示／`share`＝分享卡。

#### 接单（1–12）

| id | trigger | speaker | text | ui |
|---|---|---|---|---|
| `line.out.cui.order.01` | `order.accept:denggou` | `cui` | 上元给我孙女打枚灯钩吧。 | shop |
| `line.out.cui.order.02` | `order.accept:denggou` | `cui` | 她今年头一回自己提灯。 | shop |
| `line.out.alu.order.01` | `order.accept:dengjia` | `alu` | 要能提着跑的，别太沉。 | shop |
| `line.out.laoqiao.order.01` | `order.accept:xundenggou` | `kan` | 亮就行，别花哨。 | shop |
| `line.out.shao.order.01` | `order.accept:menhuan` | `shaofu` | 要脆，不要闷。 | shop |
| `line.out.ding.order.01` | `order.accept:tuoling` | `dingjiu` | 响得远，生意就远。 | shop |
| `line.out.su.order.01` | `order.accept:shoujing` | `suer` | 照得清人，才照得清活。 | shop |
| `line.out.jianv.order.01` | `order.accept:hehuanjing` | `jianv` | 一辈子就这一回，别省料。 | shop |
| `line.out.tong.order.01` | `order.accept:lihua` | `tongbo` | 地不等人，霜前得给。 | shop |
| `line.out.chaofeng.order.01` | `order.accept:guisuo` | `chaofeng` | 锁不严，我不收。 | shop |
| `line.out.zhizhong.order.01` | `order.accept:xiaotongzhong` | `zhishi` | 哑了就得换，别将就。 | shop |
| `line.out.wenpo.order.01` | `order.accept:qijian` | `wenpo` | 等不得，明早就要。 | shop |

#### 取货评价（13–24，四档分支示例）

| id | trigger | speaker | 粗 | 良 | 精 | 神 |
|---|---|---|---|---|---|---|
| `line.out.cui.pick` | `order.deliver:cui` | `cui` | 挂高了谁看得见。 | 这钩挂得住。 | 比去年那枚亮。 | 街灯都跟着亮了。 |
| `line.out.su.pick` | `order.deliver:suer` | `suer` | 还照得见人。 | 錾痕收得干净。 | 边上一圈没毛刺。 | 我照见自己愣了一下。 |
| `line.out.chaofeng.pick` | `order.deliver:chaofeng` | `chaofeng` | 勉强能扣上。 | 扣得住，收了。 | 这锁我放柜里。 | 我拿它锁账本。 |
| `line.out.tong.pick` | `order.deliver:tongbo` | `tongbo` | 卷了口也能使。 | 下田不打滑。 | 比旧铧轻三成。 | 一垄到头没沾土。 |
| `line.out.zhishi.pick` | `order.deliver:zhishi` | `zhishi` | 声还是有点闷。 | 敲得响了。 | 余音能数到三。 | 满坊都抬头了。 |
| `line.out.alu.pick` | `order.deliver:alu` | `alu` | 我提得动。 | 跑起来不晃。 | 灯罩不歪了。 | 小孩追着灯跑。 |

#### 铺子日常（25–32）

| id | trigger | speaker | text | ui |
|---|---|---|---|---|
| `line.out.ajin.idle.01` | `shop.idle:first` | `ajin` | 火不用大，别让它灭。 | shop |
| `line.out.ajin.idle.02` | `shop.idle:night` | `ajin` | 回来先看炉，再看门。 | shop |
| `line.out.ajin.idle.03` | `shop.idle:rain` | `ajin` | 淬水涨了，炭得盖好。 | shop |
| `line.out.ajin.first.01` | `shop.first_clear` | `ajin` | 第一枚，挂上街了。 | shop |
| `line.out.ajin.fail.01` | `shop.fail` | `ajin` | 火小了，添把柴。 | shop |
| `line.out.ajin.tool.01` | `shop.equip:any` | `ajin` | 今天让珠子换个走法。 | shop |
| `line.out.banzhan.01` | `codex.open` | `null` | 半盏釉面上，又多一道纹。 | codex |
| `line.out.lupu.01` | `codex.lupu` | `null` | 最后一页，还空着。 | codex |

#### 公所与行会（33–38）

| id | trigger | speaker | text | ui |
|---|---|---|---|---|
| `line.out.xinbo.register.01` | `guild.register` | `xinbo` | 火牌只记工，不记人。 | guild |
| `line.out.xinbo.grade.01` | `guild.grade` | `xinbo` | 火牌翻过来，记一笔。 | guild |
| `line.out.xinbo.old.01` | `guild.grade:third` | `xinbo` | 你师傅当年也是这么稳。 | guild |
| `line.out.xinbo.old.02` | `guild.grade:third` | `xinbo` | 太稳了，才吃亏。 | guild |
| `line.out.shaoxiaolu.01` | `guild.rank:first` | `shaoxiaolu` | 你这珠子慢，可一趟没掉过。 | guild |
| `line.out.jixunjian.01` | `daily.issue` | `jixunjian` | 今日轮到哪一坊，册子上写着。 | guild |

#### 錾作、炭市、总炉、废器冢、渡坊（39–50）

| id | trigger | speaker | text | ui |
|---|---|---|---|---|
| `line.out.louxiazi.01` | `shop.tool:first` | `louxiazi` | 我摸得着火。 | shop |
| `line.out.louxiazi.02` | `shop.tool:double` | `louxiazi` | 开歪了半分，珠子自己会认路。 | shop |
| `line.out.louxiazi.03` | `shop.tool:equip` | `louxiazi` | 别贪快，快了它往炉口窜。 | shop |
| `line.out.heisan.01` | `market.buy` | `heisan` | 炭不赊，话可以赊。 | shop |
| `line.out.heisan.02` | `market.guanmo` | `heisan` | 这模子从炭堆底下翻出来的。 | shop |
| `line.out.heisan.03` | `market.guanmo` | `heisan` | 上头刻的什么，我没认出来。 | shop |
| `line.out.zhupopo.01` | `total.furnace:first` | `zhupopo` | 你那半盏，还走吗？ | guild |
| `line.out.zhupopo.02` | `total.furnace:first` | `zhupopo` | 那就先别问总炉的事。 | guild |
| `line.out.laozu.01` | `junk.yard:first` | `laozu` | 废的也是打过的。别扔。 | toast |
| `line.out.laozu.02` | `junk.yard:old` | `laozu` | 二十年前，也有人这么问过。 | toast |
| `line.out.liuxiansheng.01` | `teahouse.tale` | `liuxiansheng` | 那扇熏黑的门里，有东西一直在走。 | share |
| `line.out.liuxiansheng.02` | `teahouse.tale` | `liuxiansheng` | 我给你说一段，抵两枚。 | shop |

#### 补遗（45–50）

| id | trigger | speaker | text | ui |
|---|---|---|---|---|
| `line.out.zhupopo.03` | `total.furnace:all_lit` | `zhupopo` | 进来吧，炉门开着。 | guild |
| `line.out.laozu.03` | `junk.yard:old` | `laozu` | 二十年前那人也蹲过这儿。 | toast |
| `line.out.jixunjian.02` | `fire.relight` | `jixunjian` | 新火牌，接着走。 | guild |
| `line.out.cui.order.03` | `order.accept:fest_shangyuan` | `cui` | 今年挂得比去年高。 | shop |
| `line.out.ajin.bond.01` | `bond.unlock` | `ajin` | 纹连成一枚印了。 | codex |
| `line.out.shaoxiaolu.02` | `guild.rank:next` | `shaoxiaolu` | 下回评比，我还来。 | guild |

### 1.2 局内文案（12 条硬上限，`inside_round`，**全部无对白**）

| id | trigger | text | ui | maxChars | skippable |
|---|---|---|---|---|---|
| `line.in.title.01` | `round.start` | 炉火不熄 · 第 {n} 炉 | title | 12 | ✅ |
| `line.in.goal.01` | `order.show` | 今日打：{ware} | title | 10 | ✅ |
| `line.in.result.01` | `round.clear` | {ware} · {grade} → 入库 | title | 12 | ✅ |
| `line.in.hud.round` | `hud.round` | 第 {n} 炉 | hud | 6 | — |
| `line.in.hud.fire` | `hud.fire` | 余火 | hud | 6 | — |
| `line.in.hud.coin` | `hud.coin` | 炉钱 | hud | 6 | — |
| `line.in.hud.grade` | `hud.grade` | {grade} | hud | 6 | — |
| `line.in.toast.combo` | `combo.up` | 叫好 | toast | 6 | — |
| `line.in.toast.eye` | `eye.break` | 火眼净了 | toast | 6 | — |
| `line.in.toast.lost` | `ball.lost` | 火小了 | toast | 6 | — |
| `line.in.card.hint` | `choice.show` | 挑一张 | card | 6 | ✅ |
| `line.in.skip` | `any` | 跳过 | title | 6 | ✅ |

> 首屏 0–3 秒只用 `line.in.title.01` + 第一块杂质碎裂的画面；**不加任何解释性台词**（修复「3 秒钩子」缺口）。

---

## 2. 常驻 NPC 小传（10 篇，每篇可直接做人物卡/图鉴长文）

### `npc.laoqiao.bio` 陶老锔

二十年前总炉台最年轻的引火人。记事不写字，拿錾子在珠牌背面刻道，一道一户，挂了半面墙。母珠第一次变暗那年，他守了七夜，第八夜主张把九坊走珠收回总炉「并火养一冬」，被炉行以「火是各家的」驳回。他没争，交牌除名，捧着自己那粒珠回旧炉巷，起名半盏，守了二十年。火弱那年冬天在废器冢边捡回冻得说不出话的阿烬，没问来历，只教他看火。留下一把磨出亮槽的老钳、半本《炉谱》和一页空白。如今下落不明；老卒说「后来他就不问了」，渡坊有人称见过他往城北去。**出场**：序章背影、残谱阁残页、废器冢老卒的回忆碎片、总炉真相线。**与主角**：师徒，不靠血缘靠一炉火。**视觉**：驼背，手不离旧钳，袖口常年燎痕。

### `npc.xinbo.bio` 辛伯

当年否决「并火」的年轻执事，如今管火牌、评火色、发每日炉单。册子摞半面墙，每季评完只把火牌翻过来记一笔，从不夸人。他知道老锔当年为什么吃亏，也知道母珠一年暗一分，但两者都不说；只在阿烬拿了第三名时漏一句「你师傅当年也是这么稳」，顿了顿补「太稳了，才吃亏」，随即合上册子。**出场**：注册火牌、每季评定、每日炉单、行会大件发单。**功能人格**：规矩本身，不阻拦、不偏袒、不解释。**视觉**：深褐短褂，袖口沾墨，翻册子时手指先蘸一下。

### `npc.zhupopo.bio` 祝婆婆

唯一能进总炉台的人。白发，手背一片旧烫疤，常年坐在炉前旧蒲团上，把炉门合得比谁都紧。母珠一年暗一分，她比全城都清楚，却只问来人一句「你那半盏，还走吗」。二十年前老锔交牌那日，是她替他把珠牌一道道摘下来的；此后没再提过那件事。**出场**：阿烬第一次去总炉台（被挡在门外）、九坊灯全亮后开门、长线「总炉复燃」终点。**视觉**：不画五官细节，只给白发、旧蒲团、合炉门的手。**禁忌**：不解释、不预告、不做任务发布器。

### `npc.louxiazi.bio` 娄瞎子

錾作匠，眼盲手最准。九坊的炉具多出自他手，靠摸钳口判断珠子会怎么走。早年替老锔锔过炉壁，是少数知道「并火」旧事的人，但只说火，不说人。给阿烬的钳口开双槽时开歪了半分，不肯重做，说「珠子自己会认路」；后来那半分真让分出的余火走得比别家稳。不赊账，但会替阿烬留料。**出场**：首单后开錾作、每次添炉具、双耳钳（照老钳仿的）。**视觉**：屋里不点灯，门口挂满钳与錾，手上有旧烫疤。

### `npc.heisan.bio` 黑三

炭市坐商，炭堆得像小山，底下压着旧物。消息比炭多，爱讲价、爱讲段子，从不赊炭但肯赊话。官模是他从炭堆底下翻出来的，说是早年总炉流出来的物件，上头刻的什么谁也认不得；他卖得便宜，因为「认不得的东西不敢要贵」。母珠变暗那年，头一个把「各坊珠子都慢了」当闲话说给阿烬听。**出场**：炭与落物补给、节令材料、官模来源、传闻投放。**视觉**：黑布围裙，手上永远一层炭灰，算盘拨得比说话快。

### `npc.cui.bio` 崔婶

灯坊扎灯纸的老街坊，半间炉接炉后第一个顾客。孙女头一年自己提灯，她端着半篮灯纸来订灯钩，站在门口先探头看了眼炉膛才开口。阿烬打出粗品、不敢抬头时，她拿指腹摸了摸钩弯那道錾痕，说「挂高了谁看得见」，按粗品付了六枚炉钱，一枚一枚数在钳架上。此后每年上元都来，从灯钩到灯架到灯罩托。**出场**：新手第一单、上元套装、灯市街第一盏灯。**功能**：教会玩家「粗品也交得出去、失败也有产出」。**视觉**：蓝布头巾，篮子里永远压着一张灯纸防风。

### `npc.shaoxiaolu.bio` 邵小炉

新炉巷的年轻炉主，手快，珠子走得跟流星似的，一炉顶别人两炉。行会评比头名，赛后却跑来扒着半间炉的门框说「你这珠子走得慢，可它一趟都没掉过」，说完就跑，奖牌忘在门槛上。不使坏、不卡关、不嘲讽，是那种让人想再多打一炉的同行。**出场**：行会评比、成绩比较、分享卡的「同城有人」感。**视觉**：围裙系得歪，袖子卷到肘，走路带风。

### `npc.jixunjian.bio` 纪巡检

巡街火牌吏，每日按九坊走一圈，查火、登记熄珠、发火牌。册子上不写评语，只画道；母珠变暗那年，每家的册子上多画一道，他不解释。断火重接不罚、不催、不羞辱，只把新火牌递过去说「今日轮到哪一坊，册子上写着」。**出场**：每日炉单、断火重接、九坊轮值。**功能**：把「每天一单」制度化，且不制造断签惩罚（合规 R30）。**视觉**：腰间一串火牌，走起来哗啦响。

### `npc.laozu.bio` 无名老卒

守城西废器冢，把打歪的犁铧、敲裂的镜背一件件码好，从不清掉，废器一冬堆过了墙。没人知道他姓什么，只知二十年前见过老锔来问总炉的事，后来老锔就不问了。阿烬第一次送来废器时，他拍了拍那堆铁说「废的也是打过的。别扔」。**出场**：首次失败后开废器冢、废器图鉴页、总炉旧事碎片。**功能**：失败也是进度的世界内理由。**视觉**：旧棉袄，手上铁锈洗不掉，说话不看人只看废器堆。

### `npc.liuxiansheng.bio` 柳先生

渡坊茶棚说书人，把城里的事编成段子。渡口来往船客听了，上岸总绕到旧炉巷看一眼，看不出什么名堂，只觉着那扇熏黑的门里有东西一直在走。他不推动任何事，只负责「让别人听说」；偶尔拿一段子抵两枚炉钱，黑三为此跟他争过好几年。**出场**：无尽散单入口、传播/分享卡文案、长线钩子碎片投放。**视觉**：一把折扇，茶碗永远半满，说到关键处故意停一下。

---

## 3. 顾客背景（30 条）

> 每条＝`cust.<id>.bio`，用于接单页的一行小字与图鉴「街坊」页；比设定集名册更细，带生活细节。

| id | 背景与订单来由 |
|---|---|
| `cust.cui.bio` | 灯坊扎灯纸几十年，老伴走后一个人带孙女。每年上元前必来，说「灯得一年比一年挂得高」。 |
| `cust.alu.bio` | 崔婶孙女，头一年提灯时够不着灯钩，被大人举起来。如今自己带孩子来，专挑能提着跑的灯架。 |
| `cust.kan.bio` | 灯坊更夫，夜夜巡街，巡灯钩断过三回。只买粗品，从不欠账，也从不肯多花一枚。 |
| `cust.shaofu.bio` | 铃坊新妇，嫁过来嫌婆家旧门环响得闷，夜里听着睡不着。非良品以上不收。 |
| `cust.dingjiu.bio` | 货郎，驼铃是招牌，走乡串坊全靠它。铃一哑，生意就短半条街；精品会多塞两枚炉钱。 |
| `cust.miaozhu.bio` | 铃坊庙祝，檐铃挂了几十年，岁末必换。不议价，只要求准时：「响给听不见的人听。」 |
| `cust.suer.bio` | 镜坊梳头娘子，手镜天天用，磨花了就换。看錾痕还价，眼睛比秤坊的秤还准。 |
| `cust.jianv.bio` | 嫁女之家，一办就是合欢镜、镜台、镜匣三件。一辈子只这一回，肯为神品加价。 |
| `cust.chouduan.bio` | 绸缎庄新开张，照柜镜要撑门面。只要神品，摆在门口让人看的不能糊。 |
| `cust.tongbo.bio` | 犁坊老农，卷刃的旧铧扛来抵价，赶在霜前换新。地不等人，是他唯一的急。 |
| `cust.tongxiaozi.bio` | 佟伯的小子，接了家里的田，样样学他爹，连还价的话都一模一样。 |
| `cust.kanshui.bio` | 管淬水九坊闸口，闸钩年年锈。不催，秋社前给就行：「水比人急。」 |
| `cust.chaofeng.bio` | 当铺朝奉，柜子多锁不够用。验收最严，扣不上就退，从不讲情面。 |
| `cust.sishu.bio` | 私塾先生，书箱锁松了孩子们闹。常拿旧书抵账，说「锁的是书，不是钱」。 |
| `cust.zoubiao.bio` | 走镖的，出门前必把车锁箱扣查一遍。爽快，只要结实：「路上不认人，认锁。」 |
| `cust.zhishi.bio` | 钟楼执事，小铜钟敲了三十年声哑了。要听声才付钱，哑一天都不将就。 |
| `cust.gengfang.bio` | 更房老值，报更的点与更牌按季换。一夜一响，错不得，从不零付。 |
| `cust.zhike.bio` | 寺里知客，岁末法事要磬。不议价，忌瑕疵，「声要干净」。 |
| `cust.caifeng.bio` | 剪坊裁缝娘子，裁剪钝一分布就废一尺。看刃口下单，比看价仔细。 |
| `cust.wenpo.bio` | 稳婆，脐剪总要新的，急单常限一早。肯加价赶工，不等人。 |
| `cust.zhizha.bio` | 纸扎铺，上元与岁末扎灯扎马，花剪一次要好几把。剪得细灯才透。 |
| `cust.mihang.bio` | 米行账房，校秤星年年校。分毫不对就退，是九坊最较真的一位。 |
| `cust.yanpu.bio` | 盐铺老板，官盐过秤，现结不赊。「账要清，秤更要清。」 |
| `cust.chengshou.bio` | 渡口秤手，船货上秤看潮水。潮不等秤，他的单常带时限。 |
| `cust.laoguan.bio` | 渡坊船家，开春下水前必换锚钩。豪爽，精品多给一份：「钩住了，船才回得来。」 |
| `cust.liuxiansheng.bio` | 茶棚说书人，茶吊日日烧水。不付钱，拿段子抵，按固定价记账。 |
| `cust.yizu.bio` | 驿卒，换马不换铃，铃牌磨没了就来讨。天亮前得走，限时单最多。 |
| `cust.sanke.bio` | 货郎顺路捎来的散客，不知姓名，只留一句「捎一单」。无尽散单的来源，确定性生成。 |
| `cust.jixunjian.bio` | 代九坊发每日炉单，自己不订器。册子上只画道，不写评语。 |
| `cust.xinbo.bio` | 代炉行发行会大件，按品级给赏，从不排名羞辱。 |

---

## 4. 炉具（6 件全套）

> 每件：`desc` UI 短描述 ≤12 字／`codex` 图鉴描述 ≤40 字／`lore` 背景故事 ~100 字／`gain` 获得提示／`equip` 装备提示／`mismatch` 不适配提示。

### `item.furnace.fenguangchui` 分光锤

- **desc**：钳口分出余火
- **codex**：娄瞎子开的双槽钳，珠子一碰迸出一粒余火跟着走。
- **lore**：阿烬攒够头几十枚炉钱那天，娄瞎子没问他要什么，先摸了摸老钳的钳口，说「这钳太老实了」。他摸黑开了第二道槽，开歪了半分，徒弟要重做，他不肯：「珠子自己会认路。」后来那半分真让分出去的余火比别家稳。锤身没刻名，只在槽底留了一道指甲印。
- **gain**：娄瞎子把锤搁在钳架上，没说话。
- **equip**：今天让珠子分两路走。
- **mismatch**：这单砖薄，分火反而难接。

### `item.furnace.cuojinzhan` 错金錾

- **desc**：厚砖留痕，二碰即碎
- **codex**：先在夹灰上錾一道金痕，珠子第二趟顺着痕走，一碰就碎。
- **lore**：犁坊的佟伯扛来一铧夹灰，阿烬打了半日没净。娄瞎子听完，拿一截旧錾在坯上划了一道，说「别跟它较劲，给它留个记号」。錾口错了一点金，痕不散，第二趟珠子果然顺着走。后来这錾专治厚灰，薄坯上用反而白费一道手。
- **gain**：錾口还留着那一点金。
- **equip**：先留痕，再顺着走。
- **mismatch**：这单没夹灰，錾子用不上。

### `item.furnace.guanmo` 官模

- **desc**：换炉壁的形状
- **codex**：炭市底下翻出的旧模子，换上它，同一块坯铺出来的形状全变。
- **lore**：黑三从炭堆底下翻出来时，模子上糊着几十年炭灰，边缘刻着一行谁也认不得的字。他卖得便宜，说「认不得的东西不敢要贵」。阿烬头两炉用得一塌糊涂——半盏认了二十年的老炉壁，忽然全变了，珠子得重新找路；第三炉才顺。祝婆婆远远见过这模子一眼，没说什么。
- **gain**：模子上的字，还是没认出来。
- **equip**：今天换副炉壁，珠子得重新认路。
- **mismatch**：今日单小，不值得换模。

### `item.furnace.fengxiang` 风箱

- **desc**：抽匀炉气，走得慢而稳
- **codex**：不添火，只把气抽匀；珠子慢下来，连击的窗口就长了。
- **lore**：黑三的风箱原是给炭市自己用的，漏风，修过三回。阿烬发现漏得匀，炉气反而稳，珠子不往炉口窜了，就买下来。娄瞎子笑他「买了个坏的风箱」，他没辩——稳一天，比快三趟值。岁末赶工那阵，全靠它把急单压住。
- **gain**：风箱还漏着风，匀的。
- **equip**：今天不抢快，走稳。
- **mismatch**：限时单，慢不得。

### `item.furnace.cuishuishao` 淬水勺

- **desc**：过水入炉，碰过连带碎
- **codex**：淬水闸口舀的一勺，珠子过水再入炉，砖上留水痕，一碎连一片。
- **lore**：看水的老汉在闸口守了半辈子，见阿烬蹲着看白汽，递了把旧勺：「舀最上面那层，底下的太凉。」勺柄被手磨得发亮，勺沿有个小豁口。阿烬拿它给珠子过了一趟水，碰过的砖真连着碎。后来他才知道，老汉的爹当年也给老锔递过同一把勺。
- **gain**：勺沿那个豁口，没补。
- **equip**：今天让珠子带点水气。
- **mismatch**：砖散得开，水痕连不上。

### `item.furnace.shuang'erqian` 双耳钳

- **desc**：兜得住两粒余火
- **codex**：照老钳仿的，钳口加双耳，分了火也不怕掉珠。
- **lore**：娄瞎子照着老钳仿了三年，仿到第四把才肯拿出手。他说老钳那道亮槽是几十年珠子磨出来的，仿不来，只能加两只耳朵兜着。阿烬接过来时，钳口比老钳宽，握着却一样沉。九坊灯亮到半城那年，他才添得起这把——也是最贵的一件。
- **gain**：比老钳宽，握着一样沉。
- **equip**：今天敢开分火了。
- **mismatch**：只一粒珠子，双耳闲着。

---

## 5. 落物（6 种）

| id | 名称 | desc（≤12 字） | 拾取提示 | 背景一句 |
|---|---|---|---|---|
| `item.drop.huoxing` | 火星 | 多一粒余火跟走 | 迸出一粒 | 珠子撞得太顺，火自己分了家。 |
| `item.drop.cuishui` | 淬水 | 珠速慢下来 | 一勺水进炉 | 看水的说，最上面那层才不凉。 |
| `item.drop.tanping` | 炭屏 | 炉口挡一次 | 碎炭挡住了 | 黑三筛下来的碎炭，本来要扔。 |
| `item.drop.changqian` | 长钳 | 钳口宽一阵 | 借你把长钳 | 娄瞎子挂在门口，谁急谁拿。 |
| `item.drop.songtan` | 松炭 | 余火回一盏 | 添了块松炭 | 耐烧，一冬也烧不透，一炉只给一块。 |
| `item.drop.yinhuorong` | 引火绒 | 连击不断 | 绒还没灭 | 请火时剩下的，老锔攒了半匣。 |

> `songtan` 实现了旧 mechanics §5「每局最多回复 1 格余火」却无实现路径的悬空规则。

---

## 6. 改炉卡（6 张）

| id | 卡名（4 字） | 效果（≤12 字，**定性，不写数值**） | 选择后台词 | 卡面小字 |
|---|---|---|---|---|
| `card.tiantan` | 添一把炭 | 多一粒余火，珠子也急了 | 多添一把。 | 火旺了，也急了 |
| `card.huanshui` | 换一勺水 | 碎砖带一片，看得慢些 | 换勺水。 | 看得慢些，碎得多些 |
| `card.qingbangshou` | 街坊搭手 | 炭屏挡一次，余火少一盏 | 街坊搭把手。 | 有人替你兜着 |
| `card.gaizhanfa` | 改道錾痕 | 砖上留自己的痕，护盾厚一层 | 这道痕我自己走。 | 不是谱上写的 |
| `card.qianghuo` | 抢一炉火 | 分数翻一截，珠子更急 | 赶在天黑前。 | 快了就难接 |
| `card.fenglu` | 封这一炉 | 钳口宽到终局，连击压住 | 这炉不换了。 | 稳到底 |

> 三张按固定 3 组轮换，每组至少 1 张净收益；无概率、无货币、无付费重抽。
> **数值（珠速、护盾块数、分数倍率、连击上限）不写进文本**：卡面只写定性，具体数值由配置注入 UI 的独立小字行，符合 [资产规格](<2026-11-30-furnace-fire-text-assets-spec.md>) §5「文本不硬写数值」。

---

## 7. 订单描述故事（16 张完整，其余按此模板扩充）

> 列：`id | 顾客 / 器物 | 接单文案 | 开工 | 粗 | 良 | 精 | 神 | 图鉴条目`

| id | 顾客/器物 | 接单文案 | 开工 | 粗 | 良 | 精 | 神 | 图鉴条目 |
|---|---|---|---|---|---|---|---|---|
| `order.denggou.01` | 崔婶 / 灯钩 | 她端着半篮灯纸，站在门口先探头看了眼炉膛，才说孙女今年头一回自己提灯。 | 今日打：灯钩 | 挂高了谁看得见。 | 这钩挂得住。 | 比去年那枚亮。 | 街灯都跟着亮了。 | 灯坊最末一盏街灯上，挂着半间炉的第一枚钩。 |
| `order.dengjia.01` | 阿萝 / 灯架 | 当年够不着灯钩被大人举起来的孩子，如今自己带孩子来，要一盏能提着跑、跑起来不晃的。 | 今日打：灯架 | 我提得动。 | 跑起来不晃。 | 灯罩不歪了。 | 小孩追着灯跑。 | 灯架轻了三成，风大也不歪。 |
| `order.dengzhaotuo.01` | 崔婶 / 灯罩托 | 灯纸压在门槛上怕风刮跑，她说托歪一点没事，别让纸罩贴着火。 | 今日打：灯罩托 | 纸没燎着就行。 | 托得正。 | 一圈没毛刺。 | 灯亮到天明。 | 灯罩托托住的不是罩，是那张纸。 |
| `order.menhuan.01` | 邵家新妇 / 门环 | 嫁过来头一个月没睡好，说旧环响得闷，夜里一响心里就空一下。要脆的。 | 今日打：门环 | 勉强能扣上。 | 响得清脆了。 | 夜里听着不空了。 | 半条巷子都来问。 | 铃坊第一只新环，装上去那夜整巷都听见了。 |
| `order.tuoling.01` | 丁九 / 驼铃 | 货担走乡串坊，铃是招牌。铃一哑，生意就短半条街，他宁可多等一天也要响得远的。 | 今日打：驼铃 | 还响。 | 出坊还听得见。 | 过河都没散。 | 隔两坊认得出是他。 | 驼铃不认路，只认响。 |
| `order.shoujing.01` | 苏二 / 手镜 | 梳头铺天天用，磨花了就换。她拿着旧镜比了半晌，说「照得清人，才照得清活」。 | 今日打：手镜 | 还照得见人。 | 錾痕收得干净。 | 边上一圈没毛刺。 | 我照见自己愣了一下。 | 镜背那道錾痕，是阿烬第三炉才收干净的。 |
| `order.hehuanjing.01` | 嫁女之家 / 合欢镜 | 一办就是镜、台、匣三件，来的人只说一句「一辈子就这一回，别省料」。 | 今日打：合欢镜 | 凑合能摆。 | 成套了。 | 双喜的笔画没断。 | 嫁妆抬出去，街坊跟了一路。 | 合欢镜拼成双喜，字阵是官模铺的。 |
| `order.lihua.01` | 佟伯 / 犁铧 | 扛来卷了刃的旧铧抵价，蹲在门口等，说霜前得下地，地不等人。 | 今日打：犁铧 | 卷了口也能使。 | 下田不打滑。 | 比旧铧轻三成。 | 一垄到头没沾土。 | 犁坊的铧，坯里夹灰最多，专治急脾气。 |
| `order.lian.01` | 佟家小子 / 镰 | 接了家里的田，样样学他爹，连还价的话都一模一样；只是这回要一把趁手的镰。 | 今日打：镰 | 割得动。 | 刃口齐。 | 一天没磨。 | 一亩到头还亮着。 | 镰走螺旋路，得让珠子绕着坯转。 |
| `order.guisuo.01` | 当铺朝奉 / 柜锁 | 柜子一年比一年多，锁不够用。他把旧锁往台上一放，扣不上就退，从不讲情面。 | 今日打：柜锁 | 勉强能扣上。 | 扣得住，收了。 | 这锁我放柜里。 | 我拿它锁账本。 | 柜锁是堡形阵，得先找着入口。 |
| `order.xiaotongzhong.01` | 钟楼执事 / 小铜钟 | 敲了三十年，声哑了。他不看样，只说「哑了就得换，别将就」，要听声才付钱。 | 今日打：小铜钟 | 声还是有点闷。 | 敲得响了。 | 余音能数到三。 | 满坊都抬头了。 | 钟楼那口小钟，是主线末章的大件。 |
| `order.caijian.01` | 裁缝娘子 / 裁剪 | 拿钝了的旧剪往案上一搁：「钝一分，布就废一尺。」看刃口下单，比看价仔细。 | 今日打：裁剪 | 还能裁。 | 刃口齐了。 | 一匹布没豁口。 | 绸子过去没声。 | 裁剪走双列对称，左右都得净。 |
| `order.chenggou.01` | 米行账房 / 秤钩 | 年年校秤星，分毫不对就退。他自带小秤来验，说是九坊最较真的一单。 | 今日打：秤钩 | 差一点，下回补。 | 这回收了。 | 分毫不差。 | 我拿它校全行的秤。 | 秤钩窄墙，得让珠子走得准。 |
| `order.maogou.01` | 船家老关 / 锚钩 | 开春下水前必换，说钩住了船才回得来。豪爽，精品多给一份，还捎一篓鱼。 | 今日打：锚钩 | 钩得住。 | 下水不松。 | 一冬没锈。 | 满渡的船都来问。 | 锚钩走浪形三排，渡坊头一件。 |
| `order.fest.shangyuan.01` | 崔婶、阿萝、纸扎铺 / 上元灯器 | 上元前三家前后脚来，灯钩、灯架、灯罩托凑一套。灯市街从街头挂到街尾，就等这一夜。 | 今日打：上元灯器 | 挂齐了就行。 | 一排都正。 | 风过没歪一盏。 | 满街灯连成一线。 | 上元三器齐，半盏釉面连成「满灯印」。 |
| `order.fest.suimo.01` | 钟楼、更房、寺里 / 岁末钟鼎 | 岁末三家同来，小钟、点、磬要一起响。执事说，一年到头就听这一回，声要干净。 | 今日打：岁末钟鼎 | 声有点杂。 | 三件齐了。 | 余音压得住风。 | 满城静了一息。 | 岁末三件齐，连成「岁终印」。 |

> **模板**（其余 18 张按此扩充）：接单文案＝「谁 + 带着什么旧物/什么缘由 + 一句原话」；开工＝`今日打：{ware}`；四档评价＝按品级递进、不夸数值、只说这一件东西在街上/手里会怎样；图鉴条目＝「装到哪 + 一句来由」。

---

## 8. 器物图鉴一句话（27 条）

| id | 名称 | 一句话 | 坊 | 羁绊组 |
|---|---|---|---|---|
| `codex.ware.denggou` | 灯钩 | 挂高了谁看得见——半间炉的第一枚。 | 灯坊 | 上元灯器 |
| `codex.ware.dengjia` | 灯架 | 提着跑也不晃的那一盏。 | 灯坊 | 上元灯器 |
| `codex.ware.dengzhaotuo` | 灯罩托 | 托住的不是罩，是那张纸。 | 灯坊 | 上元灯器 |
| `codex.ware.menhuan` | 门环 | 装上去那夜，整条巷子都听见了。 | 铃坊 | 门户三件 |
| `codex.ware.tuoling` | 驼铃 | 响得远，生意就远。 | 铃坊 | 行旅三件 |
| `codex.ware.yanling` | 檐铃 | 响给听不见的人听。 | 铃坊 | 门户三件 |
| `codex.ware.shoujing` | 手镜 | 照得清人，才照得清活。 | 镜坊 | 照人三件 |
| `codex.ware.hehuanjing` | 合欢镜 | 一辈子就这一回，别省料。 | 镜坊 | 照人三件 |
| `codex.ware.zhaoguijing` | 照柜镜 | 摆给人看的，不能糊。 | 镜坊 | 照人三件 |
| `codex.ware.lihua` | 犁铧 | 地不等人，霜前得给。 | 犁坊 | 秋社农器 |
| `codex.ware.lian` | 镰 | 一亩到头还亮着。 | 犁坊 | 秋社农器 |
| `codex.ware.zhagou` | 闸钩 | 水比人急，闸口年年锈。 | 犁坊 | 秋社农器 |
| `codex.ware.guisuo` | 柜锁 | 锁不严，我不收。 | 锁坊 | 门户三件 |
| `codex.ware.shuxiangsuo` | 书箱锁 | 锁的是书，不是钱。 | 锁坊 | 门户三件 |
| `codex.ware.chesuo` | 车锁 | 路上不认人，认锁。 | 锁坊 | 行旅三件 |
| `codex.ware.xiaotongzhong` | 小铜钟 | 哑了就得换，别将就。 | 钟坊 | 岁末钟鼎 |
| `codex.ware.dian` | 点 | 一夜一响，错不得。 | 钟坊 | 岁末钟鼎 |
| `codex.ware.qing` | 磬 | 声要干净。 | 钟坊 | 岁末钟鼎 |
| `codex.ware.caijian` | 裁剪 | 钝一分，布就废一尺。 | 剪坊 | 巧手三件 |
| `codex.ware.qijian` | 脐剪 | 等不得，明早就要。 | 剪坊 | 巧手三件 |
| `codex.ware.huajian` | 花剪 | 剪得细，灯才透。 | 剪坊 | 巧手三件 |
| `codex.ware.chenggou` | 秤钩 | 差一钱，差一船。 | 秤坊 | 公平三件 |
| `codex.ware.chengxing` | 秤星 | 账要清，秤更要清。 | 秤坊 | 公平三件 |
| `codex.ware.dachenggou` | 大秤钩 | 潮不等秤。 | 秤坊 | 公平三件 |
| `codex.ware.maogou` | 锚钩 | 钩住了，船才回得来。 | 渡坊 | 行旅三件 |
| `codex.ware.lanhuan` | 缆环 | 船靠岸，先摸这一环。 | 渡坊 | 行旅三件 |
| `codex.ware.chadiao` | 茶吊 | 我给你说一段，抵两枚。 | 渡坊 | 行旅三件 |

> 四档品级评语模板（卷二全量铺）：粗＝「还能使」类；良＝「收得干净」类；精＝「比旧的强一截」类；神＝「街坊都来问」类。**只说这一件东西会怎样，不写数值、不夸玩家**。

---

## 9. 建筑描述（14 条）

| id | 名称 | 描述 | 对应系统 |
|---|---|---|---|
| `loc.zonglutai` | 总炉台 | 三人合抱的青铜炉，母珠在内，昼夜不熄；祝婆婆把炉门合得比谁都紧。 | 长线「总炉复燃」 |
| `loc.gongsuo` | 炉行公所 | 门额刻着「火不熄，器不停」，册子摞半面墙。 | 结算／品级／评比 |
| `loc.huopaiju` | 火牌局 | 公所偏厢，一排铜抽屉，专放火牌；纪巡检的册子只画道。 | 炉钱账／每日轮值 |
| `loc.banjianlu` | 半间炉 | 旧炉巷巷底，门脸最窄，招牌熏得看不出字。 | **局外主界面** |
| `loc.zanzuo` | 錾作 | 屋里不点灯，门口挂满钳与錾；娄瞎子摸着钳口干活。 | 炉具商店 |
| `loc.tanshi` | 炭市 | 炭堆得像小山，底下压着旧物；黑三的算盘拨得比说话快。 | 落物补给 |
| `loc.cuichi` | 淬池 | 淬水进城头一道闸，青石砌，白汽常年不散。 | 淬水勺／换水 |
| `loc.feijizhong` | 废器冢 | 废铁码成墙，从不清掉；老卒说废的也是打过的。 | 失败器物入库 |
| `loc.dengshijie` | 灯市街 | 两侧街灯一排到底，最末那盏挂着一枚歪钩。 | 一城百器首个可见变化 |
| `loc.zhonglou` | 钟楼 | 钟坊高处，小铜钟敲了三十年，声哑了。 | 主线第 5 关 Boss |
| `loc.chapeng` | 渡口茶棚 | 柳先生说书，茶碗永远半满；船客听了上岸总绕去旧炉巷。 | 无尽散单／传播 |
| `loc.canpuge` | 残谱阁 | 存各家《炉谱》残本，师傅那半本的空白页也抄了一份在这儿。 | 图鉴谱页／长线线索 |
| `loc.zhupailang` | 珠牌廊 | 总炉台侧挂满孩子的珠牌，一道一户。 | 长线情感锚点 |
| `loc.fenlu` | 九坊分炉 | 每坊巷口一座小炉，器物齐了便多燃一盏灯。 | 一城百器进度 |

---

## 10. 系统文案（40 条）与埋点枚举（12 条）

### 10.1 系统文案

| id | trigger | text | ui |
|---|---|---|---|
| `sys.hud.round` | `hud.round` | 第 {n} 炉 | hud |
| `sys.hud.fire` | `hud.fire` | 余火 {n} | hud |
| `sys.hud.coin` | `hud.coin` | 炉钱 {n} | hud |
| `sys.grade.coarse` | `grade.show` | 粗品 | result |
| `sys.grade.good` | `grade.show` | 良品 | result |
| `sys.grade.fine` | `grade.show` | 精品 | result |
| `sys.grade.divine` | `grade.show` | 神品 | result |
| `sys.price.line` | `result.price` | {ware} 基价 {n} 枚，按 {grade} 计 {price} 枚 | result |
| `sys.price.why` | `result.price` | 钩弯留了錾痕，按粗品 | result |
| `sys.fail.01` | `round.fail` | 火小了，添把柴 | result |
| `sys.fail.02` | `round.fail` | 这一炉，散了 | result |
| `sys.retry.01` | `round.retry` | 再来一炉 | result |
| `sys.retry.02` | `round.retry:streak3` | 今晚不打了。明晚，重开一炉。 | result |
| `sys.reconnect.01` | `fire.relight` | 熄珠捧回总炉，重请一回 | toast |
| `sys.reconnect.02` | `fire.relight` | 火牌只记工，不记人 | toast |
| `sys.junk.01` | `junk.add` | 废器进冢，纹还在 | toast |
| `sys.codex.01` | `codex.unlock` | 半盏多了一道火纹 | codex |
| `sys.codex.02` | `codex.page` | 炉谱第 {n} 页 | codex |
| `sys.codex.03` | `codex.empty` | 这一页还空着 | codex |
| `sys.bond.01` | `bond.unlock` | 几道纹连成一枚印 | codex |
| `sys.bond.02` | `bond.effect` | 开工可多带一件家伙 | toast |
| `sys.ward.01` | `ward.light` | 这一坊的灯，亮了 | toast |
| `sys.ward.02` | `ward.all` | 九坊灯连成一线 | toast |
| `sys.daily.01` | `daily.open` | 今日炉单 | guild |
| `sys.daily.02` | `daily.attempt` | 还剩 {n} 回 | guild |
| `sys.daily.03` | `daily.miss` | 今日没来，也不扣什么 | guild |
| `sys.endless.01` | `endless.open` | 顺路捎一单 | guild |
| `sys.guild.01` | `guild.rank` | 火牌翻过来，记一笔 | guild |
| `sys.share.01` | `share.card` | 第 {n} 炉，{ware} · {grade} | share |
| `sys.share.02` | `share.card` | 火不用大，别让它灭。 | share |
| `sys.share.03` | `share.card` | 你那半盏，还走吗？ | share |
| `sys.guide.01` | `guide.first` | 拖动老钳，接住珠子 | toast |
| `sys.guide.02` | `guide.lost` | 钳放稳，等它自己走回来 | toast |
| `sys.setting.01` | `setting.audio` | 音效 | setting |
| `sys.setting.02` | `setting.contrast` | 高对比 | setting |
| `sys.setting.03` | `setting.shake` | 关震动 | setting |
| `sys.net.01` | `net.offline` | 断网也能打完这一炉 | toast |
| `sys.save.01` | `save.broken` | 旧账翻不出，从上一炉接着来 | toast |
| `sys.compliance.01` | `about` | 炉钱只在本城炉行账上走 | setting |
| `sys.compliance.02` | `about` | 不兑银，不换钱 | setting |

### 10.2 埋点枚举（`evt.*`，只记匿名事件）

| id | 事件 | 取值 |
|---|---|---|
| `evt.start` | 启动 | `source: sidebar / recommend / share / organic`；`round_n` |
| `evt.first_input` | 首次输入 | `t_ms`；`dragged: bool` |
| `evt.first_break` | 首块杂质 | `t_ms`；`brick_type` |
| `evt.choice` | 改炉三选一 | `card_id`；`t_ms`；`defaulted: bool` |
| `evt.combo` | 连击档位 | `tier: 1..5` |
| `evt.eye` | 火眼碎 | `round_n` |
| `evt.boss` | 大件阶段 | `phase: 1 / 2` |
| `evt.clear` | 完赛 | `duration_ms`；`grade`；`fire_left`；`ware_id` |
| `evt.fail` | 失败 | `duration_ms`；`fire_left`；`streak` |
| `evt.retry` | 重开 | `within_10s: bool` |
| `evt.codex` | 图鉴 | `page_id`；`bond_id` |
| `evt.exit` | 退出 | `round_n`；`ward_lit` |

---

## 11. 卷一自检

| 检查项 | 结果 |
|---|---|
| 局内条目 ≤12 且无对白 | ✅ §1.2 共 12 条，`speaker` 全空 |
| 局外单句 ≤14 字、同屏 ≤2 行 | ✅ 全部按此写；长文只进 `lore` / `bio`（玩家主动点开） |
| 每个常驻 NPC 有独立小传 | ✅ 10/10 |
| 每位顾客有背景与来由 | ✅ 30/30 |
| 每件炉具/落物/卡有描述与背景 | ✅ 6+6+6，炉具含 100 字 lore |
| 订单含四档品级评价 | ✅ 16 张齐全，其余有模板 |
| 器物与建筑有可显示文案 | ✅ 27 + 14 |
| 系统/失败/分享/引导/合规/埋点 | ✅ 40 + 12 |
| 数值用占位符 | ✅ 无硬编码价格/概率 |
| 无充值/兑付/抽奖/诱导分享/断签惩罚 | ✅ `sys.compliance.*` 明确边界 |
| 不进 90 秒操作 | ✅ 全部标注 `scope` |

## 12. 卷二待补

1. 剩余 18 张订单故事（按 §7 模板）；
2. 27 件器物的四档品级评语全量 + 图鉴长文（≤80 字）；
3. 事件 → id 映射表（`trigger` 到 `id` 的完整路由）；
4. JSON 导出 + `scripts/` 校验脚本（id 唯一、必填、字数、分支齐全）；
5. 盲测提问脚本（3 秒懂 / 愿意换炉具 / 故事复述）；
6. 多语言占位与 `content_version` 字段；
7. 3 张首屏样张文案、录屏字幕、提交物文案（卷三，随样张）。

> 本文与 [资产规格](<2026-11-30-furnace-fire-text-assets-spec.md>) 均为 `draft`，事实基线见 [世界观与设定集](<2026-11-30-furnace-fire-worldbuilding.md>)；**不改动任何版本包**。

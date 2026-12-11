param(
    [string]$ContentPath = (Join-Path $PSScriptRoot '..\game\content\text-assets\text-assets.zh-CN.json'),
    [string]$MapPath = (Join-Path $PSScriptRoot '..\game\content\text-assets\event-text-map.zh-CN.json')
)

$ErrorActionPreference = 'Stop'
$errors = [System.Collections.Generic.List[string]]::new()
$warnings = [System.Collections.Generic.List[string]]::new()

function Add-Error([string]$message) {
    $errors.Add($message)
}

function Add-Warning([string]$message) {
    $warnings.Add($message)
}

function Get-RenderedLength([string]$text) {
    if ($null -eq $text) { return 0 }
    $rendered = $text -replace '\{[^}]+\}', '1'
    return $rendered.Length
}

function Test-MaxLength([string]$id, [string]$text, [int]$maxChars, [string]$field) {
    $length = Get-RenderedLength $text
    if ($length -gt $maxChars) {
        Add-Error ("{0}.{1} 超长：实际 {2}，上限 {3}，文案「{4}」" -f $id, $field, $length, $maxChars, $text)
    }
}

if (-not (Test-Path -LiteralPath $ContentPath)) {
    throw "文本内容文件不存在：$ContentPath"
}
if (-not (Test-Path -LiteralPath $MapPath)) {
    throw "事件映射文件不存在：$MapPath"
}

$content = Get-Content -LiteralPath $ContentPath -Raw -Encoding UTF8 | ConvertFrom-Json
$map = Get-Content -LiteralPath $MapPath -Raw -Encoding UTF8 | ConvertFrom-Json

if ($content.schemaVersion -ne 1) { Add-Error '内容 schemaVersion 必须为 1' }
if ($content.locale -ne 'zh-CN') { Add-Error '当前只接受 zh-CN 内容包' }
if ([string]::IsNullOrWhiteSpace($content.contentVersion)) { Add-Error '缺少 contentVersion' }
if ($map.contentVersion -ne $content.contentVersion) { Add-Error '事件映射与内容包的 contentVersion 不一致' }

$arrayKeys = @(
    'lines','orders','extraOrders','wares','tools','extraTools','drops','extraDrops',
    'cards','extraCards','bonds','extraBonds','locations','extraLocations','system',
    'extraSystem','npcs','customers','sets','guildWares'
)

$entries = [System.Collections.Generic.List[object]]::new()
foreach ($key in $arrayKeys) {
    $value = $content.$key
    if ($null -eq $value) { continue }
    foreach ($entry in $value) {
        $entries.Add($entry)
    }
}

$byId = @{}
foreach ($entry in $entries) {
    if ([string]::IsNullOrWhiteSpace($entry.id)) {
        Add-Error ("存在缺少 id 的条目：{0}" -f $entry.category)
        continue
    }
    if ($byId.ContainsKey($entry.id)) {
        Add-Error ("id 重复：{0}" -f $entry.id)
    } else {
        $byId[$entry.id] = $entry
    }
}

$requiredByCategory = @{
    'line.in' = @('trigger','text','ui','maxChars','scope')
    'line.out' = @('trigger','speaker','text','ui','maxChars','scope')
    'order' = @('customerId','wareId','basePrice','codexId')
    'codex.ware' = @('name','short','lore')
    'codex.set' = @('name','short','lore')
    'codex.guild' = @('name','short','lore')
    'codex.total' = @('name','short','lore')
    'item.furnace' = @('name','price','desc','benefit','cost','lore')
    'item.drop' = @('name','desc','pickup','lore')
    'card' = @('name','benefit','cost','line','flavor')
    'bond' = @('name','requiredCodexIds','effectId','unlockText','effectText')
    'loc' = @('name','desc','system')
    'sys' = @('trigger','text','ui','maxChars','scope')
    'npc.bio' = @('name','bio')
    'cust.bio' = @('name','bio')
}

foreach ($entry in $entries) {
    if ($requiredByCategory.ContainsKey($entry.category)) {
        foreach ($field in $requiredByCategory[$entry.category]) {
            $value = $entry.$field
            if ($null -eq $value -or ($value -is [string] -and [string]::IsNullOrWhiteSpace($value))) {
                Add-Error ("{0} 缺少必填字段 {1}" -f $entry.id, $field)
            }
        }
    }
}

$insideLines = @($entries | Where-Object { $_.category -eq 'line.in' })
if ($insideLines.Count -gt 12) { Add-Error ("局内文案超过 12 条：{0}" -f $insideLines.Count) }
foreach ($line in $insideLines) {
    if ($null -ne $line.speaker) { Add-Error ("局内文案不得有说话人：{0}" -f $line.id) }
    Test-MaxLength $line.id $line.text ([int]$line.maxChars) 'text'
}

$forbiddenTerms = @('充值','提现','抽奖','概率','天下第一','命运','宿命','觉醒','限时错过','诱导分享')
$textProperties = @('text','accept','short','desc','benefit','cost','line','flavor','unlockText','effectText','pickup')
foreach ($entry in $entries) {
    foreach ($property in $textProperties) {
        $value = $entry.$property
        if ($null -eq $value -or $value -isnot [string]) { continue }
        foreach ($term in $forbiddenTerms) {
            if ($value.Contains($term)) {
                Add-Error ("{0}.{1} 含禁用词「{2}」" -f $entry.id, $property, $term)
            }
        }
        if ($value -match '[0-9]') {
            Add-Error ("{0}.{1} 不应硬写阿拉伯数字：{2}" -f $entry.id, $property, $value)
        }
        foreach ($match in [regex]::Matches($value, '\{([A-Za-z]+)\}')) {
            $name = $match.Groups[1].Value
            if (-not $map.placeholderContracts.PSObject.Properties.Name.Contains($name)) {
                Add-Error ("{0}.{1} 使用未声明占位符 {{{2}}}" -f $entry.id, $property, $name)
            }
        }
    }
}

$p0Orders = @($content.orders | Where-Object { $_.tier -eq 'P0' })
$p0Wares = @($content.wares | Where-Object { $_.tier -eq 'P0' })
$p0Tools = @($content.tools | Where-Object { $_.tier -eq 'P0' })
$p0Drops = @($content.drops | Where-Object { $_.tier -eq 'P0' })
$p0Cards = @($content.cards | Where-Object { $_.tier -eq 'P0' })
$p0Bonds = @($content.bonds | Where-Object { $_.tier -eq 'P0' })

if ($p0Orders.Count -ne 5) { Add-Error ("P0 订单数应为 5，实际 {0}" -f $p0Orders.Count) }
if ($p0Wares.Count -ne 5) { Add-Error ("P0 器物数应为 5，实际 {0}" -f $p0Wares.Count) }
if ($p0Tools.Count -ne 4) { Add-Error ("P0 炉具数应为 4，实际 {0}" -f $p0Tools.Count) }
if ($p0Drops.Count -ne 4) { Add-Error ("P0 落物数应为 4，实际 {0}" -f $p0Drops.Count) }
if ($p0Cards.Count -ne 3) { Add-Error ("P0 改炉卡数应为 3，实际 {0}" -f $p0Cards.Count) }
if ($p0Bonds.Count -ne 1) { Add-Error ("P0 羁绊数应为 1，实际 {0}" -f $p0Bonds.Count) }

$expectedPrices = @{
    'order.denggou.01' = 6
    'order.dengjia.01' = 10
    'order.dengzhaotuo.01' = 14
    'order.lihua.01' = 18
    'order.xiaotongzhong.01' = 30
    'item.furnace.fenguangchui' = 60
    'item.furnace.cuojinzhan' = 140
    'item.furnace.guanmo' = 260
    'item.furnace.fengxiang' = 200
}
foreach ($id in $expectedPrices.Keys) {
    if (-not $byId.ContainsKey($id)) {
        Add-Error ("缺少价格校验对象：{0}" -f $id)
    } elseif ([int]$byId[$id].basePrice -ne $expectedPrices[$id] -and [int]$byId[$id].price -ne $expectedPrices[$id]) {
        Add-Error ("{0} 价格与 v0.4 不一致：期望 {1}" -f $id, $expectedPrices[$id])
    }
}

$allOrders = @($content.orders) + @($content.extraOrders)
$allWares = @($content.wares) + @($content.sets) + @($content.guildWares)
$bondIds = @($content.bonds) + @($content.extraBonds) | ForEach-Object { $_.id }
$wareAliases = @{
    'shangyuan_set' = 'codex.set.shangyuan'
    'suimo_set' = 'codex.set.suimo'
    'kailu_set' = 'codex.set.kailu'
    'qiushu_set' = 'codex.set.qiushu'
    'zhengluding' = 'codex.guild.ding'
    'muzhuzuo' = 'codex.total.muzhuzuo'
}

foreach ($order in $allOrders) {
    $resolvedWareId = $null
    if ($wareAliases.ContainsKey($order.wareId)) {
        $resolvedWareId = $wareAliases[$order.wareId]
    } elseif ($byId.ContainsKey(('codex.ware.' + $order.wareId))) {
        $resolvedWareId = 'codex.ware.' + $order.wareId
    } elseif ($byId.ContainsKey($order.wareId)) {
        $resolvedWareId = $order.wareId
    }
    if (-not $resolvedWareId) { Add-Error ("{0} 引用不存在的器物 {1}" -f $order.id, $order.wareId) }

    $resolvedCustomerId = 'cust.' + $order.customerId + '.bio'
    if (-not $byId.ContainsKey($resolvedCustomerId)) { Add-Error ("{0} 引用不存在的顾客 {1}" -f $order.id, $order.customerId) }
    if (-not $byId.ContainsKey($order.codexId)) { Add-Error ("{0} 引用不存在的图鉴 {1}" -f $order.id, $order.codexId) }
    if ($order.bondId -and $bondIds -notcontains $order.bondId) { Add-Error ("{0} 引用不存在的羁绊 {1}" -f $order.id, $order.bondId) }

    if ($order.tier -eq 'P0') {
        if (-not $order.acceptLineIds -or $order.acceptLineIds.Count -eq 0) { Add-Error ("{0} 缺少接单台词" -f $order.id) }
        foreach ($lineId in $order.acceptLineIds) {
            if (-not $byId.ContainsKey($lineId)) { Add-Error ("{0} 引用不存在的接单台词 {1}" -f $order.id, $lineId) }
        }
        foreach ($grade in @('coarse','good','fine','divine')) {
            $lineId = $order.gradeLineIds.$grade
            if ([string]::IsNullOrWhiteSpace($lineId)) { Add-Error ("{0} 缺少 {1} 评价" -f $order.id, $grade) }
            elseif (-not $byId.ContainsKey($lineId)) { Add-Error ("{0} 引用不存在的评价 {1}" -f $order.id, $lineId) }
        }
    } else {
        Test-MaxLength $order.id $order.accept 14 'accept'
        foreach ($grade in @('coarse','good','fine','divine')) {
            $comment = $order.gradeComments.$grade
            if ([string]::IsNullOrWhiteSpace($comment)) { Add-Error ("{0} 缺少 {1} 评价" -f $order.id, $grade) }
            else { Test-MaxLength $order.id $comment 14 ("gradeComments." + $grade) }
        }
    }
}

foreach ($ware in $allWares) {
    Test-MaxLength $ware.id $ware.short 40 'short'
    Test-MaxLength $ware.id $ware.lore 80 'lore'
}

foreach ($tool in @($content.tools) + @($content.extraTools)) {
    Test-MaxLength $tool.id $tool.desc 14 'desc'
    Test-MaxLength $tool.id $tool.benefit 14 'benefit'
    Test-MaxLength $tool.id $tool.cost 14 'cost'
}

foreach ($card in @($content.cards) + @($content.extraCards)) {
    Test-MaxLength $card.id $card.benefit 12 'benefit'
    Test-MaxLength $card.id $card.cost 12 'cost'
}

foreach ($bond in @($content.bonds) + @($content.extraBonds)) {
    foreach ($codexId in $bond.requiredCodexIds) {
        if (-not $byId.ContainsKey($codexId)) { Add-Error ("{0} 引用不存在的图鉴 {1}" -f $bond.id, $codexId) }
    }
}

foreach ($route in $map.routes) {
    if ($route.textIds) {
        foreach ($textId in $route.textIds) {
            if (-not $byId.ContainsKey($textId)) { Add-Error ("事件 {0} 引用不存在的文案 {1}" -f $route.event, $textId) }
        }
    }
    if ($route.source -and $arrayKeys -notcontains $route.source -and $route.source -ne 'system') {
        Add-Error ("事件 {0} 的 source 无效：{1}" -f $route.event, $route.source)
    }
    if ($route.fallbackSource -and $arrayKeys -notcontains $route.fallbackSource) {
        Add-Error ("事件 {0} 的 fallbackSource 无效：{1}" -f $route.event, $route.fallbackSource)
    }
}

$summary = [ordered]@{
    ok = ($errors.Count -eq 0)
    contentVersion = $content.contentVersion
    totalEntries = $entries.Count
    p0 = [ordered]@{
        orders = $p0Orders.Count
        wares = $p0Wares.Count
        tools = $p0Tools.Count
        drops = $p0Drops.Count
        cards = $p0Cards.Count
        bonds = $p0Bonds.Count
        insideLines = $insideLines.Count
    }
    allOrders = $allOrders.Count
    allWares = $allWares.Count
    errors = @($errors)
    warnings = @($warnings)
}

$summary | ConvertTo-Json -Depth 10
if ($errors.Count -gt 0) { exit 1 }
exit 0

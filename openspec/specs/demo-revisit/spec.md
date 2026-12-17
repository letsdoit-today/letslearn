# demo-revisit Specification

## Purpose

提供无需账号的回访机制：用户可以把页面收进本地收藏、把演示分享给同学或老师、并快速回到上次看过的演示，让单页访问有机会变成多次访问。

## Requirements

### Requirement: 本地收藏仅存浏览器本地

系统 SHALL 提供「保存本页」入口，收藏数据 MUST 只写入当前浏览器的 `localStorage`，MUST NOT 上传到任何服务端。

#### Scenario: 收藏后本地可见

- **WHEN** 用户点击某一演示页的「保存本页」按钮
- **THEN** 该演示 slug 出现在浏览器 `localStorage` 的收藏列表中，刷新页面后状态仍为已收藏

#### Scenario: 无服务端请求

- **WHEN** 用户点击「保存本页」并观察网络面板
- **THEN** 不产生任何向服务端提交收藏数据的请求

#### Scenario: 再次点击取消收藏

- **WHEN** 用户对已收藏的演示再次点击该按钮
- **THEN** 该 slug 从收藏列表移除，按钮状态回到未收藏

### Requirement: 分享优先原生分享面板

系统 SHALL 在支持 `navigator.share` 的环境下调用原生分享面板，不支持时 MUST 回退为复制当前页面链接并给出可见反馈。

#### Scenario: 支持原生分享

- **WHEN** 在支持 `navigator.share` 的浏览器点击「分享」
- **THEN** 弹出系统分享面板，分享内容包含当前页面标题与 URL

#### Scenario: 不支持时复制链接

- **WHEN** 在桌面浏览器点击「分享」且 `navigator.share` 不可用
- **THEN** 当前页面 URL 被写入剪贴板，并出现持续不少于 2 秒的复制成功提示

### Requirement: 回访入口不阻塞画布渲染

系统 SHALL 将收藏、分享与「最近浏览」入口置于不参与首屏同屏约束的位置，其初始化 MUST NOT 延迟画布首次绘制。

#### Scenario: 首屏渲染不受影响

- **WHEN** 在 1366×768 视口下打开任一演示页
- **THEN** 画布在收藏状态读取完成之前即已开始绘制，首屏可达性断言仍通过

#### Scenario: 最近浏览可回到上一演示

- **WHEN** 用户从光学演示页跳转到电学演示页后点击「最近浏览」中的光学条目
- **THEN** 浏览器回到该光学演示页
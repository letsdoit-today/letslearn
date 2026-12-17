# internal-linking Specification

## Purpose

建立全站内链体系：让每个演示页都有指向同主题其它演示的出口，让章节 hub 页与成员页双向连通，让面包屑的每一层都能被点击，从而把抓取预算与页面权重分配到真正有价值的页面。

## Requirements

### Requirement: 每个演示页提供相关演示出口

系统 SHALL 在每个演示页渲染至少 3 条「相关演示」链接，优先取同 `topic` 的其它演示，数量不足时用同 `category` 补齐，且 MUST NOT 包含当前页面自身。

#### Scenario: 同主题优先

- **WHEN** 打开某一光学演示页
- **THEN** 相关演示链接的前若干条均属于光学主题

#### Scenario: 同主题不足时按学科补齐

- **WHEN** 某一演示的 `topic` 下除自身外不足 3 条演示
- **THEN** 系统用同 `category` 的其它演示补齐，使总数不少于 3 条

#### Scenario: 排除自身

- **WHEN** 打开任一演示页
- **THEN** 相关演示链接中不存在指向当前页面 URL 的条目

### Requirement: hub 页与成员页双向互链

系统 SHALL 保证章节 hub 页链接到其全部成员演示，且每个成员演示页 MUST 链接回其所属 hub 页。

#### Scenario: 成员页链回 hub

- **WHEN** 打开光学主题下任一演示页
- **THEN** 页面中存在指向光学 hub 页的链接，且位于正文区或面包屑中

#### Scenario: hub 页覆盖全部成员

- **WHEN** 打开光学 hub 页并统计成员链接数
- **THEN** 该数量等于 `demos.json` 中该 topic 的演示总数

### Requirement: 面包屑各层级可定位

系统 SHALL 将面包屑渲染为「首页 → 章节 hub → 当前演示」三段，前两段 MUST 以可点击链接指向真实存在的路由，当前演示段 MUST 以纯文本呈现。

#### Scenario: 面包屑层级目标

- **WHEN** 用户点击面包屑中的章节层
- **THEN** 浏览器导航到该章节 hub 页而非停留在当前演示页

#### Scenario: 末层不可点击

- **WHEN** 用户查看面包屑中的当前演示层
- **THEN** 该层以纯文本呈现，不带链接与指针样式

### Requirement: 内链区块不破坏工作台同屏约束

系统 SHALL 将相关演示与正文区块置于工作台之外，MUST NOT 使画布、控制区与 KPI 条的同屏关系因新增区块而失效。

#### Scenario: 工作台同屏不受影响

- **WHEN** 在 1366×768 视口下打开任一演示页并滚动到工作台顶部
- **THEN** 画布、控制区与 KPI 条的底边仍不超过可视区域下边界

#### Scenario: 布局回归脚本通过

- **WHEN** 执行 `npm run verify:layout`
- **THEN** 全部路由在全部视口下的同屏断言与无横向溢出断言均通过
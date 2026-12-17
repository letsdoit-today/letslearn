# search-visibility Specification

## Purpose

为搜索侧建立可验证、可度量的闭环：站点验证文件常驻且可公开访问，收录与曝光指标按周记录，使「改了什么导致收录变化」这类问题有据可查。

## Requirements

### Requirement: 搜索平台验证文件常驻 public

系统 SHALL 在 `public/` 目录常驻 Google Search Console 与百度站长的站点验证文件，且构建过程 MUST NOT 改写、删除或重命名这些文件。

#### Scenario: 验证文件进入构建产物

- **WHEN** 执行 `npm run build`
- **THEN** `dist/` 中存在 GSC 验证文件与 `baidu_verify_*.html`，且内容与 `public/` 中逐字一致

#### Scenario: 验证文件可公开访问

- **WHEN** 以匿名请求访问部署域名下的验证文件路径
- **THEN** 返回 HTTP 200 且内容为纯文本，不经过登录或地区重定向

### Requirement: seo:check 覆盖验证文件校验

系统 SHALL 在 `npm run seo:check` 中加入验证文件存在性校验，缺失任一平台的验证文件时 MUST 以非零退出码结束。

#### Scenario: 缺失验证文件

- **WHEN** `public/` 中缺少 GSC 验证文件后执行 `npm run seo:check`
- **THEN** 脚本输出缺失项名称并以非零退出码退出

#### Scenario: 文件齐全

- **WHEN** 两类验证文件均存在时执行 `npm run seo:check`
- **THEN** 校验项通过且不影响其余既有校验项的结论

### Requirement: 搜索侧指标按周记录

系统 SHALL 在 `ROADMAP.md` 维护一张搜索侧指标表，按周记录曝光、点击、CTR、已编入索引数与「已抓取未编入索引」数。

#### Scenario: 周记录条目

- **WHEN** 查看 `ROADMAP.md` 的搜索侧指标表
- **THEN** 每行包含日期与上述五项数值，且缺失数据以「无数据」显式标注而非留空

#### Scenario: 指标缺失不推断

- **WHEN** 某一周未获取到 Search Console 数据
- **THEN** 该周记录标注「无数据」，且不写入任何推测值
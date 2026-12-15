# paper-pdf-export Specification

## Purpose

定义试卷 PDF 的构建期导出流水线：复用现有静态预览服务与浏览器实例，按打印视图生成 PDF 并落入构建产物目录，使 PDF 始终与题目内容同步。

## Requirements

### Requirement: PDF 在构建期生成并落入构建产物目录

构建 SHALL 在静态构建完成后为每份试卷生成 PDF，产物路径 MUST 为 `dist/papers/<slug>.pdf`，且 MUST 随站点发布产物一并上传，MUST NOT 依赖人工上传到仓库。

#### Scenario: 一次完整构建

- **WHEN** 执行包含预渲染的构建命令
- **THEN** `dist/papers/` 下每份试卷都有一个 PDF，且文件名与试卷 slug 一致

#### Scenario: 题目改动后重建

- **WHEN** 修改某卷的任一题目并重新构建
- **THEN** 该卷 PDF 内容随之更新，不存在与网页版不一致的旧 PDF

### Requirement: 打印路由不进入索引

打印路由 SHALL 声明不索引，且 MUST NOT 出现在 sitemap 中；PDF 文件 MUST NOT 出现在 sitemap 中。

#### Scenario: 抓取打印路由

- **WHEN** 搜索引擎抓取 `papers/<slug>/print/`
- **THEN** 页面返回不索引标记，且该 URL 不在 sitemap 中

#### Scenario: 试卷网页版仍可索引

- **WHEN** 搜索引擎抓取 `papers/<slug>/`
- **THEN** 该页可被索引，且出现在 sitemap 中

### Requirement: 打印路由渲染在应用外壳之外

打印路由 SHALL 在应用外壳之外渲染，产物中 MUST NOT 出现侧边导航、面包屑、页脚与二维码等外壳元素。

#### Scenario: 生成 PDF 时的页面结构

- **WHEN** 构建期渲染打印路由
- **THEN** 页面不含侧边导航与站点页脚

### Requirement: 生成前等待字体就绪

PDF 生成 SHALL 在页面字体全部就绪后开始，以避免自定义公式字体未加载导致的公式错位。

#### Scenario: 公式字体尚未加载

- **WHEN** 打印视图已渲染但字体仍处于加载中
- **THEN** 生成过程等待字体就绪后再导出，产物中公式字符宽度正确

### Requirement: PDF 输出保留背景与页眉页脚

PDF 导出 SHALL 启用背景输出，并 SHALL 输出含页码与总页数的页脚；页边距 MUST 为页眉页脚预留足够空间。

#### Scenario: 多页试卷的页脚

- **WHEN** 某卷 PDF 超过一页
- **THEN** 每页页脚显示当前页码与总页数

#### Scenario: 背景元素可见

- **WHEN** 题目含表格、边框或浅色底纹
- **THEN** PDF 中这些元素完整可见，不因未启用背景而丢失

### Requirement: 构建环境具备中文字体

构建环境 SHALL 安装可用的中文字体，否则 PDF MUST 视为构建失败而非静默产出缺字文件。

#### Scenario: 持续集成环境生成 PDF

- **WHEN** PDF 在无中文字体的构建环境中生成
- **THEN** 构建流程先安装中文字体，产物中的中文正常显示

### Requirement: 单卷失败不影响其余卷

单份试卷的 PDF 生成失败 SHALL 记录为错误并指出该卷，MUST NOT 使其余试卷的生成中断，但 MUST 使整体构建以失败结束，避免发布缺卷的产物。

#### Scenario: 某卷渲染异常

- **WHEN** 某卷打印视图渲染超时
- **THEN** 记录该卷错误并继续处理其余卷，最终构建判定为失败
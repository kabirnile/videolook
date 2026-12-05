# 平铺素材库与避免漏选的检索

```text
<LIBRARY_ROOT>/
  videos/V39426039-16788548.mp4
  images/P6900232.jpeg
  previews/V39426039.jpg
  previews/V39426039-preview.mp4
  catalog.json
  index.jsonl
  gallery.html
```

完整信息只维护catalog.json（schema_version 4，items数组）。没有每素材子目录或metadata.json，不使用SQLite。index.jsonl一行一素材，包含默认文件、预览、描述、标签、实测规格及可用性；不同清晰度版本仍全部登记在catalog。gallery.html自动生成。不另建selected目录，项目是否采用与素材固有内容分开。

视频沿用素材ID-版本ID文件名，图片沿用素材ID及实际扩展名；缩略图用ID.jpg，低清视频用ID-preview.mp4。同版本按已有路径复用并保留哈希校验，不重复下载。download默认只入库，作者/来源保存在catalog；--out另外导出项目文件和attribution.json。原项目文件不移动。

## 检索

本节说明本地来源的候选逻辑。search默认按顺序设置选第一来源；初始本地优先，用户可选网站优先或显式--source local/api，见 [search-order.md](search-order.md)。网站优先不强制先执行本节流程，仍需确认API批次。

```powershell
uv run python SCRIPT search --source local --plan work/plan.json --out work/local-run
uv run python SCRIPT candidates --manifest work/local-run/manifest.json
```

只按计划明确的photo/video类型确定范围。关键词标签权重6、描述4，相同词跨字段取最高，多命中词累加；只是文字排序，不是适用性概率。零分素材仍保留，不设相关度阈值。类型/尺寸/时长与内容得分分离。

本地candidates默认：类型范围<=30条时全部摘要，>30条每批20条。--budget只调展示量，不删除候选；--all查看全部（包括以前已展示项）；继续同一命令取下一批，--reset-offered从头开始。输出total_count、shown_count、remaining_count、previously_shown_count和分组计数，不静默截断。

候选group：direct_match（文字命中且技术可用）、other_available（零命中但可用）、limited（缺失、未知、仅预览、规格不符或项目明确exclude）。分组是提示，不是淘汰。每条仅展示描述、标签、实际规格、相对文件/预览路径和必要限制；具体inspection/来源/其他版本需要时用library-show按ID读取。

```powershell
uv run python SCRIPT candidates --manifest work/local-run/manifest.json --budget 8
uv run python SCRIPT candidates --manifest work/local-run/manifest.json --all
uv run python SCRIPT library-show --ids V39426039
```

不能把零关键词命中当作本地库无可用素材，例如“离别”可能通过夕阳远景表达。查看小库摘要，必要时看图/看片后决定。主题、情绪、审美、后期可调色均不是代码硬过滤条件。文件缺失不伪称可用；未知规格不冒充符合；本地仍列出并解释。

未标注项可search --include-hints补充来源hint用于弱排序，来源线索不会变成已核验标签；query_hints、目录名、项目理由和inspection不计分。既往项目reject不全局排除素材。

## 扩展与维护

确实不满意/不足时，补搜计划只放缺少的镜头，search --source api使用新运行目录。类型库为空可直接补搜。API初筛仍按明确技术条件，默认候选批次12；本地与API策略不混淆。

用library-annotate按 [annotation-rules.md](annotation-rules.md) 维护中性标注；catalog写入后自动刷新index与gallery。library-rebuild可重建派生文件，丢失/过期/格式损坏的索引会从catalog重建，不重新读视频。不要手工只改index。

library-import可导入指定旧manifest/attribution，复制文件并保留作者/原路径，不带入项目reviews。默认不全盘扫描。--library或PEXELS_ASSET_LIBRARY用于隔离测试；默认库不变。备份catalog及所有媒体即可恢复，再重建index/gallery。迁移前保存旧目录和数据库，校验文件后移出活动库，原项目文件保持原位。

API模式必须先按 [检索词确认规则](search-confirmation.md) 展示并取得本批明确确认，命令需--confirmation；任何补搜或改词重新确认。gallery展示行为参见 [主说明的本地预览规则](../SKILL.md#本地预览规则)；署名仅允许https://www.pexels.com。

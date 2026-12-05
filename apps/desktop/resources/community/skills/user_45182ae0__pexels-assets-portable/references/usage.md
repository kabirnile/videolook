# 使用方式

`SCRIPT` 指本 Skill 的 `scripts/pexels_assets.py`。使用 `python SCRIPT ...` 或 `uv run python SCRIPT ...`。支持UTF-8 / UTF-8 BOM JSON。路径按当前shell引用，用户文本只放JSON，不拼接成shell代码。

## 凭据

`doctor` 显示是否配置，不显示Key。优先读取环境变量 PEXELS_API_KEY。Windows 可运行 `set-key` 在隐藏输入中粘贴Key，DPAPI密文位于 `%LOCALAPPDATA%/PexelsAssets/api-key.dpapi`，仅当前用户解密、不随Skill分发。`set-key --stdin` 供可信程序传入，不能将Key写进命令文本。删除密文文件即可移除保存的凭据。

## 计划

```json
{
  "theme":"萌宠配图", "per_page":20, "max_requests":6, "exclude_ids":[],
  "shots":[
    {"id":"cats","purpose":"幼态小猫，画面清楚","type":"photo",
     "queries":[{"text":"萌宠","locale":"zh-CN"},{"text":"cute kitten","locale":"en-US"}]},
    {"id":"dogs","purpose":"可爱小狗，保持多样性","type":"photo",
     "queries":[{"text":"cute puppy","locale":"en-US"}]}
  ]
}
```

每shot的type是photo/video；混合需求拆shot。所有constraints可省略，不照抄用户没要求的条件：

```json
"constraints": {
  "target":[1080,1920], "allow_crop":true, "allow_upscale":false,
  "native_orientation":"portrait", "min_duration":5,
  "min_fps":24, "formats":["video/mp4"]
}
```

target为交付宽高，计算裁剪后有效分辨率。不允许裁剪时按完整画面等比例填满目标检查比例（1%误差）。native_orientation为portrait/landscape/square，仅明确要求原生方向时设置。min_duration仅检查视频总长。未指定尺寸时不限制分辨率。

每查询还支持page（默认1）、图片专用color。per_page为1～80、max_requests为1～24，默认20和6；超预算查询记为未执行，不静默扩大。exclude_ids格式为P123 / V456（类型+官方ID）。

## 检索与审核

```powershell
uv run python SCRIPT search --plan work/plan.json --out work/pets-run
uv run python SCRIPT candidates --manifest work/pets-run/manifest.json
uv run python SCRIPT preview --manifest work/pets-run/manifest.json
```

search默认--source auto按检索顺序设置选来源：初始本地优先，可切换网站优先。本次--search-order覆盖项目默认；显式--source local/api覆盖顺序。网站优先未确认时只提示requires_confirmation，不读取Key或联网。设置见 [search-order.md](search-order.md)，本地库格式见 [local-library.md](local-library.md)。API响应缓存cache/，可用--cache-dir复用；不并发写同一运行目录。

本地candidates在<=30条时默认全部摘要，>30条每批20条；--budget调展示数，--all查看全部，重复运行取下一批。零关键词命中、技术限制、字段未知和文件缺失不会被静默移除；分组、原因及剩余数量明确返回。API候选仍按镜头/查询轮询、默认每批12。完整存储与检索规则见local-library.md。

preview默认最近一批，也可 --ids P6900232 P45170。新拉取的图片medium、视频封面及低清版统一保存<LIBRARY_ROOT>。--video取最小面积MP4或已有本地版本。通过图像/视频工具实际查看后才标记已审核，下载行为本身不算审核。

decisions文件示例：

```json
[
  {"id":"P6900232","shot":"cats","decision":"selected",
   "verification":"image_reviewed","reason":"正面全身，轮廓清楚，背景简洁"}
]
```

以上是项目manifest里的选择记录，不再进入通用库。核验状态：metadata_only / image_reviewed / video_reviewed。选择：selected / rejected / backup。视频可附usable_interval（实际核验的连续可用片段）；通用库另写description/tags/inspection，参见 [标注规则](annotation-rules.md)。

```powershell
uv run python SCRIPT review --manifest work/pets-run/manifest.json --decisions work/decisions.json
uv run python SCRIPT gallery --manifest work/pets-run/manifest.json --out outputs/pets
uv run python SCRIPT download --manifest work/pets-run/manifest.json --out outputs/pets/files
```

gallery默认入选和备选（没有判断时用最近批次），支持--ids。复制已保存的本地预览，输出HTML和materials.json，保留来源、作者和规格，不复制缓存或凭据。gallery不联网；缺少本地预览时显示占位提示“暂无本地预览，请先运行preview”。需要补图时单独运行preview，完成后重新生成清单。预览行为统一遵循 [主说明的本地预览规则](../SKILL.md#本地预览规则)。

download默认入选，也可--ids。图片取原图；视频选择最小满足对应镜头条件的版本。没有目标尺寸时软性优先短边至少1080的最小版本，没有则取现有最高分辨率；这是下载偏好，不是检索淘汰门槛。同一视频多镜头选择共同满足的版本，无共同版本报错。--preview仅取低清版。保存attribution.json，已有同名文件跳过；失败的.part清理后可重试。

download不指定--out时只入统一素材库；指定--out额外导出项目副本。review只保存项目记录，不再同步内容标签；用library-annotate写通用标注。gallery默认展示中性描述和内容标签，仅加--project-notes才展示项目理由。

没有Key不影响本地检索、缓存复用、筛选、审核、清单导出。只在真正发出网络API请求时要求Key。部分请求失败或预算耗尽时如实报告，不能声称搜索已全部完成。

API模式必须先按 [检索词确认规则](search-confirmation.md) 展示并取得本批明确确认，命令需--confirmation；任何补搜或改词重新确认。gallery展示行为参见 [主说明的本地预览规则](../SKILL.md#本地预览规则)；署名仅允许https://www.pexels.com。

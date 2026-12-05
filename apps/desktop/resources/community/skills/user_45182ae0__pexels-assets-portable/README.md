# Pexels 素材助手（可移植版）

把作品文案、主题或分镜变成具体找素材的需求，帮你在 [Pexels](https://www.pexels.com/) 寻找图片、视频、空镜和人物动作，查看候选画面并交付带来源的素材清单及文件。可选择网站优先或本地优先，已下载的素材可归档复用。Python 3.10+标准库运行。

## 它做什么

- 按镜头拆查询检索，缓存 24 小时，完整响应落盘、只在上下文里看紧凑候选
- 支持网站优先或本地优先，可按次切换或保存项目默认；设置方式见 [检索顺序](references/search-order.md)。默认本地优先，网站优先不强制先扫本地
- 通用标注遵守 [标注规则](references/annotation-rules.md)：中性description、内容tags、独立inspection；库内无reviews，项目选择理由不进入通用检索
- 文件在videos/images/previews平铺保存，完整信息集中catalog.json，自动派生index.jsonl和gallery.html；详见 [本地素材库](references/local-library.md)
- 本地小库默认全量摘要，大库可分页或--all；关键词仅排序，零命中和技术受限项保留，避免过早漏选
- 只按明确硬条件淘汰：目标尺寸裁剪/缩放、原生方向、时长、格式、帧率；不伪造热度与语义评分
- 缩略图落本地后实际看图审核，视频另取低清预览看动作与可用片段
- 输出带来源的 HTML 素材清单与 attribution.json，保留 Pexels 链接和作者署名

它不生成图片，也不抓取整站素材。

## 安装

把本目录放到你的 skills 目录即可：

- 用户级：`~/skills/pexels-assets-portable/`
- 项目级：`<项目>/skills/pexels-assets-portable/`

## 配置 API Key

需要自行申请 Pexels API Key（<https://www.pexels.com/api/>，官方曾提示暂停发放新 Key）。脚本按以下顺序取用，Key 不以明文写入文件、不随 Skill 分发：

1. 环境变量 `PEXELS_API_KEY`
2. Windows 下 `set-key` 保存的 DPAPI 密文：`%LOCALAPPDATA%\PexelsAssets\api-key.dpapi`（仅当前用户可解密）

```bash
# Windows：隐藏输入，密文保存在用户配置目录，不落在 Skill 里
python scripts/pexels_assets.py set-key

# 检查是否已配置（不显示 Key）
python scripts/pexels_assets.py doctor
```

删除密文文件即撤销保存的凭据。Key 只发往 `api.pexels.com`，媒体下载走 CDN 时不携带凭据。

## 使用

```bash
python scripts/pexels_assets.py search --source local --plan work/plan.json --out work/local-run
# 不满意或不足时，先prepare-search展示本批词，用户确认后才创建confirmed-batch.json；见确认规则：
python scripts/pexels_assets.py search --source api --plan work/plan.json --out work/pets-run --confirmation work/confirmed-batch.json
python scripts/pexels_assets.py candidates --manifest work/pets-run/manifest.json --budget 12
python scripts/pexels_assets.py preview    --manifest work/pets-run/manifest.json [--video]
python scripts/pexels_assets.py review     --manifest work/pets-run/manifest.json --decisions work/decisions.json
python scripts/pexels_assets.py gallery    --manifest work/pets-run/manifest.json --out outputs/pets
python scripts/pexels_assets.py download   --manifest work/pets-run/manifest.json
```

计划 JSON、约束字段和完整流程见 [references/usage.md](references/usage.md)，API 能力与条款要点见 [references/api-notes.md](references/api-notes.md)。

## 目录结构

```
SKILL.md                 Skill 主说明（工作流程、筛选口径、网络访问、凭据规则）
openfilm.json            社区清单：版本号、双语标题与简介、permissions.network.domains 网络声明
agents/openai.yaml       Agent 界面描述
references/usage.md      计划 JSON 结构、命令参数、审核与交付口径
references/api-notes.md  Pexels API 能力、限额、条款与实测经验
scripts/pexels_assets.py 全部逻辑：检索、缓存、筛选、审核、清单、下载
scripts/asset_library.py 平铺文件归档、集中目录、轻量JSONL索引、标注与旧素材导入
```

## 限额与合规

- 文档默认 200 请求/小时、20,000/月，实际以 Key 返回的 `X-Ratelimit-*` 为准
- 遇到 401/403/429 立即停止新增请求，不换 Key 绕限额
- 使用时保留显著的 Pexels 链接与作者署名，遵守 Pexels License/Terms；本地库仅积累按需下载，不全站采集或制作训练集

## 许可

仓库未附许可文件，发布前请按你的意图补充（如 MIT）。Pexels 素材本身的授权遵循 Pexels License，与本项目代码许可相互独立。

## 本机与云端配置

参见 [运行配置与迁移](references/portability.md)。本版本不预置个人盘符；上传包不携带素材库或凭据。上传后由运行环境提供存储位置和API Key。旧版Skill保持独立。

## 执行、文件与网络权限

加载Skill不自动运行Python。用户调用检索/预览/标注/导入/下载时运行对应命令；读取work中的计划、批次确认和manifest，写入work缓存与状态；读写配置素材库的catalog/index/gallery与images/videos/previews；按需在outputs导出。自定义--library、--cache-dir、--out须匹配部署的文件权限，见openfilm.json的permissions.files.patterns/why。

search的网站优先模式或显式--source api访问api.pexels.com前，都必须展示本批查询并取得确认；API重定向全部禁止。preview/download仅访问images.pexels.com、videos.pexels.com，逐跳验证HTTPS与精确域名，永不带Authorization。gallery缺图时占位、不联网、不使用远程预览，完整定义见 [本地预览规则](SKILL.md#本地预览规则)。www.pexels.com在权限清单中为署名链接声明，仅供用户点击，不是Python请求目标，API/媒体下载器不接受此域名。未知域名不请求。

只读取PEXELS_API_KEY这一API Key；Windows可回退读取用户主动set-key创建的DPAPI密文。只有用户主动运行set-key才写入%LOCALAPPDATA%/PexelsAssets/api-key.dpapi；LOCALAPPDATA缺失时为用户目录.config/PexelsAssets/api-key.dpapi。删除该文件即可撤销密文；环境变量在运行环境另行删除。普通检索不自动保存Key，不读取其他应用Key。云端只注入秘密环境变量，发布包不带凭据。

## 安全与确认流程验收

API每批确认流程见 [search-confirmation.md](references/search-confirmation.md)。先prepare-search展示实际词，用户明确批准后才写approved=true的单次确认文件；取消或改词不外发。使用Python标准库执行离线验收：`python -m unittest discover -s tests -p "test_*.py"`。测试模拟urllib传输和重定向，不访问真实API、不使用真实Key。

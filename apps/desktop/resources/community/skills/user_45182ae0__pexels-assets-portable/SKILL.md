---
name: pexels-assets-portable
description: 按作品文案、主题和分镜寻找Pexels图片与视频，整理技术条件、查看候选画面、交付带来源的素材清单和文件。支持网站优先或本地优先并保存项目偏好，下载素材可归档复用；不生成图片或抓取整站。
---

# Pexels 素材助手（可移植版）

用本 Skill 旁的 `scripts/pexels_assets.py` 执行 API、缓存、筛选和下载。Python 3.10+，仅标准库。Windows 上 `python` 不可用时用 `uv run python`。按实际 Skill 路径定位脚本。运行数据写入工作目录或配置的素材库，不写入Skill目录。路径、凭据及云端部署见 [references/portability.md](references/portability.md)。--library优先于PEXELS_ASSET_LIBRARY，默认当前工作目录assets/pexels；没有个人盘符默认值。

## 工作流程

开始前依据用户本次选择或已保存偏好确定检索顺序，默认本地优先。用户说“先去网站找”即可本次使用website-first，不强制先查本地；仅在明确要求保存时执行config。设置和命令见 [references/search-order.md](references/search-order.md)。本次--search-order覆盖环境变量与项目配置，--source显式指定的数据源优先。

1. 从当前作品提取镜头用途和明确约束，写计划 JSON 到项目 `work/`。结构和命令见 [references/usage.md](references/usage.md)。用户已有主题就开始，不强制追问尺寸或物种。
2. 从作品生成约2～3个具体主体/动作/场景词。本地检索可直接进行；准备联网时先运行零网络prepare-search，展示本批将发往api.pexels.com的实际规范化词、类型/语言/筛选/分页参数和预算，取得用户明确确认。未答复或取消不外发，不读取Key。具体流程见 [references/search-confirmation.md](references/search-confirmation.md)。不得自行批准。
3. 按选定顺序开始：本地优先先返回本地候选，<=30条全部简短摘要，大库每批20条可--all，零命中及受限项保留；不足时再确认API词。网站优先直接准备API批次，不先检索本地；未确认时search仅提示requires_confirmation，不读取Key、不外发。只有用户明确确认本批后才运行API搜索；取消或改词不得沿用旧确认。API候选默认每批12。需要另一来源时再显式切换，不静默降级。
4. `preview` 获取本批缩略图，通过可用图像工具实际查看文件。API描述仅是线索。视频动作、运镜、连续可用时长需要 `preview --video` 下载低清预览，再看片或抽帧；稀疏抽帧不能证明全程无标志。无视频分析工具时明确限制。
5. 项目选择写decisions JSON后执行review，仅保留在项目manifest。通用素材标注另用library-annotate，必须遵守 [references/annotation-rules.md](references/annotation-rules.md)。未看画面不得声称已核验，封面不等于视频核验，抽帧范围不等于连续可用片段。
6. 展示约3～6个精选，附预览、中性描述、规格与来源。制作文件平铺存videos/或images/，预览平铺存previews/；完整信息唯一维护catalog.json，自动生成index.jsonl及gallery.html，不再每素材建目录/JSON或使用SQLite。download默认入库，--out额外导出项目副本。计划和项目选择记录留在项目work/，不混入库。

## 本地预览规则

gallery仅展示已保存的本地预览，不联网、不嵌入远程预览URL，也不自动补下载。预览缺失或已删除时显示“暂无本地预览，请先运行preview”。需要补图时单独运行preview，遵守媒体白名单和逐跳校验规则，完成后重新生成清单。远程预览地址仅作为preview的下载输入保留在来源元数据中，不能用作HTML图片地址。本节是预览展示规则的统一定义；命令用法参见references/usage.md。

## 本地素材库

素材库按当前作品逐步积累。脚本本地读index.jsonl和必要的catalog，不把完整库送进模型。标签6、描述4只用于排序，不设淘汰分数；原查询、项目理由、核验信息不参与内容得分。小库全量摘要，大库可分页/全量查看，零命中、未知或技术受限项不静默移除。--include-hints仅为未标注素材增加来源文字排序线索，不当作已确认事实。

看图后用library-annotate写中性画面描述、内容标签及独立inspection。库中不保存reviews；description不写项目角色或推荐段落，tags不混入视频/横屏/本地导入等技术管理信息。规则与示例见标注规则。类型/规格单独记录；只有预览的素材不可冒充原片，规格以实际本地版本为准。默认卡片展示预览、描述、标签、实测规格和来源，不展示项目理由。

命令与迁移见 [references/local-library.md](references/local-library.md)。默认不全盘扫描；用 `library-import` 从指定旧manifest/attribution复制已下载文件并建索引，保留原文件。

## 筛选与上下文预算

- API排序公式未公开，原始排名只作弱参考。不伪造热度、下载量或语义评分。
- 本地只按明确条件标记限制，不以主题/情绪/关键词硬过滤；未知字段保留。API候选可按用户明确技术条件初筛。未要求尺寸不加1080p门槛，技术通过不等于主题符合。
- allow_crop、allow_upscale 决定适配规则。脚本按数据完整度、裁剪保留面积、查询内排名排序，在镜头/查询之间轮询，软性分散作者。按ID去重；相似画面交给视觉判断，同一作者不直接淘汰。
- 已展示项在本次分页中不重复，--all或--reset-offered可重新浏览。项目exclude_ids在本地列为显式受限项；过去其他项目的reject不影响通用库。一个素材可匹配多个镜头，不重复返回同一ID，但索引保存全部文件版本。
- 本地缓存24小时。401/403/429停止新增请求并报告；网络/5xx最多重试一次。补搜使用新计划和运行目录，保留既有记录。
- 不读取整个manifest或缓存到上下文；不要批量输出长下载链接、原图或Base64。

## 脚本执行与文件访问

仅在用户要求检索、查看、标注、导入、下载或调整偏好时运行Python；加载说明不执行脚本。config只读写项目.pexels-assets.json，不保存凭据。search默认按偏好选择来源；网站优先或显式API均须本批确认。candidates/review/gallery/library-*本地处理，preview/download按需请求白名单媒体。

读取：用户指定的work计划、确认记录、项目manifest，库内catalog/index和已选本地媒体；导入仅读取用户指定的旧清单及其中媒体。写入：work的缓存/manifest/临时文件，素材库catalog/index/gallery及images/videos/previews，outputs中的用户交付副本。路径覆盖由用户参数指定，云端permissions.files需覆盖实际目录。gallery的预览展示统一遵循本地预览规则。

## 网络访问

openfilm.json声明三个脚本请求域名及一个仅供用户点击的署名域名。脚本请求仅限：api.pexels.com（只接收用户确认的本批词，Authorization中携带Pexels Key，禁止全部重定向）；images.pexels.com及videos.pexels.com（HTTPS媒体下载，逐跳校验精确域名和默认443端口，每跳创建不含Authorization的新请求）。其他域名、HTTP降级、带账号密码或异常端口的URL均拒绝。拒绝信息不回显URL或Key。

www.pexels.com已在权限清单单独声明，仅为清单里用户主动点击的署名链接，不是Python网络请求目标；API及媒体下载器不允许请求此域名。署名链接只允许该HTTPS精确域名；不合规链接显示为不可用。不会上传本地文件或完整作品，外发内容仅限已确认的本批检索参数。

## 凭据与来源

唯一API凭据优先读取环境变量PEXELS_API_KEY；Windows上仅在该变量缺失时读取用户事先设置的DPAPI密文。不会读取其他应用的Key或扫描凭据目录。只有用户主动执行set-key才写密文，普通检索/doctor不会自动保存Key。位置为%LOCALAPPDATA%/PexelsAssets/api-key.dpapi；LOCALAPPDATA缺失时回退当前用户目录.config/PexelsAssets/api-key.dpapi。删除该文件即可撤销本机保存；环境变量另从运行环境撤销。DPAPI仅当前Windows用户可解密，云端使用秘密环境配置，不上传密文。Key不进入计划、确认记录、日志、缓存、清单或报错；API响应中回显的Key也会脱敏。

保留显著的 [Pexels](https://www.pexels.com/) 链接和作者来源；按当前作品按需检索，不批量建素材库或训练集。需要核对API能力或条款时才读 [references/api-notes.md](references/api-notes.md)。

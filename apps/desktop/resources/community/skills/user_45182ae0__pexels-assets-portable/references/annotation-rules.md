# 通用素材标注规则（catalog schema_version 4）

目标：描述素材本身，使其可用于不同作品；项目决策只留在项目manifest。标注前实际查看对应图片、视频或抽帧，无法核验的信息留空或标未知，不从检索词、文件名、作者描述推断已确认内容。

## 字段职责

| 字段 | 写法 | 是否参与默认检索 |
|---|---|---|
| description | 1～2句，通常30～100字，最多500字；描述主体、可见动作、环境、光线、构图；镜头运动只有看过视频后才能写 | 是，权重4 |
| tags | 约3～8个简短内容词，单词最多24字；主体/物件、动作、场景、可见光色、景别；不堆同义词 | 是，权重6 |
| inspection | 核验方式、时间范围、对应文件版本、抽帧间隔；独立表达可信范围 | 否 |
| asset | 来源ID、图片/视频类型、作者、远程元数据 | 否；仅未标注素材的hint可显式补充召回 |
| variants | 本地文件角色、实测尺寸/时长/帧率、大小、哈希 | 技术过滤，不混入内容分数 |
| query_hints / import_sources | 查询和导入溯源，不是画面事实 | 否 |

库内无reviews、reason、shot、selected/rejected等项目语义，包括asset内部也不能嵌入。项目manifest中的reviews可保留，不复制进通用素材库。项目reject不等于素材永久无用。

## description

推荐顺序：可见主体 → 动作 → 环境 → 主要光线/构图；仅填写有辨识价值的部分。

正确：`暖色灯光下，人物在本子上书写，画面以手部和书写区域的特写为主。`

不写：`适合老师内心段，表现教师压力，已查看0.2至9秒抽帧，未声明逐帧无标志。`

- 不写当前作品用途、目标受众、旁白位置、情节角色、推荐片段。
- 不把普通书写人物认定为教师、学生、作家；身份无法确认时写人物/手部。不能确认情绪/动机时不写焦虑、励志、思考等推断。
- 不写“适合、本项目、依据原项目、已查看、已核验”等流程/用途表述。
- 核验方式与限制放inspection，不混入内容描述；不要用单张封面证明全片动作和镜头运动。

## tags

示例：`["书写", "手部", "本子", "暖光", "特写"]`。

媒体类型video/photo由asset.type表示，横竖方向由实测宽高计算，导入状态由import_sources表示；这些不重复塞进tags。禁止视频、图片、横屏、竖屏、本地导入等管理/技术标签。无关项目词不做标签。标签与description指向同一实际画面，避免老师内心、产品揭晓、作文结尾等用途标签。

## inspection

```json
{
  "method": "sampled_frames",
  "range_seconds": [0.2, 9],
  "version_path": null,
  "note": "仅抽帧核验，未覆盖未采样帧。"
}
```

method取值：unreviewed（未视觉核验）、image（图片/封面）、sampled_frames（抽帧）、partial_video（观看部分视频）、full_video（观看完整视频）。抽帧和部分观看必填range_seconds，表示检查覆盖范围，不是连续可用区间。已知均匀抽帧间隔可填sample_interval_seconds，不知道则省略。

version_path是被查看的库内版本相对路径；旧项目核验的具体版本无法确认时填null，不能假称已观看新导入的高清文件。note只写核验局限，不写项目用途，不参与检索。没有核验时method=unreviewed，描述和标签可先留空。

## 命令

写annotations.json数组，每项含id、description、tags、inspection，然后：

```powershell
uv run python SCRIPT library-annotate --annotations work/annotations.json
```

该命令整体替换指定素材的description/tags/inspection，写入统一catalog.json并刷新派生index.jsonl及gallery.html。library-tag只追加内容标签并可覆盖描述，不改inspection。保存时剔除旧reviews和asset中项目字段。不再保存每素材metadata.json或SQLite。

默认仅用tags/description排序。相同词跨字段取最高权重，多命中词累加，不设淘汰阈值，零分素材仍保留；分数不是语义或画面质量概率。未标注素材可--include-hints加入弱线索排序；query_hints不计分。本地技术受限/未知/缺失项保留并注明限制。<=30条默认全部摘要，大库分页，--all可查看全量。

## 最终呈现

默认素材卡：预览 → 中性描述 → 内容标签 → 本地实际规格/可用文件 → 来源。默认不展示内部权重、哈希、长路径、项目选择理由或审核套话。用户问动作、连续时长等要求时再解释inspection范围，必要时重新核验。gallery默认如此；仅明确需要项目回顾时加--project-notes。

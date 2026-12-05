# 检索顺序设置

默认local-first（本地优先），可切换website-first（网站优先）。这是脚本和智能体工作流设置，不假定承载平台提供可安装的图形开关。

以下SCRIPT表示Skill实际安装目录中的scripts/pexels_assets.py。请在作品项目的工作目录执行，使用脚本实际路径替换SCRIPT；不要为了运行config而切换到Skill目录，项目偏好应留在项目中。

用户自然语言：“这次先去网站找”→本次使用website-first；“这次先查本地”→本次local-first。用户明确要求“以后默认/保存设置”时才写项目配置，普通一次请求不修改持久偏好。

```sh
# 项目默认，保存在当前工作目录 .pexels-assets.json；不含Key
python SCRIPT config --search-order website-first
python SCRIPT config --search-order local-first
# 查看项目与有效设置
python SCRIPT config
# 本次覆盖，不改变项目配置
python SCRIPT search --plan work/plan.json --out work/run --search-order website-first
```

优先级：本次--search-order > PEXELS_SEARCH_ORDER环境变量 > 当前项目.pexels-assets.json > local-first。环境变量仅接受local-first/website-first；配置不得含API Key。--source local/api是明确指定本次数据源，优先于顺序设置；默认--source auto按设置选第一来源。

本地优先：先返回本地候选；不足/不满意时，展示API本批词并取得确认，再显式--source api补搜。不会凭关键词零命中自动放弃本地素材。

网站优先：不先执行本地库检索。没有--confirmation时，search返回requires_confirmation=true及下一步提示，零外发且不读取Key。随后prepare-search展示本批词，用户明确确认后才创建单次确认记录，再运行：

```sh
python SCRIPT search --plan work/plan.json --out work/web-run --search-order website-first --confirmation work/confirmed-batch.json
```

也可显式--source api；两者都强制确认。网站结果不足、用户想复用已有素材或联网失败时，再按用户意图--source local，不静默改来源。取消确认不调用API，可询问是否改查本地。网站优先不绕过24小时API响应缓存；该缓存不同于本地素材库检索。确实需要全新请求时使用新的明确缓存目录，并遵守相同批次确认和配额要求。

两种顺序共用下载归档、中性标注、预览和来源保留功能；小库全量摘要、媒体白名单及API重定向保护保持不变。

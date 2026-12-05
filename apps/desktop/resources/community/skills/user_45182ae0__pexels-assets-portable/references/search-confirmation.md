# API检索词确认（必需）

本地search不外发内容，无需确认。用作品信息生成API检索词后，每一批联网搜索都必须先显示目标api.pexels.com、该批实际规范化检索词、图片/视频类型、语言、方向/颜色/分页参数以及请求预算，得到用户明确确认后才能执行。既往授权“帮我找素材”或批准上批不替代本批确认。拒绝、取消或未答复均不能发出API请求。

1. 写当前批计划JSON，不传完整作品，只传找素材所需关键词。
2. 运行零网络命令，打印并保存待确认批次：

```sh
python scripts/pexels_assets.py prepare-search --plan work/plan.json --out work/batch.json
```

3. 在聊天中展示该批实际query及参数，询问是否发送到api.pexels.com。此时approved=false，不运行API search，不读取或索要Key。用户可改词或取消；改词后重新prepare并重新展示。
4. 用户明确批准后，才复制batch.json为work/confirmed-batch.json，并仅将approved改为true；保留全部requests、batch_id和max_network_attempts。这个确认文件是智能体根据真实用户批准创建的审计记录，不是身份签名。禁止智能体自行假设批准、默认勾选、自动确认或为跳过提示伪造记录。用户取消不创建已批准记录。
5. 执行：

```sh
python scripts/pexels_assets.py search --source api --plan work/plan.json --out work/api-run --confirmation work/confirmed-batch.json
```

脚本在读取Key、建立API客户端或外发前比对全部实际请求与批次摘要；无确认、未批准、改词/参数/预算或已消耗的确认一律失败。确认仅用一次。补搜、分页改动、同义词扩展或重试成新的一轮时都重新展示该批并确认。脚本内部同批瞬时失败至多重试一次，所有尝试受展示预算限制，不添加新关键词或目标域名。

prepare展示所有计划查询；因缓存命中或预算耗尽，实际发出的请求可能少于列表，但不会多出列表外的查询。确认不包含Key。即使可能命中缓存，显式API模式仍要求批次确认，避免缓存过期后意外外发。

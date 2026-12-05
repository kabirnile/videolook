# API注意事项

核对日期2026-12-03，遇到不一致再查官方资料，不需要每次重新浏览。

- 图片：`https://api.pexels.com/v1/search`；视频：`https://api.pexels.com/v1/videos/search`，避免旧/videos/。
- Header为 `Authorization: API_KEY`，不是Bearer。
- 共同参数query/orientation/size/locale/page/per_page（最多80）；图片另支持color。视频搜索没有公开时长参数，在本地筛duration，不套用popular参数。
- 搜索排序公式未公开，无搜索sort参数；API不提供下载量、浏览量。图片alt只作弱线索，不假定视频有完整标题或标签。
- 文档默认200/小时、20,000/月；实际以Key返回为准。记录X-Ratelimit-Limit/Remaining/Reset。429不保证带这些头，应停止，不换Key绕限额。
- 官方建议本地缓存24小时，服务器缓存命中仍消耗请求额度。只按需缓存，不建整站镜像。
- API Key只发API，不发媒体CDN。技术检查用实际宽高；hd标签不等于目标分辨率。
- 展示显著链接Pexels，尽可能署名作者。使用仍受License/Terms及第三方权利限制；不做未经授权的大规模采集、竞争素材库、ML数据用途。
- 官网API首页当前提示暂停发放新Key，与文档即时申请描述不一致；已有Key可验证，不保证新用户可申请。

## 实测经验

一次中文“萌宠”前20条有19条猫，其中5条同一只红毛衣无毛猫。补搜cute kitten/cute puppy增加多样性。这是一次观察，不视为永久排序规律。某张描述为小猫的图片实际主体倒置且遮挡，视觉审核会改变选择。

## 官方来源

- [API文档](https://www.pexels.com/api/documentation/)
- [API首页](https://www.pexels.com/api/)
- [缓存建议](https://help.pexels.com/hc/en-us/articles/900006470063-What-steps-can-I-take-to-avoid-hitting-the-rate-limit)
- [统计数据缺失](https://help.pexels.com/hc/en-us/articles/47677748516121-Are-media-details-and-statistics-available-through-the-API)
- [条款说明](https://help.pexels.com/hc/en-us/articles/900005880463-What-are-the-Terms-and-Conditions)

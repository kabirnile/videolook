# 运行配置与云端部署

Skill代码、运行配置、素材库相互独立。发布包只含说明、脚本和社区清单，不含素材、catalog、项目运行记录、密文凭据或个人环境配置。Python 3.10+标准库；不依赖uv，uv只是本机可用时的启动选项。ffprobe/ffmpeg是可选本地工具，从PATH查找；缺少时规格保留未知，不自动安装。

## 素材库路径

每条命令可用--library传入当前环境可写目录；其次读取PEXELS_ASSET_LIBRARY；没有配置则默认当前工作目录的assets/pexels。运行有已保存library_reference时，未显式配置会按manifest所在位置解析项目内相对引用。--library和环境变量始终覆盖旧运行引用。

```powershell
# PowerShell：示例仅设置当前终端，不修改系统环境
$env:PEXELS_ASSET_LIBRARY = (Join-Path (Get-Location) 'shared-assets/pexels')
python scripts/pexels_assets.py library-stats
```

```sh
# POSIX shell：由部署方提供实际可写/持久化目录
export PEXELS_ASSET_LIBRARY="$PWD/shared-assets/pexels"
python scripts/pexels_assets.py library-stats
```

同一台机器想跨项目共用素材库时，将环境变量指向自己的统一目录。Skill发布包不保存这项个人选择。云端应指向挂载的持久化存储；如果只给临时磁盘，执行结束后素材可能丢失。当前JSON目录写入方案适合一个共享文件系统；不把它当作多实例对象存储数据库。

## 凭据

云端通过运行环境的秘密配置注入PEXELS_API_KEY，不写进代码、计划、命令参数或仓库。Windows原有DPAPI密文可继续作为本机可选回退，只在Windows读取，不随Skill上传。其他系统仅使用环境变量，不尝试解密Windows凭据。不要把Windows密文当作跨机器配置。

## 可迁移的文件引用

catalog schema_version=4。variants.path、video_file.local_path、asset.files内的本地路径、inspection.version_path统一为库根目录下的POSIX相对路径（正斜杠）。持久化文件不写库内file://绝对链接，运行时才解析为当前库的绝对路径。来源的https地址保留；import_sources可保留历史原路径作溯源，但不用于读取素材或检索，不是运行配置。

项目manifest中的local_file/preview_file/preview_video同样相对于库根保存。library_reference.relative_to_manifest指向项目旁的库；把项目和库按原相对布局一起复制即可。Windows跨盘库无法形成相对引用时保存requires_configuration=true，后续命令需要--library或环境变量，不存个人盘符。输出到聊天的绝对路径只是本次运行结果，不是配置。

导出项目的attribution.json使用相对于该文件所在目录的媒体路径；重新导入时从attribution所在目录解析，不依赖终端当前目录。

移动步骤：复制完整素材库到新位置，配置PEXELS_ASSET_LIBRARY或--library，再运行library-rebuild。可直接移动schema 4库。schema 3旧库含绝对路径时，先复制库，再在副本上运行library-portabilize；这将按已登记版本关系转换本地路径并刷新索引，建议操作前备份catalog。不要对唯一副本做未经备份的升级，也不需要重新下载视频。

```sh
python scripts/pexels_assets.py library-portabilize --library ./copied-library
python scripts/pexels_assets.py library-rebuild --library ./copied-library
```

跨机器恢复旧项目运行时，--library/环境变量指定新库位置；不依赖旧运行机器的绝对库路径。项目特定选择仍在项目manifest，通用库不保存reviews。

## 发布检查

上传整个pexels-assets-portable目录。只上传Skill不会上传素材库，也不会让云端直接访问本机文件。素材库需要单独复制或挂载。不要上传.env、*.dpapi、work/、outputs/、assets/或真实API响应缓存。选择能执行Python并提供可写工作目录的云端运行环境；仅保存Skill说明的服务不等于能运行脚本。

API模式必须先按 [检索词确认规则](search-confirmation.md) 展示并取得本批明确确认，命令需--confirmation；任何补搜或改词重新确认。gallery展示行为参见 [主说明的本地预览规则](../SKILL.md#本地预览规则)；署名仅允许https://www.pexels.com。

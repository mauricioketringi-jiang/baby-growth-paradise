# 宝宝成长乐园 V1.1

[正式站点](https://mauricioketringi-jiang.github.io/baby-growth-paradise/) · [测试报告](V11-REPORT.md)

## 安装和部署

Node.js 24 或 26，在本目录执行 npm ci、npm run build、npm run preview -- --host 127.0.0.1 --port 4173 --strictPort。浏览器访问 http://127.0.0.1:4173/ 。开发使用 npm run dev。Windows PowerShell 可将 npm 写为 npm.cmd。不要直接用文件方式打开 HTML。

当前仓库 main 根目录只托管 dist 的内容及 .nojekyll，Pages 从 main 根目录发布。源码独立保存在 source-v1.1 分支。本地保留 .github/workflows/pages.yml 用于独立仓库的 Actions 部署。如启用该方式，须把完整工程放入新仓库 main 根目录并在 Settings → Pages 选择 GitHub Actions。更新现有站点时仅将 dist 内容和 .nojekyll 提交至发布分支，保留相同域名与路径，不上传用户资料、测试日志和备份。

首次联网打开完成离线缓存。V1.0 客户端需关掉所有旧窗口后重开。新版收到后续更新可点击更新并刷新。iPhone Safari 分享 → 添加到主屏幕，Android Chrome 菜单 → 安装应用。更换浏览器、设备或地址前先备份。

## 九个页面与模块

- main、Dashboard、planning 和 model 负责首页摘要、周日历、历史、三档时长、自定义活动、适龄推荐与 hash 路由。15 分钟每项体验五分钟，30 分钟每项十分钟含准备休息，充裕时按兴趣延伸。不会覆盖已生成的当日计划。
- library、PlayTools 和 ReadingPlus 提供 60 项增强活动、四类生活任务、七类共 56 张 A4 卡片、原有 30 本短绘本与 30 首伴奏、3 本出版社书目、四则手指谣及节奏游戏、播放列表与家长录音、30 篇家长文章。手指谣是文字互动，真人朗读另有一段普通话唐诗。原出版物仅提供目录及自行撰写的共读建议。
- records、Growth、Chart 负责观察和历史比较、WHO 参考、成长档案、照片、时间轴、月报与备份。打印与 PDF 使用浏览器系统打印对话框。观察页列明 CDC 来源，不将未观察视为未达标。
- Food 和 planning 提供 12 道菜、13 种食材、7 天 × 5 餐次、换菜、搭配、库存及采购、饮食记录。手机「我的」或首页可进入。按准确食材名筛选，不自动识别别名、复合食材或交叉污染。默认选择尽量避开上日主菜，可用菜不足时可能重复或空缺。食谱为搭配参考，不能作为整天营养处方。

## 数据和隐私

保留 IndexedDB paradise v2、family/current 与 metadata/revision。extras.ts 在已有快照外加 extra 字段，含用户自定义活动、食材、饮食、菜单、收藏、采购、播放进度和录音。原格式 1 读入内存升级为格式 2，后续写入使用事务及修订号冲突检测。旧字段及图片关联保留，删除不再引用的图片，图片按 ArrayBuffer 存储。备份导入先验证、预览，再按用户确认整体替换。不要让 V1.0 程序打开新版快照，回退前需保留原版备份。

设置中密码可留空。加密使用 Web Crypto PBKDF2-SHA256 600000 次、随机 16 字节盐、AES-256-GCM、随机 12 字节 IV。ZIP 加密版为包含 encrypted.json 的容器，需由本应用解锁。未加密 ZIP 含 manifest.json、backup.json、images/ 与 media/。家长录音嵌入 extra.voices，单条限制 10 MB。ZIP 解包总量限 1 GiB。备份保存在下载位置，站点无账户同步，浏览器清理可能删除本机记录。切勿把备份提交到公开仓库。

## 数据来源和授权

- [WHO 标准](https://www.who.int/toolkits/child-growth-standards/standards)。src/data/lms.json 保存原表链接和男女站立身高、体重、BMI 在全部 24–36 整月龄的 L、M、S。每次按测量日自然整月匹配；不向范围外推算。P3/15/50/85/97 采用正态分位数及 LMS 逆变换。Z=((x/M)^L-1)/(LS)，L 为零时用 ln(x/M)/S。超出 ±3 时以同侧 2–3 SD 距离延伸。与按日龄计算可能有差异。getref.py 可重新读取来源，需 requests、openpyxl。
- [CoFID 2021](https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid) 表 1.3（含英国公共部门资料，按 [OGL v3](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) 使用）。food.json 记录代码、每 100 克蛋白质、脂肪、碳水及千卡。按配方重量累加，非化验值。参考 [NHS 食品安全](https://www.nhs.uk/baby/weaning-and-feeding/childrens-food-safety-and-hygiene/)、[过敏](https://www.nhs.uk/baby/weaning-and-feeding/food-allergies-in-babies-and-young-children/)、[FoodSafety.gov](https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures)。餐图为 AI 成品示意。
- 原创儿歌为 Sound 生成的器乐组曲选段与原创念唱词。新增《黄鹤楼送孟浩然之广陵》朗读 Betty，[原始录音](https://commons.wikimedia.org/wiki/File%3AZh-%E9%BB%84%E9%B9%A4%E6%A5%BC%E9%80%81%E5%AD%9F%E6%B5%A9%E7%84%B6%E4%B9%8B%E5%B9%BF%E9%99%B5%28%E6%9D%8E%E7%99%BD%29.ogg)，仅将 OGG 转为 MP3，按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 共享。图标及软件许可见 THIRD_PARTY.txt。
- 观察原表 [24 月](https://www.cdc.gov/act-early/milestones/2-years.html)、[30 月](https://www.cdc.gov/act-early/milestones/30-months.html)、[36 月](https://www.cdc.gov/act-early/milestones/3-years.html)。家长课堂和出版绘本来源见各自 JSON。未做医学审稿。

## 测试

先构建，再执行 npm test、node v11-test.mjs、node four.mjs、node pwa-test.mjs。后两项需将原 V1.0 工程置于相邻的 baby-growth-paradise 目录并保留其 dist。另用 BROWSER=webkit 运行 node test.mjs，需预装 Playwright WebKit。node soak.mjs 在本机 4599 端口以隔离 Edge 运行 72 小时，输出 stability-*.jsonl。

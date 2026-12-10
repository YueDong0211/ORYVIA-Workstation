# ORYVIA 稻田视频来源与许可

[English source and licence record](license_media_sources.md)

本目录包含两段真实摄影稻田视频，来自 Pexels 的公开下载入口，作为 ORYVIA 网页的背景资产随完整应用分享。两段视频均保留原始 1920×1080 H.264 文件，没有上采样、AI 插帧或重新编码，原文件均无音轨。它们属于界面装饰素材，不是本项目实验数据。

| 文件 | 原作品与作者 | 本地文件实测 |
|---|---|---|
| rice-wind-1080p.mp4 | [Windy Day in the Paddy Field](https://www.pexels.com/video/windy-day-in-the-paddy-field-6582085/) — Dr.Vivasayam YouTube Channel / Pexels | 1920×1080；28.762 秒；29.970 fps；20,404,201 字节 |
| rice-field-1080p.mp4 | [A Rice Field Sways By The Wind](https://www.pexels.com/video/a-rice-field-sways-by-the-wind-2876087/) — lam loi / Pexels | 1920×1080；25.267 秒；30 fps；18,057,201 字节 |

同名前缀的 poster.jpg 为本地 Edge 解码视频第 5 秒后导出的 1920×1080 真实画面，不是另行生成的图片。完整下载地址、作者、原页发布时间、文件哈希、轨道参数和海报来源记录在 provenance.json。

截至 2026-10-14，[Pexels 官方许可证页面](https://www.pexels.com/license/)允许免费使用和修改其照片、视频，并明确列出网站、博客与应用内使用。署名不是强制条件；本包仍保留作者与来源，以便追溯。该许可同时限制未修改素材的独立销售、在其他图库或壁纸平台再分发、暗示作者或画面主体为产品背书，以及把素材作为品牌标识等用途。

这些文件供完整 ORYVIA 界面使用与分享，不能把本目录改作独立图库销售或上传到其他素材平台。本说明为用途及许可摘要；完整条款以官方链接为准。

本地播放已在 Microsoft Edge 实测，两段视频均返回 videoWidth=1920、videoHeight=1080，currentTime 持续推进且循环成功。检查回执随交付包保存在 validation/receipts/media_video_receipt.json。

界面加载的是海报和三张生成图的 WebP 副本（`*.webp`，Pillow 12，质量 80–84，像素尺寸不变）。原始 PNG 和 JPEG 文件原样保留在本目录，作为参考原件。

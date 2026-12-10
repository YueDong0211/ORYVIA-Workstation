# Asset provenance


| Asset | Source and status | Distribution terms |
|---|---|---|
| `static/brand/oryvia-mark.svg`, `oryvia-wordmark.svg` | Original ORYVIA branding created for this project. | Covered by the accompanying release terms. The brand mark is used for application identity; the optional companion is listed separately below. |
| `static/media/rice-leaf-generated-v1.png` | AI-generated botanical illustration; generation record in `generated_image_provenance.json`. | May be included as decorative project material under the rights controlled by the project contributor. It is not experimental imagery. |
| `static/media/home-panicle.webp`, `home-field.webp`, `home-leaf.webp` | Generated editorial backgrounds for the desktop application. The scene descriptions, dimensions and hashes are in [the image provenance record](static/media/generated_image_provenance.json). | Decorative project material. Use the source data and cited figure files for scientific results. |
| `static/media/rice-leaf-loop-1080p.mp4`, `rice-leaf-loop.gif` | Animated derivative of the generated rice-leaf background. | Same scope as its source image. |
| `static/media/oryvia-botanical-editorial.png` | AI-generated decorative botanical image; see `botanical_editorial_provenance.json`. | Same project-material scope; not experimental imagery. |
| `rice-wind-1080p.mp4` and corresponding poster | “Windy Day in the Paddy Field”, Dr.Vivasayam YouTube Channel, Pexels. | [Pexels License](https://www.pexels.com/license/), not MIT. [Source](https://www.pexels.com/video/windy-day-in-the-paddy-field-6582085/). |
| `rice-field-1080p.mp4` and corresponding poster | “A Rice Field Sways By The Wind”, lam loi, Pexels. | [Pexels License](https://www.pexels.com/license/), not MIT. [Source](https://www.pexels.com/video/a-rice-field-sways-by-the-wind-2876087/). |
| Scientific preview figures and their synthetic source tables | Generated with the project figure renderer; `scientific_previews_provenance.json` identifies the source. | Preserve the synthetic-example label and source record. These figures do not report an independent biological validation. |
| Noto fonts | Google Fonts / Noto; original notices supplied. | OFL-1.1, not MIT. See `THIRD_PARTY_NOTICES.md`. |
| Historical optional Qwen3-0.6B Q8_0 model | Official `Qwen/Qwen3-0.6B-GGUF`, pinned in `assistant_assets.json`. No weights are included in the current delivery. | Apache-2.0; retained notice: `LICENSES/Qwen3-0.6B-Apache-2.0.txt`. |
| Historical optional llama.cpp integration | Official `ggml-org/llama.cpp` release b11712. No inference engine is included in the current delivery. | MIT; retained notice: `LICENSES/llama.cpp-MIT.txt`. |

Pexels footage is included only as an embedded application background. The Pexels License permits use and adaptation in websites and applications, but restricts sale of unaltered copies, redistribution as stock-media collections, use as a trademark and implied endorsement. See the [footage source and licence record](static/media/license_media_sources.md) and [provenance](static/media/provenance.json) when those assets are included.


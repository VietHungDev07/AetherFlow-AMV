# ⚡ AetherFlow-AMV

**AI-Powered Full-Stack AMV / NV Motion VFX & Lyric Production Studio**  
*Native Adobe After Effects 2026 MCP + Peak-At-Cut Flow Pipeline + Stem/Beat/Word Sync + Anime Roto & 4K Upscale + 2.5D Parallax + 2D Portrait Animation + Kinetic Lyric Engines + 3D Shaders + Battle-Tested AI Skills*

---

## 🎯 Mục Đích & Tầm Nhìn

**AetherFlow-AMV** là một studio mã nguồn mở trọn gói gồm **20 công cụ chuyên dụng (`tools/`)**, **thư viện ExtendScript (`ae-scripts/`)**, **script phân tích & kiểm định hậu kỳ (`scripts/`)** và **bộ 4 AI Skill thực chiến (`skills/`)** — cho phép **AI Agent (Antigravity, Claude Code, Cursor)** hoặc editor dựng hoàn chỉnh **AMV (Anime Music Video)** và **NV (Novel Video / Kinetic Illustration MV)** chuẩn **1080p/4K 60fps 16-bit** từ nhạc gốc + raw anime/tranh tĩnh đến file project **Adobe After Effects 2026 (`.aep`)** chỉnh sửa tự do, chuyển động mượt không khựng và khóa sync âm thanh **`+0.00 ms`**.

---

## 🏗️ Kiến Trúc Pipeline 6 Tầng (End-to-End Flow)

```mermaid
flowchart TD
    A["Stage 1: Audio, Beat & Word Sync (demucs + beat_this + whisperX + FFT Sync)"] --> B["Stage 2: Single-Take, 60fps Flow & 4K Clean (PySceneDetect + Practical-RIFE + Real-ESRGAN)"]
    B --> C["Stage 3: Anime Roto, Depth & 2.5D/2D/3D Assets (sam2 + anime-segmentation + RobustVideoMatting + Depth-Anything-V2 + DepthFlow + talking-head-anime-3 + LivePortrait + reanimate + WickedEngine)"]
    C --> D["Stage 4: Kinetic Lyric & Typography Engines (vocaloid-style-mv-pipeline + JIZURA + PyonFX + remotion-skills)"]
    D --> E["Stage 5: AE 2026 Master Rig (aftereffects-mcp-imt + Peak-At-Cut Flow + Alpha Track Matte Portal + 3-Tier HDR Glow)"]
    E --> F["Stage 6: Render & +0.00ms Visual QA Gate (aerender MFR + audit_and_sbs.py + 0.25s/0.10s Audit Sheets)"]
```

---

## 📂 Cấu Trúc Thư Mục & Vai Trò Từng Thành Phần

```text
AetherFlow-AMV/
├── README.md                              # Tài liệu tổng quan kiến trúc, 20 công cụ & Credits repo gốc
├── .gitmodules                            # Khai báo toàn bộ 20 submodule công cụ
├── config/
│   └── mcp_config.example.json            # Mẫu cấu hình MCP nối After Effects 2026 cho AI Agent
├── skills/                                # 🧠 Bộ 4 AI Skills thực chiến đúc kết từ dự án thật
│   ├── reverse-amv-style/SKILL.md         # Reverse-engineering video mẫu từng frame (nhịp cắt, camera flow, flash, letterbox, lyric)
│   ├── amv-motion-director/SKILL.md       # Đạo diễn sáng tạo AMV/NV, nhịp điệu, typography & 5 cổng QA
│   ├── ae-peak-flow-pipeline/SKILL.md     # Kỹ thuật AE 2026 16-bit, Peak-At-Cut Flow, Track Matte & 5 bẫy ExtendScript
│   └── ae-mcp-windows-setup/SKILL.md      # Cài đặt & xử lý sự cố AE 2026 MCP trên Windows
├── ae-scripts/
│   └── aetherflow_helpers.jsx             # Thư viện ExtendScript ES3 (Peak-At-Cut, Clean TimeRemap, WhipPan, Audit)
├── scripts/
│   ├── reverse_amv_analyzer.py            # Phân tích pháp y video mẫu: lệch audio, điểm cắt, flash, letterbox, Optical Flow & strip ±2f
│   ├── scan_shots.py                      # Quét điểm cắt chính xác từng frame + xuất contact sheet chọn cảnh sạch
│   └── audit_and_sbs.py                   # Kiểm định ffprobe, triệt tiêu AAC priming về +0.00ms, dựng SBS 60fps & sheet 0.25s
└── tools/                                 # 🛠️ Trọn bộ 20 công cụ nguồn mở (git submodules)
    ├── aftereffects-mcp-imt/              # [Stage 5] MCP điều khiển trực tiếp Adobe After Effects 2026
    ├── demucs/                            # [Stage 1] Tách stem Vocal / Drums / Bass / Other
    ├── beat_this/                         # [Stage 1] Nhận diện beat & downbeat tự động bằng neural network
    ├── whisperX/                          # [Stage 1] Khớp mốc thời gian lời bài hát chính xác tới từng chữ (ms)
    ├── PySceneDetect/                     # [Stage 2] Tự động tách cảnh không dính cut ẩn
    ├── Practical-RIFE/                    # [Stage 2] Nội suy quang học AI 24fps -> 60fps/120fps anime
    ├── Real-ESRGAN/                       # [Stage 2] Nâng nét anime 4K (realesr-animevideov3 / anime_6B)
    ├── sam2/                              # [Stage 3] Meta SAM 2 rotoscoping & tách mask nhân vật theo video
    ├── anime-segmentation/                # [Stage 3] Tách nhân vật anime chuẩn từng sợi tóc (để đặt chữ sau nhân vật)
    ├── RobustVideoMatting/                # [Stage 3] Tách nền video 60fps mượt liên tục không nhấp nháy
    ├── Depth-Anything-V2/                 # [Stage 3] Tạo Z-depth map 16-bit cho DepthFlow & AE Camera Lens Blur
    ├── DepthFlow/                         # [Stage 3] Camera 2.5D depth-parallax cho tranh tĩnh / anime CG
    ├── talking-head-anime-3-demo/         # [Stage 3] Tạo chớp mắt, xoay đầu & biểu cảm cho chân dung anime 2D
    ├── LivePortrait/                      # [Stage 3] Retarget biểu cảm & chuyển động khuôn mặt độ chính xác cao
    ├── reanimate/                         # [Stage 3] Đồ họa vector / SVG / huy hiệu chuyển động lập trình
    ├── WickedEngine/                      # [Stage 3] Real-time C++ 3D engine (volumetric light, hạt 3D, shader VFX)
    ├── vocaloid-style-mv-pipeline/        # [Stage 4] Pipeline dựng MV lyric phong cách Vocaloid sync beat
    ├── JIZURA/                            # [Stage 4] Engine hiệu ứng kinetic typography Nhật / Anime
    ├── PyonFX/                            # [Stage 4] Hiệu ứng lyric/karaoke ASS cấp độ âm tiết & hạt vector
    └── remotion-skills/                   # [Stage 4] Bộ AI Skills tham chiếu cho video-as-code & motion design
```

---

## 🛠️ Chi Tiết Từng Công Cụ Trong `tools/`

### 1. Stage 1 — Phân Tích Âm Thanh, Beat & Khớp Lời Tự Động
| Tool | Mục đích & Ứng dụng trong AMV / NV Motion |
| :--- | :--- |
| **`tools/demucs`** | Tách bản nhạc gốc thành 4 stem độc lập (`vocals`, `drums`, `bass`, `other`), giúp tách bạch hoàn toàn tín hiệu giọng hát (khóa lyric) và tín hiệu trống/bass (khóa beat drop & flash). |
| **`tools/beat_this`** | Mô hình neural nhận diện beat & downbeat thế hệ mới, tự động sinh danh sách mốc beat chính xác để đặt Comp Marker trên timeline After Effects. |
| **`tools/whisperX`** | Forced alignment cấp độ từng từ (word-level millisecond timestamps) chạy trên stem `vocals` của `demucs`, xuất chính xác từng mili-giây câu hát cho kinetic typography. |

### 2. Stage 2 — Cắt Cảnh Sạch, Nội Suy 60fps & Nâng Nét 4K Anime
| Tool | Mục đích & Ứng dụng trong AMV / NV Motion |
| :--- | :--- |
| **`tools/PySceneDetect`** | Tự động phát hiện và tách các take đơn (single-take) từ tập anime/trailer thô, triệt tiêu lỗi dính cut ẩn giữa chừng khi Time Remap. |
| **`tools/Practical-RIFE`** | Nội suy khung hình quang học (Optical Flow AI) chuyên cho anime, nâng nguồn `24fps` lên `60fps` hoặc `120fps` cực mượt cho các cảnh slow-motion cảm xúc. |
| **`tools/Real-ESRGAN`** | Siêu phân giải chuyên cho anime (`realesr-animevideov3`, `RealESRGAN_x4plus_anime_6B`), khử nén và làm sắc nét lineart lên 4K trước khi zoom `160%` trong After Effects. |

### 3. Stage 3 — Tách Nền Anime (Roto), Chiều Sâu 2.5D, Animation 2D & 3D VFX
| Tool | Mục đích & Ứng dụng trong AMV / NV Motion |
| :--- | :--- |
| **`tools/sam2`** | Segment Anything Model 2 (Meta) giúp rotoscope & theo dõi mask nhân vật xuyên suốt video 60fps — cho phép đặt chữ phát sáng, vệt lụa hoặc glow **phía sau lưng nhân vật** trong AE. |
| **`tools/anime-segmentation`** | Chuyên biệt cho nhân vật anime (`isnet_is`), cắt tách cực sạch chi tiết tóc/trang phục cho ảnh tĩnh NV và lớp foreground. |
| **`tools/RobustVideoMatting`** | Tách nền video tốc độ cao giữ ổn định theo thời gian (temporal consistency), không bị nhấp nháy viền ở 60fps. |
| **`tools/Depth-Anything-V2`** | Xuất bản đồ độ sâu (Z-Depth map 16-bit) từ ảnh/video anime để cấp trực tiếp cho `DepthFlow` (parallax 2.5D) và `ADBE Camera Lens Blur` (xóa phông theo chiều sâu thật trong AE). |
| **`tools/DepthFlow`** | Tạo chuyển động camera **2.5D Parallax** mượt (dolly, zoom, orbital) cho ảnh minh họa anime / Pixiv CG tĩnh trong NV Motion. |
| **`tools/talking-head-anime-3-demo`** | Tạo hoạt ảnh khuôn mặt tự nhiên (chớp mắt, xoay đầu, biểu cảm cảm xúc) từ một bức chân dung anime 2D tĩnh. |
| **`tools/LivePortrait`** | Điều khiển biểu cảm & retarget khuôn mặt độ chính xác cao (hỗ trợ cả phong cách nhân vật anime/stylized), bổ trợ cùng `talking-head-anime-3-demo`. |
| **`tools/reanimate`** | Tạo đồ họa vector / SVG lập trình chính xác (huy hiệu, đường khung kỹ thuật, hoạt ảnh hình học) xuất nền trong suốt lồng vào AE. |
| **`tools/WickedEngine`** | Real-time 3D Engine viết bằng C++ (volumetric lighting, GPU particles, HDR shaders) để render pass không gian 3D & ánh sáng thực thụ đưa vào AE compositing. |

### 4. Stage 4 — Kinetic Lyric & Typography Engines
| Tool | Mục đích & Ứng dụng trong AMV / NV Motion |
| :--- | :--- |
| **`tools/vocaloid-style-mv-pipeline`** | Pipeline dựng MV lyric phong cách Vocaloid/JPOP đồng bộ theo beat và tiết tấu. |
| **`tools/JIZURA`** | Thư viện & engine hiệu ứng kinetic typography chuyên thẩm mỹ Nhật / Anime. |
| **`tools/PyonFX`** | Engine tạo hiệu ứng karaoke/ASS theo từng âm tiết và hạt vector kinh điển trong cộng đồng AMV/fansub. |
| **`tools/remotion-skills`** | Bộ AI Skills chuẩn từ Remotion phục vụ tham chiếu bố cục video-as-code & motion design. |

### 5. Stage 5 — Master Compositing & Điều Khiển Trực Tiếp Adobe After Effects 2026
| Tool | Mục đích & Ứng dụng trong AMV / NV Motion |
| :--- | :--- |
| **`tools/aftereffects-mcp-imt`** | **Trái tim của toàn studio.** Kết nối AI trực tiếp vào **Adobe After Effects 2026** qua MCP (`ae_do`, `ae_render_frame`, `ae_save_project`, `ae_comp_info`), dựng project 16-bit thật với Speed Graph, Pixel Motion, Masks, Alpha Track Matte, 3-Tier HDR Deep Glow và render `aerender.exe` Multi-Frame Rendering. |

---

## 🧠 Bộ 4 AI Skills Thực Chiến Trong `skills/`

Toàn bộ kinh nghiệm thực tế, quy trình phân tích pháp y video mẫu, công thức toán học và lỗi đã xử lý trong quá trình dựng project AMV 60fps trong AE 2026 được đóng gói thành 4 `SKILL.md` chuẩn:

1. **[`skills/reverse-amv-style/SKILL.md`](skills/reverse-amv-style/SKILL.md)** — *Skill Reverse AMV từng frame:* Quy trình 5 pha mổ xẻ bất kỳ video mẫu (`ref.mp4`) nào cùng `scripts/reverse_amv_analyzer.py`: chuẩn hóa độ lệch audio về nhạc gốc (`song.mp3`), trích xuất 7 tầng DNA phong cách (nhịp cắt, vector Optical Flow pan/zoom/roll qua từng điểm cắt, flash/double-tap strobe, chiều cao letterbox biến thiên, bảng màu/glow, bố cục kinetic typography/portal, và bộ lọc nâng cấp thẩm mỹ) rồi dựng lại chuẩn từng frame trên footage mới và kiểm chứng bằng SBS song song.
2. **[`skills/amv-motion-director/SKILL.md`](skills/amv-motion-director/SKILL.md)** — *Đạo diễn sáng tạo & chuẩn chất lượng:* Luật thẩm mỹ cốt lõi (nói KHÔNG với quả cầu 3D giả, tam giác neon thô, oval đen; thay bằng **Glass-Prism / Rose-Mirror Diagonal Split**, font editorial `SitkaDisplay` + `Bahnschrift-Bold` + `Arial-Black`), nhịp **"Mượt rồi giật đồng hướng"**, Bokeh Rack-Focus Crossfade ấm nhẹ cho cảnh hoài niệm, và 5 cổng QA bắt buộc (`ffprobe`, `+0.00 ms` sync, bù offset SBS, audit zero-error, soi `0.25s`/`0.10s`).
3. **[`skills/ae-peak-flow-pipeline/SKILL.md`](skills/ae-peak-flow-pipeline/SKILL.md)** — *Kỹ thuật After Effects 2026 MCP & Peak-At-Cut Flow:* Bảng `matchName` AE 26.0 đã kiểm chứng cho 17 effect GPU; kiến trúc **Shot-Locked `[CAM]` Layers + Peak-At-Cut Speed Graphs + 3-frame overscan `240°` Motion Blur** (đạt đỉnh `+247.8 %/s` xuyên điểm cắt, không khựng, không bóng ngược); công thức **Alpha Track Matte Zoom-Through Portal** (`PRE_SO_GOOD_Portal`); hiệu chuẩn **3-Tier HDR Deep Glow**; **OLED-Black Letterbox** trên lớp Beat Flash; và 5 bẫy ExtendScript thực tế + cách khử priming AAC `+21.3 ms` về **`+0.00 ms`**.
4. **[`skills/ae-mcp-windows-setup/SKILL.md`](skills/ae-mcp-windows-setup/SKILL.md)** — *Cài đặt & xử lý sự cố AE 2026 MCP trên Windows:* (`npm.cmd`, `Pref_SCRIPTING_FILE_NETWORK_SECURITY`, `mcp_config.json`, cold-start `Scripting.aex`, `aerender.exe -mfr ON 100`).

---

## 🚀 Hướng Dẫn Cài Đặt Nhanh (Quickstart)

```powershell
# 1. Clone toàn bộ studio kèm trọn bộ 20 công cụ submodule
git clone --recursive https://github.com/VietHungDev07/AetherFlow-AMV.git C:\DevLock\Sources\AetherFlow-AMV
cd C:\DevLock\Sources\AetherFlow-AMV

# 2. Build Adobe After Effects 2026 MCP Server (dùng npm.cmd trên Windows)
cd tools\aftereffects-mcp-imt
npm.cmd install
npm.cmd run build
```

Sau đó:
1. Bật **Edit → Preferences → Scripting & Expressions → Allow Scripts to Write Files and Access Network** trong After Effects 2026.
2. Copy [`config/mcp_config.example.json`](config/mcp_config.example.json) vào cấu hình MCP của AI Agent.
3. Dùng bộ script hỗ trợ khi Reverse video mẫu hoặc làm dự án mới:
   ```powershell
   # Reverse-engineer video mẫu ra blueprint JSON + sheet 0.25s + strip chuyển cảnh ±2 frames
   python scripts/reverse_amv_analyzer.py --ref path\to\style_ref.mp4 --audio path\to\song.mp3 --out-dir .\reverse_analysis

   # Quét cắt cảnh sạch & xuất contact sheet trước khi dựng
   python scripts/scan_shots.py --input path\to\raw_clip.mp4 --out-dir .\scans --fps 5

   # Kiểm định master sau render AE, khóa audio +0.00ms & dựng SBS 60fps
   python scripts/audit_and_sbs.py --master render.mp4 --audio song.mp3 --ref style_ref.mp4 --out-dir .\audit
   ```

---

## 🙏 Credits & Original Upstream Repositories

**AetherFlow-AMV** trân trọng ghi nhận toàn bộ tác giả và kho mã nguồn gốc của từng công cụ tích hợp trong `tools/`. Mọi công cụ giữ nguyên bản quyền và giấy phép mã nguồn mở gốc của tác giả tương ứng:

| # | Thư mục trong `tools/` | Repo Gốc (Original Upstream) | Tác giả / Tổ chức | Ghi chú tích hợp |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `aftereffects-mcp-imt` | https://github.com/Immersive-Media-Technologies/aftereffects-mcp-imt | Immersive Media Technologies | Direct submodule (`v1.1.1`) |
| 2 | `demucs` | https://github.com/facebookresearch/demucs | Meta Research (Alexandre Défossez et al.) | Direct submodule |
| 3 | `beat_this` | https://github.com/CPJKU/beat_this | CPJKU (JKU Linz) | Direct submodule |
| 4 | `whisperX` | https://github.com/m-bain/whisperX | Max Bain | Direct submodule |
| 5 | `PySceneDetect` | https://github.com/Breakthrough/PySceneDetect | Brandon Castellano (Breakthrough) | Direct submodule |
| 6 | `Practical-RIFE` | https://github.com/hzwer/Practical-RIFE | Zhewei Huang / Megvii Research | Direct submodule |
| 7 | `Real-ESRGAN` | https://github.com/xinntao/Real-ESRGAN | Xintao Wang et al. | Direct submodule |
| 8 | `sam2` | https://github.com/facebookresearch/sam2 | Meta FAIR | Direct submodule |
| 9 | `anime-segmentation` | https://github.com/SkyTNT/anime-segmentation | SkyTNT | Direct submodule |
| 10 | `RobustVideoMatting` | https://github.com/PeterL1n/RobustVideoMatting | Shanchuan Lin et al. | Direct submodule |
| 11 | `Depth-Anything-V2` | https://github.com/DepthAnything/Depth-Anything-V2 | Depth Anything Team (HKU / TikTok) | Direct submodule |
| 12 | `DepthFlow` | https://github.com/BrokenSource/DepthFlow | BrokenSource | Via fork [`VietHungDev07/DepthFlow`](https://github.com/VietHungDev07/DepthFlow) |
| 13 | `talking-head-anime-3-demo` | https://github.com/pkhungurn/talking-head-anime-3-demo | Pramook Khungurn | Via fork [`VietHungDev07/talking-head-anime-3-demo`](https://github.com/VietHungDev07/talking-head-anime-3-demo) |
| 14 | `LivePortrait` | https://github.com/KwaiVGI/LivePortrait | Kuaishou Technology (KwaiVGI) | Direct submodule |
| 15 | `reanimate` | https://github.com/NiazMorshed2007/reanimate | Niaz Morshed | Via fork [`VietHungDev07/reanimate`](https://github.com/VietHungDev07/reanimate) |
| 16 | `WickedEngine` | https://github.com/turanszkij/WickedEngine | János Turánszki | Via fork [`VietHungDev07/WickedEngine`](https://github.com/VietHungDev07/WickedEngine) |
| 17 | `vocaloid-style-mv-pipeline` | https://github.com/EGSECDA/vocaloid-style-mv-pipeline | EGSECDA | Via fork [`VietHungDev07/vocaloid-style-mv-pipeline`](https://github.com/VietHungDev07/vocaloid-style-mv-pipeline) |
| 18 | `JIZURA` | https://github.com/852wa/JIZURA | 852wa | Via fork [`VietHungDev07/JIZURA`](https://github.com/VietHungDev07/JIZURA) |
| 19 | `PyonFX` | https://github.com/CoffeeStraw/PyonFX | CoffeeStraw | Direct submodule (`v0.11.0`) |
| 20 | `remotion-skills` | https://github.com/remotion-dev/skills | Remotion | Direct submodule |

*(Tham khảo bổ sung không clone submodule trên Windows do chứa ký tự `:` trong đường dẫn macOS: [`imMamdouhaboammar/motion-graphics-skills`](https://github.com/imMamdouhaboammar/motion-graphics-skills).)*

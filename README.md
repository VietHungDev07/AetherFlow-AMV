# ⚡ AetherFlow-AMV

**AI-Powered Full-Stack AMV / NV Motion & Adobe After Effects 2026 VFX Studio**  
*Native Adobe After Effects 2026 MCP · Extreme AE-Only VFX Arsenal · Dark-Proof BiRefNet AI Roto & CUDA Z-Depth · Peak-At-Cut 60fps Flow · 25 Open-Source Tools · 6 Battle-Tested AI Skills*

---

## 🎬 Video Showcases

Toàn bộ video dưới đây được dựng trực tiếp trong **Adobe After Effects 2026** (`1920×1080`, `60 fps`, `16-bit bpc`, khóa âm thanh `+0.00 ms`) thông qua pipeline của **AetherFlow-AMV**.

### 1. Star Guardian 2022 — Peak-At-Cut Flow & Alpha Track Matte Portal
Shot-Locked Peak-At-Cut Exponential Speed Graphs (`240°` Motion Blur + 3-frame overscan), Alpha Track Matte Zoom-Through Letter Portal, Glass-Prism Diagonal Split Masks, Bokeh Rack-Focus Crossfade, 3-Tier Anti-Clip HDR Deep Glow và OLED-Black Letterbox.

https://github.com/user-attachments/assets/68c66eb3-bc2c-41c3-880d-ddf546d6bd04

### 2. GROTESQQQUE — AE 2026 Extreme VFX Arsenal
**BiRefNet AI Anime Roto** (CLAHE/Gamma Pre-Lift giữ nguyên RGB gốc) kẹp giữa **Dual Split-Pass `CC Cylinder`** (`Render=Inside` sau nhân vật + `Render=Outside` trước nhân vật kèm `Linear Wipe` mở vòng từ từ), **CUDA `Depth-Anything-V2`** điều khiển Hexagonal `ADBE Camera Lens Blur` DOF & `Displacement Map` 2.5D parallax, `ADBE Echo` Sakuga Trails trên Roto, Zero-G `CC Mr. Mercury` + `CC Glass`, Live FFT `ADBE AudSpect`, Anamorphic Eye Flares + Rising Fire Embers (`CC Particle World`), Gaze-Match Vertical Tilt-Up và kiến trúc Hybrid **Classic 3D + Cinema 4D** Extruded Bevel.

https://github.com/user-attachments/assets/3d6be5db-82d2-4c68-8c4f-c07a2955447c

---

## 🎯 Tổng Quan

**AetherFlow-AMV** là một studio mã nguồn mở trọn gói kết hợp **Adobe After Effects 2026 MCP**, **25 công cụ nguồn mở chuyên dụng (`tools/`)**, **6 Python CLI engine (`scripts/`)**, **thư viện ExtendScript ES3 gồm 27 hàm kỹ xảo (`ae-scripts/`)** và **bộ 6 AI Skills thực chiến (`skills/`)** — giúp **AI Agent (Antigravity, Claude Code, Cursor)** hoặc editor sản xuất hoàn chỉnh **AMV (Anime Music Video)** và **NV (Novel Video / Kinetic Illustration MV)** chuẩn **1080p/4K 60fps 16-bit** từ nhạc gốc + footage/tranh tĩnh đến file project `.aep` chỉnh sửa tự do.

### Điểm nổi bật của kiến trúc
- **Điều khiển trực tiếp Adobe After Effects 2026 thật:** Dựng timeline `16-bit`, `60 fps`, Speed Graph chuẩn động học, Track Matte, 3D Camera, Cinema 4D Extrusion và render `aerender.exe -mfr ON 100`.
- **Pipeline AI Roto & CUDA Z-Depth chạy ngay (`scripts/ai_roto_depth.py`):** Tách nền nhân vật anime sắc nét kể cả trên cảnh tối/gothic bằng `BiRefNet` + Dark-Scene Pre-Lift (tự kiểm định alpha coverage), kết hợp `Depth-Anything-V2` CUDA khóa phân vị toàn shot & lọc mượt EMA cho DOF và 2.5D parallax.
- **Thư viện ExtendScript ES3 27 hàm (`ae-scripts/aetherflow_helpers.jsx`):** Đóng gói sẵn từ **Peak-At-Cut Flow** (`build1DFlow`, `buildWhipPan`, `setCleanTimeRemap`) đến **Extreme AE VFX** (`addCylinderPass`, `buildDepth1080Precomp`, `addRotoEchoLayer`, `addPolarAudioSpectrum`, `addZeroGMercury`, `addParticleWorldClean`, `addSafeMangaImpact`, `addGlassRefraction`, `addWhipZoomTransition`, `addKatanaSlash`) và bộ kiểm định `auditCompIntegrity`.
- **Tự động hóa tiền kỳ & hậu kỳ (`scripts/`):** Phân tích BPM/Sub-Bass Drop/Snare & xuất script đặt Marker AE, tách single-take chống flash + đo letterbox, reverse-engineering video mẫu từng frame, khóa sync âm thanh `+0.00 ms`, quét lỗi blackout/clip/freeze và dựng video đối chiếu Side-by-Side 60fps.

---

## 🏗️ Kiến Trúc Pipeline 6 Tầng

```mermaid
flowchart TD
    A["Stage 1: Audio, Beats & Word Sync (beat_blueprint.py + demucs + beat_this + all-in-one + whisperX)"] --> B["Stage 2: Pre-Edit, Dead-Frame Clean, 60fps & 4K (Ultimate-AMV + scan_shots.py + TransNetV2 + PySceneDetect + Practical-RIFE + Real-ESRGAN)"]
    B --> C["Stage 3: AI Anime Roto & Temporal Z-Depth (ai_roto_depth.py + BiRefNet + MatAnyone2 + Video-Depth-Anything + Depth-Anything-V2 + sam2)"]
    C --> D["Stage 4: 2.5D/2D Animation & Kinetic Lyrics (DepthFlow + talking-head-anime-3 + LivePortrait + reanimate + JIZURA + PyonFX + vocaloid-mv)"]
    D --> E["Stage 5: AE 2026 Master Rig & Extreme VFX (aftereffects-mcp-imt + aetherflow_helpers.jsx + Peak-At-Cut Flow + Dual CC Cylinder + CUDA DOF + Hybrid 3D)"]
    E --> F["Stage 6: Render, Defect Scan & +0.00ms SBS QA (aerender MFR + audit_and_sbs.py + Blackout/Clip/Freeze Gate + 0.25s Audit Sheets)"]
```

---

## 📂 Cấu Trúc Thư Mục

```text
AetherFlow-AMV/
├── README.md                              # Tài liệu tổng quan, Showcases, kiến trúc & Credits
├── requirements.txt                       # Python dependencies (core & optional CUDA backends)
├── .gitmodules                            # Khai báo 25 công cụ nguồn mở trong tools/
├── config/
│   └── mcp_config.example.json            # Mẫu cấu hình MCP nối After Effects 2026 cho AI Agent
├── skills/                                # 🧠 Bộ 6 AI Skills hướng dẫn AI Agent dựng AMV/NV thực chiến
│   ├── ae-extreme-vfx-arsenal/SKILL.md    # Dual CC Cylinder + Roto, CUDA DOF, Hybrid C4D/Classic 3D, luật Hold-Time & bảng bẫy AE 2026
│   ├── ai-roto-depth-pipeline/SKILL.md    # BiRefNet CUDA + Dark Pre-Lift, MatAnyone 2, Depth-Anything-V2, Video-Depth-Anything & Alpha QA
│   ├── reverse-amv-style/SKILL.md         # Reverse-engineering video mẫu từng frame (nhịp cắt, optical flow, flash, letterbox, lyric)
│   ├── amv-motion-director/SKILL.md       # Đạo diễn sáng tạo AMV/NV, nhịp cắt, typography biên tập & 6 cổng kiểm định QA
│   ├── ae-peak-flow-pipeline/SKILL.md     # Kiến trúc AE 2026 16-bit, Peak-At-Cut Speed Graphs, Track Matte Portal & bẫy ExtendScript
│   └── ae-mcp-windows-setup/SKILL.md      # Cài đặt & xử lý sự cố AE 2026 MCP trên Windows
├── ae-scripts/
│   └── aetherflow_helpers.jsx             # Thư viện ExtendScript ES3 gồm 27 hàm (Peak-At-Cut Flow + Extreme VFX + Integrity Audit)
├── scripts/                               # ⚙️ 6 Python CLI chạy trực tiếp trên Windows/CUDA
│   ├── check_env.py                       # Kiểm tra nhanh Python, CUDA GPU, FFmpeg/NVENC, gói AI, AE 2026 Prefs & MCP
│   ├── beat_blueprint.py                  # Phân tích BPM, Beats, Sub-Bass Drops, Snares, vùng năng lượng & xuất AE Markers JSX
│   ├── ai_roto_depth.py                   # Xuất chuỗi PNG RGBA AI Roto (BiRefNet CUDA/rembg + Dark Pre-Lift) & CUDA Z-Depth 1080p
│   ├── scan_shots.py                      # Quét cắt cảnh sạch chống flash (HSV+L1 / TransNetV2), đo letterbox bar & xuất JSON + sheet
│   ├── reverse_amv_analyzer.py            # Phân tích pháp y video mẫu: full-song FFT sync, điểm cắt, optical flow, flash & strip ±2f
│   └── audit_and_sbs.py                   # Kiểm định ffprobe, khóa +0.00ms, quét lỗi blackout/clip/freeze & dựng SBS 60fps
└── tools/                                 # 🛠️ 25 công cụ nguồn mở (git submodules)
    ├── aftereffects-mcp-imt/              # [Stage 5] MCP điều khiển trực tiếp Adobe After Effects 2026
    ├── demucs/                            # [Stage 1] Tách 4 stem Vocal / Drums / Bass / Other
    ├── beat_this/                         # [Stage 1] Nhận diện beat & downbeat bằng neural network
    ├── all-in-one/                        # [Stage 1] Phân tích đồng thời BPM, beat, downbeat & cấu trúc đoạn nhạc
    ├── whisperX/                          # [Stage 1] Khớp mốc thời gian lời bài hát chính xác tới từng từ (ms)
    ├── Ultimate-AMV/                      # [Stage 2] Tiền kỳ AMV: Dead Frame Remover (khử lặp 2s/3s anime), Smart Cut lossless, ProRes & audio-separator
    ├── TransNetV2/                        # [Stage 2] Neural Shot Boundary Detection cho anime cắt nhanh & flash
    ├── PySceneDetect/                     # [Stage 2] Tự động tách cảnh sạch không dính cut ẩn
    ├── Practical-RIFE/                    # [Stage 2] Nội suy quang học AI 24fps -> 60fps/120fps anime
    ├── Real-ESRGAN/                       # [Stage 2] Siêu phân giải anime 4K (realesr-animevideov3 / anime_6B)
    ├── BiRefNet/                          # [Stage 3] High-resolution segmentation chạy CUDA sắc nét cả trên cảnh anime tối
    ├── MatAnyone2/                        # [Stage 3] Temporal video matting truyền bộ nhớ giữ mượt viền tóc/áo ở 60fps
    ├── sam2/                              # [Stage 3] Meta SAM 2 rotoscoping & theo dõi mask nhân vật xuyên video
    ├── anime-segmentation/                # [Stage 3] Tách nhân vật anime nền sáng (`isnet_is`) cho tranh tĩnh NV
    ├── RobustVideoMatting/                # [Stage 3] Tách nền video tốc độ cao cho footage người thật / cosplay
    ├── Depth-Anything-V2/                 # [Stage 3] Tạo Z-depth map cho DepthFlow & AE Camera Lens Blur
    ├── Video-Depth-Anything/              # [Stage 3] Temporal-consistent video Z-depth khử nhấp nháy trên camera pan dài
    ├── DepthFlow/                         # [Stage 3] Camera 2.5D depth-parallax cho ảnh minh họa / anime CG tĩnh
    ├── talking-head-anime-3-demo/         # [Stage 3] Chớp mắt, xoay đầu & biểu cảm cho chân dung anime 2D tĩnh
    ├── LivePortrait/                      # [Stage 3] Retarget biểu cảm & chuyển động khuôn mặt độ chính xác cao
    ├── reanimate/                         # [Stage 3] Đồ họa vector / SVG / huy hiệu chuyển động lập trình
    ├── vocaloid-style-mv-pipeline/        # [Stage 4] Pipeline dựng MV lyric phong cách Vocaloid sync beat
    ├── JIZURA/                            # [Stage 4] Engine hiệu ứng kinetic typography Nhật / Anime
    ├── PyonFX/                            # [Stage 4] Hiệu ứng lyric/karaoke ASS cấp độ âm tiết & hạt vector
    └── remotion-skills/                   # [Stage 4] Bộ AI Skills tham chiếu cho video-as-code & motion design
```

---

## 🧠 Bộ 6 AI Skills Trong `skills/`

1. **[`skills/ae-extreme-vfx-arsenal/SKILL.md`](skills/ae-extreme-vfx-arsenal/SKILL.md)** — Kỹ xảo AE-exclusive: Dual-Pass `CC Cylinder` kẹp AI Roto (kèm `Linear Wipe` mở vòng từ từ), CUDA Z-Depth `Camera Lens Blur` & `Displacement Map` (luật Precomp `1920×1080`), `ADBE Echo` trên Roto, `CC Mr. Mercury` + mask tránh mặt, `CC Glass`, Live FFT `ADBE AudSpect`, Hybrid Classic 3D + Cinema 4D, Gaze-Match Vertical Tilt-Up, luật Hold-Time `1.0–1.14s` và bảng tra cứu thuộc tính chuẩn hóa `0..1` + bẫy ES3 AE 2026.
2. **[`skills/ai-roto-depth-pipeline/SKILL.md`](skills/ai-roto-depth-pipeline/SKILL.md)** — Quy trình AI Roto (`BiRefNet CUDA` / `rembg` + Dark-Scene Pre-Lift + Alpha QA `roto_qa.json`), nâng cấp lên `MatAnyone 2` & `Video-Depth-Anything` cho shot dài 60fps, xử lý Dead Frame trước RIFE và đồng bộ Time Remap 1:1 vào After Effects.
3. **[`skills/reverse-amv-style/SKILL.md`](skills/reverse-amv-style/SKILL.md)** — Quy trình 5 pha mổ xẻ video mẫu (`ref.mp4`) cùng `scripts/reverse_amv_analyzer.py`: chuẩn hóa lệch audio toàn bài, bóc 7 tầng DNA phong cách, soi strip chuyển cảnh `±2f` và đối chiếu bằng SBS song song.
4. **[`skills/amv-motion-director/SKILL.md`](skills/amv-motion-director/SKILL.md)** — Đạo diễn sáng tạo AMV/NV, nhịp *"Mượt rồi giật đồng hướng"*, luật Hold-Time, typography biên tập cao cấp và 6 cổng QA bắt buộc.
5. **[`skills/ae-peak-flow-pipeline/SKILL.md`](skills/ae-peak-flow-pipeline/SKILL.md)** — Kiến trúc AE 2026 16-bit, bảng `matchName` kiểm chứng, Shot-Locked Peak-At-Cut Speed Graphs + 3-frame overscan `240°` MB, Alpha Track Matte Zoom-Through Portal, 3-Tier HDR Deep Glow, OLED-Black Letterbox và các bẫy ExtendScript cần tránh.
6. **[`skills/ae-mcp-windows-setup/SKILL.md`](skills/ae-mcp-windows-setup/SKILL.md)** — Hướng dẫn cài đặt & xử lý sự cố AE 2026 MCP trên Windows (`npm.cmd`, `Pref_SCRIPTING_FILE_NETWORK_SECURITY`, `aerender.exe -mfr ON 100`).

---

## 🚀 Cài Đặt & Sử Dụng Nhanh (Quickstart)

```powershell
# 1. Clone studio kèm trọn bộ 25 công cụ submodule
git clone --recursive https://github.com/VietHungDev07/AetherFlow-AMV.git C:\DevLock\Sources\AetherFlow-AMV
cd C:\DevLock\Sources\AetherFlow-AMV

# 2. Cài Python dependencies & kiểm tra môi trường GPU/CUDA/AE
pip install -r requirements.txt
python scripts/check_env.py

# 3. Build Adobe After Effects 2026 MCP Server (dùng npm.cmd trên Windows)
cd tools\aftereffects-mcp-imt
npm.cmd install
npm.cmd run build
```

Sau đó bật **Edit → Preferences → Scripting & Expressions → Allow Scripts to Write Files and Access Network** trong After Effects 2026 và copy [`config/mcp_config.example.json`](config/mcp_config.example.json) vào cấu hình MCP của AI Agent.

### Các Lệnh CLI Chính Trong `scripts/`

```powershell
# Phân tích BPM, Sub-Bass Drops, Snares, vùng năng lượng & xuất script đặt Marker AE 2026
python scripts/beat_blueprint.py --audio path\to\song.mp3 --out-dir .\audio_analysis

# Reverse-engineer video mẫu ra blueprint JSON + sheet 0.25s + strip chuyển cảnh ±2 frames
python scripts/reverse_amv_analyzer.py --ref path\to\style_ref.mp4 --audio path\to\song.mp3 --out-dir .\reverse_analysis

# Quét single-take sạch chống flash + đo letterbox bar + xuất JSON & contact sheet
python scripts/scan_shots.py --input path\to\raw_clip.mp4 --out-dir .\scans --fps 5

# Tách AI Roto nhân vật anime (RGBA PNG) & xuất bản đồ độ sâu CUDA Z-Depth (1920x1080)
python scripts/ai_roto_depth.py roto --input raw_clip.mp4 --start 48.05 --end 48.76 --scale 138 --out-dir .\assets\roto_hero
python scripts/ai_roto_depth.py depth --input raw_clip.mp4 --start 48.05 --end 48.76 --scale 138 --out-dir .\assets\depth_hero

# Kiểm định master sau render AE: khóa audio +0.00ms, quét lỗi hình ảnh & dựng SBS 60fps
python scripts/audit_and_sbs.py --master render.mp4 --audio song.mp3 --ref style_ref.mp4 --out-dir .\audit
```

---

## 🙏 Credits & Original Upstream Repositories

**AetherFlow-AMV** trân trọng ghi nhận toàn bộ tác giả và kho mã nguồn gốc của 25 công cụ tích hợp trong `tools/`. Mọi công cụ giữ nguyên bản quyền và giấy phép mã nguồn mở gốc của tác giả tương ứng:

| # | Thư mục trong `tools/` | Repo Gốc (Original Upstream) | Tác giả / Tổ chức | Ghi chú tích hợp |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `aftereffects-mcp-imt` | https://github.com/Immersive-Media-Technologies/aftereffects-mcp-imt | Immersive Media Technologies | Direct submodule (`v1.1.1`) |
| 2 | `demucs` | https://github.com/facebookresearch/demucs | Meta Research (Alexandre Défossez et al.) | Direct submodule |
| 3 | `beat_this` | https://github.com/CPJKU/beat_this | CPJKU (JKU Linz) | Direct submodule |
| 4 | `all-in-one` | https://github.com/mir-aidj/all-in-one | Taejun Kim (`mir-aidj`) | Direct submodule (MIT) |
| 5 | `whisperX` | https://github.com/m-bain/whisperX | Max Bain | Direct submodule |
| 6 | `Ultimate-AMV` | https://github.com/ElishaPervez/Ultimate-AMV | Elisha Pervez (`ElishaPervez`) | Direct submodule (Dead Frame Remover, Smart Cut, ProRes, `audio-separator`) |
| 7 | `TransNetV2` | https://github.com/soCzech/TransNetV2 | Tomáš Souček (`soCzech`) | Direct submodule (MIT) |
| 8 | `PySceneDetect` | https://github.com/Breakthrough/PySceneDetect | Brandon Castellano (Breakthrough) | Direct submodule |
| 9 | `Practical-RIFE` | https://github.com/hzwer/Practical-RIFE | Zhewei Huang / Megvii Research | Direct submodule |
| 10 | `Real-ESRGAN` | https://github.com/xinntao/Real-ESRGAN | Xintao Wang et al. | Direct submodule |
| 11 | `BiRefNet` | https://github.com/ZhengPeng7/BiRefNet | Zheng Peng (`ZhengPeng7`) | Direct submodule (MIT) |
| 12 | `MatAnyone2` | https://github.com/pq-yang/MatAnyone2 | Peiqing Yang et al. | Direct submodule |
| 13 | `sam2` | https://github.com/facebookresearch/sam2 | Meta FAIR | Direct submodule |
| 14 | `anime-segmentation` | https://github.com/SkyTNT/anime-segmentation | SkyTNT | Direct submodule |
| 15 | `RobustVideoMatting` | https://github.com/PeterL1n/RobustVideoMatting | Shanchuan Lin et al. | Direct submodule |
| 16 | `Depth-Anything-V2` | https://github.com/DepthAnything/Depth-Anything-V2 | Depth Anything Team (HKU / TikTok) | Direct submodule |
| 17 | `Video-Depth-Anything` | https://github.com/DepthAnything/Video-Depth-Anything | Depth Anything Team | Direct submodule (Apache-2.0) |
| 18 | `DepthFlow` | https://github.com/BrokenSource/DepthFlow | BrokenSource | Via fork [`VietHungDev07/DepthFlow`](https://github.com/VietHungDev07/DepthFlow) |
| 19 | `talking-head-anime-3-demo` | https://github.com/pkhungurn/talking-head-anime-3-demo | Pramook Khungurn | Via fork [`VietHungDev07/talking-head-anime-3-demo`](https://github.com/VietHungDev07/talking-head-anime-3-demo) |
| 20 | `LivePortrait` | https://github.com/KwaiVGI/LivePortrait | Kuaishou Technology (KwaiVGI) | Direct submodule |
| 21 | `reanimate` | https://github.com/NiazMorshed2007/reanimate | Niaz Morshed | Via fork [`VietHungDev07/reanimate`](https://github.com/VietHungDev07/reanimate) |
| 22 | `vocaloid-style-mv-pipeline` | https://github.com/EGSECDA/vocaloid-style-mv-pipeline | EGSECDA | Via fork [`VietHungDev07/vocaloid-style-mv-pipeline`](https://github.com/VietHungDev07/vocaloid-style-mv-pipeline) |
| 23 | `JIZURA` | https://github.com/852wa/JIZURA | 852wa | Via fork [`VietHungDev07/JIZURA`](https://github.com/VietHungDev07/JIZURA) |
| 24 | `PyonFX` | https://github.com/CoffeeStraw/PyonFX | CoffeeStraw | Direct submodule (`v0.11.0`) |
| 25 | `remotion-skills` | https://github.com/remotion-dev/skills | Remotion | Direct submodule |

*(Tham khảo bổ sung không clone submodule trên Windows do chứa ký tự `:` trong đường dẫn macOS: [`imMamdouhaboammar/motion-graphics-skills`](https://github.com/imMamdouhaboammar/motion-graphics-skills). Standalone Vulkan anime 60fps CLI không cần CUDA: [`nihui/rife-ncnn-vulkan`](https://github.com/nihui/rife-ncnn-vulkan).)*

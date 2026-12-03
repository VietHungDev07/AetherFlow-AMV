# ⚡ AetherFlow-AMV v2.0

**AI-Powered Full-Stack AMV / NV Motion & Extreme After Effects 2026 VFX Studio**  
*Native Adobe After Effects 2026 MCP + Extreme AE-Only VFX Arsenal (Dual-Pass CC Cylinder + BiRefNet AI Roto + CUDA Z-Depth DOF + Hybrid Classic 3D/Cinema 4D) + Peak-At-Cut Flow + Turnkey Python AI Pipeline + 25 SOTA Open-Source Tools + 6 Battle-Tested AI Skills*

---

## 🎬 Video Showcases (1080p 60fps 16-bit — Built with AetherFlow-AMV + AE 2026 MCP)

### 1. Star Guardian 2022 — Peak-At-Cut Flow & Alpha Track Matte Portal
- **Specs:** `1920×1080` · `60 fps` · `16-bit bpc` · `23.88s` · `+0.00 ms` FFT Audio Lock
- **Highlights:** Shot-Locked Peak-At-Cut Exponential Speed Graphs (`240°` Motion Blur + 3-frame overscan), Alpha Track Matte Zoom-Through Letter Portal (`PRE_SO_GOOD_Portal`), Glass-Prism Diagonal Split Masks, Bokeh Rack-Focus Crossfade, 3-Tier Anti-Clip HDR Deep Glow, OLED-Black Letterbox Layering.

https://github.com/user-attachments/assets/68c66eb3-bc2c-41c3-880d-ddf546d6bd04

### 2. GROTESQQQUE — AE 2026 Extreme VFX Arsenal
- **Specs:** `1920×1080` · `60 fps` · `16-bit bpc` · `18.38s` · `52 Main Layers` · `0 Expression / TimeRemap Errors`
- **Highlights:** **BiRefNet AI Anime Roto** (with Dark-Scene CLAHE/Gamma pre-lift) sandwiched inside **Dual Split-Pass `CC Cylinder`** (`Render=Inside` behind character + `Render=Outside` in front with gradual `Linear Wipe` 360° wrap-on reveal), **RTX 3050 CUDA `Depth-Anything-V2`** driving Hexagonal `ADBE Camera Lens Blur` DOF rack-focus & `Displacement Map` 2.5D parallax, `ADBE Echo` Sakuga Phantom Trails on Roto, Zero-G `CC Mr. Mercury` droplets + `CC Glass` refraction, Live FFT `ADBE AudSpect`, Anamorphic Eye Flares + Rising Fire Embers (`CC Particle World`), Gaze-Match Vertical Tilt-Up, and Hybrid `ADBE Calder` (Classic 3D) + `ADBE Ernst` (Cinema 4D Extruded Bevel) 3D Outro.

https://github.com/user-attachments/assets/3d6be5db-82d2-4c68-8c4f-c07a2955447c

---

## 🎯 Mục Đích & Điểm Khác Biệt (v2.0)

`aftereffects-mcp-imt` là cầu nối điều khiển After Effects, còn **AetherFlow-AMV v2.0** là **"bộ não đạo diễn + pipeline AI GPU + thư viện kỹ xảo AE-exclusive"** giải quyết trọn vẹn các bài toán thực chiến mà MCP thuần không tự có:
- **AI Anime Roto & CUDA Z-Depth chạy ngay lập tức (`scripts/ai_roto_depth.py`)**: Giải quyết triệt để lỗi sập alpha (`0%`) của `isnet-anime` trên cảnh anime tối bằng **`BiRefNet` + Dark-Scene CLAHE/Gamma Pre-Lift** (tách riêng nhánh segmentation, giữ nguyên 100% màu RGB gốc) + **`Depth-Anything-V2` CUDA** khóa dải phân vị `p2..p98` toàn shot & lọc mượt EMA chống nhấp nháy!
- **Thư viện ExtendScript ES3 27 hàm thực chiến (`ae-scripts/aetherflow_helpers.jsx` v2.0)**: Từ **Peak-At-Cut Flow** (`build1DFlow`, `buildWhipPan`, `setCleanTimeRemap`) tới **Extreme AE-Only VFX** (`addCylinderPass`, `buildDepth1080Precomp`, `addRotoEchoLayer`, `addPolarAudioSpectrum`, `addZeroGMercury`, `addParticleWorldClean`, `addSafeMangaImpact`, `addGlassRefraction`, `addWhipZoomTransition`, `addKatanaSlash`, `safeAddEffects`, `setNormalizedProp`, `parentBeforeRotate`).
- **Bộ 6 AI Skills đúc kết từ dự án thật (`skills/`)**: Chống toàn bộ bẫy AE 2026 (`0..1` normalized properties, `addProperty()` reference invalidation, `-90°` parenting shear, `CC Ball Action` dot-grid, `CC Particle World` 6 guides & width-normalized Y, luật Hold-Time `1.0–1.14s`).

---

## 🏗️ Kiến Trúc Pipeline 6 Tầng (End-to-End Flow)

```mermaid
flowchart TD
    A["Stage 1: Audio, Beats & Energy (beat_blueprint.py + demucs + beat_this + all-in-one + whisperX)"] --> B["Stage 2: Pre-Edit, Dead-Frame Clean, 60fps & 4K (Ultimate-AMV + scan_shots.py + TransNetV2 + PySceneDetect + Practical-RIFE + Real-ESRGAN)"]
    B --> C["Stage 3: Dark-Proof AI Roto & Temporal Depth (ai_roto_depth.py + BiRefNet + MatAnyone2 + Video-Depth-Anything + Depth-Anything-V2 + sam2)"]
    C --> D["Stage 4: 2.5D/2D/3D Assets & Kinetic Lyrics (DepthFlow + talking-head-anime-3 + LivePortrait + reanimate + JIZURA + PyonFX + vocaloid-mv)"]
    D --> E["Stage 5: AE 2026 Extreme VFX Master Rig (aftereffects-mcp-imt + aetherflow_helpers.jsx v2.0 + Dual CC Cylinder + CUDA DOF + Hybrid C4D/Classic 3D)"]
    E --> F["Stage 6: Render, Defect Scan & +0.00ms SBS QA (aerender MFR + audit_and_sbs.py + Blackout/Clip/Freeze Gate + 0.25s Audit Sheets)"]
```

---

## 📂 Cấu Trúc Thư Mục & Vai Trò Từng Thành Phần

```text
AetherFlow-AMV/
├── README.md                              # Tài liệu tổng quan v2.0, Showcases, 25 công cụ & Credits
├── requirements.txt                       # Python dependencies (core + optional SOTA CUDA backends)
├── .gitmodules                            # Khai báo toàn bộ 25 submodule công cụ
├── config/
│   └── mcp_config.example.json            # Mẫu cấu hình MCP nối After Effects 2026 cho AI Agent
├── skills/                                # 🧠 Bộ 6 AI Skills thực chiến đúc kết từ Star Guardian & GROTESQQQUE
│   ├── ae-extreme-vfx-arsenal/SKILL.md    # [NEW v2.0] Dual CC Cylinder + Roto, CUDA DOF, Hybrid C4D, Hold-Time & Bảng bẫy AE 2026 0..1
│   ├── ai-roto-depth-pipeline/SKILL.md    # [NEW v2.0] BiRefNet CUDA + Dark Pre-Lift + MatAnyone 2 + Depth-Anything-V2 + Alpha QA
│   ├── reverse-amv-style/SKILL.md         # Reverse-engineering video mẫu từng frame (nhịp cắt, optical flow, flash, letterbox, lyric)
│   ├── amv-motion-director/SKILL.md       # Đạo diễn sáng tạo AMV/NV, nhịp điệu, Hold-Time, chống VFX sến & 6 cổng QA
│   ├── ae-peak-flow-pipeline/SKILL.md     # Kỹ thuật AE 2026 16-bit, Peak-At-Cut Flow, Track Matte & 7 nhóm bẫy ExtendScript
│   └── ae-mcp-windows-setup/SKILL.md      # Cài đặt & xử lý sự cố AE 2026 MCP trên Windows
├── ae-scripts/
│   └── aetherflow_helpers.jsx             # [v2.0] Thư viện ExtendScript ES3 gồm 27 hàm (Peak-At-Cut + Extreme VFX + Integrity Audit)
├── scripts/                               # ⚙️ 6 Turnkey Python CLI Engines (chạy ngay trên Windows/CUDA, không cần build C++)
│   ├── check_env.py                       # [NEW v2.0] Studio Doctor kiểm tra Python, CUDA GPU, FFmpeg/NVENC, AE 2026 Prefs & MCP
│   ├── ai_roto_depth.py                   # [NEW v2.0] Unified AI Roto (BiRefNet CUDA/rembg + Dark Pre-Lift + QA) & CUDA Z-Depth 1080p
│   ├── beat_blueprint.py                  # [NEW v2.0] Phân tích BPM, Beats, Sub-Bass Drops (SOS DSP), Snares, Energy Zones + AE Markers JSX
│   ├── reverse_amv_analyzer.py            # [v2.0] Phân tích pháp y video mẫu (Full-song FFT sync, pad+trim fix, Hybrid HSV+L1 SBD, ±2f strip)
│   ├── scan_shots.py                      # [v2.0] Quét single-take flash-immune (HSV+L1 / TransNetV2) + đo letterbox + xuất JSON
│   └── audit_and_sbs.py                   # [v2.0] Kiểm định ffprobe, khóa +0.00ms (-itsoffset fallback), quét blackout/clip/freeze & SBS 60fps
└── tools/                                 # 🛠️ Trọn bộ 25 công cụ nguồn mở SOTA (git submodules)
    ├── aftereffects-mcp-imt/              # [Stage 5] MCP điều khiển trực tiếp Adobe After Effects 2026
    ├── BiRefNet/                          # [Stage 3 · NEW] SOTA High-Res Segmentation chạy CUDA mượt trên anime tối
    ├── MatAnyone2/                        # [Stage 3 · NEW] CVPR Highlight Temporal Video Matting (không nhấp nháy tóc/áo 60fps)
    ├── Video-Depth-Anything/              # [Stage 3 · NEW] CVPR 2025 Highlight Temporal-Consistent Video Z-Depth
    ├── Ultimate-AMV/                      # [Stage 2 · NEW] Windows Pre-Edit Suite: Dead Frame Remover (khử lặp 2s/3s anime), Smart Cut lossless, NVDEC Scene Splitter, ProRes & audio-separator
    ├── TransNetV2/                        # [Stage 2 · NEW] Neural SOTA Shot Boundary Detection cho anime cắt nhanh & flash
    ├── all-in-one/                        # [Stage 1 · NEW] Nhận diện BPM + Beat + Downbeat + cấu trúc bài hát (intro/verse/chorus)
    ├── demucs/                            # [Stage 1] Tách stem Vocal / Drums / Bass / Other
    ├── beat_this/                         # [Stage 1] Nhận diện beat & downbeat tự động bằng neural network
    ├── whisperX/                          # [Stage 1] Khớp mốc thời gian lời bài hát chính xác tới từng chữ (ms)
    ├── PySceneDetect/                     # [Stage 2] Tự động tách cảnh không dính cut ẩn
    ├── Practical-RIFE/                    # [Stage 2] Nội suy quang học AI 24fps -> 60fps/120fps anime
    ├── Real-ESRGAN/                       # [Stage 2] Nâng nét anime 4K (realesr-animevideov3 / anime_6B)
    ├── sam2/                              # [Stage 3] Meta SAM 2 rotoscoping & theo dõi mask nhân vật theo video
    ├── anime-segmentation/                # [Stage 3] Tách nhân vật anime nền sáng (`isnet_is`) cho ảnh tĩnh NV
    ├── RobustVideoMatting/                # [Stage 3] Tách nền video tốc độ cao cho footage người thật / cosplay
    ├── Depth-Anything-V2/                 # [Stage 3] Tạo Z-depth map cho DepthFlow & AE Camera Lens Blur
    ├── DepthFlow/                         # [Stage 3] Camera 2.5D depth-parallax cho tranh tĩnh / anime CG
    ├── talking-head-anime-3-demo/         # [Stage 3] Tạo chớp mắt, xoay đầu & biểu cảm cho chân dung anime 2D
    ├── LivePortrait/                      # [Stage 3] Retarget biểu cảm & chuyển động khuôn mặt độ chính xác cao
    ├── reanimate/                         # [Stage 3] Đồ họa vector / SVG / huy hiệu chuyển động lập trình
    ├── vocaloid-style-mv-pipeline/        # [Stage 4] Pipeline dựng MV lyric phong cách Vocaloid sync beat
    ├── JIZURA/                            # [Stage 4] Engine hiệu ứng kinetic typography Nhật / Anime
    ├── PyonFX/                            # [Stage 4] Hiệu ứng lyric/karaoke ASS cấp độ âm tiết & hạt vector
    └── remotion-skills/                   # [Stage 4] Bộ AI Skills tham chiếu cho video-as-code & motion design
```

---

## 🧠 Bộ 6 AI Skills Thực Chiến Trong `skills/`

1. **[`skills/ae-extreme-vfx-arsenal/SKILL.md`](skills/ae-extreme-vfx-arsenal/SKILL.md)** *(NEW v2.0)* — Kho kỹ xảo AE-exclusive: **Dual-Pass `CC Cylinder` kẹp AI Roto** (kèm `Linear Wipe` mở vòng từ từ), **CUDA Z-Depth `Camera Lens Blur` Hexagonal DOF** (luật Precomp `1920×1080`), `ADBE Echo` trên Roto, `CC Mr. Mercury` + mask tránh mặt, `CC Glass`, Live FFT `ADBE AudSpect`, **Hybrid Classic 3D (`ADBE Calder`) + Cinema 4D (`ADBE Ernst`)**, Gaze-Match Vertical Tilt-Up, luật **Hold-Time `1.0–1.14s`**, chống VFX sến, và **Bảng tra cứu đầy đủ toàn bộ thuộc tính chuẩn hóa `0..1` & bẫy ES3 AE 2026**.
2. **[`skills/ai-roto-depth-pipeline/SKILL.md`](skills/ai-roto-depth-pipeline/SKILL.md)** *(NEW v2.0)* — Quy trình tách nền anime tối (`BiRefNet CUDA` / `rembg` + CLAHE/Gamma Pre-Lift + Alpha Coverage QA `roto_qa.json`), nâng cấp lên **`MatAnyone 2`** & **`Video-Depth-Anything`** cho shot dài 60fps, và cách đồng bộ Time Remap 1:1 vào After Effects.
3. **[`skills/reverse-amv-style/SKILL.md`](skills/reverse-amv-style/SKILL.md)** — Quy trình 5 pha mổ xẻ video mẫu (`ref.mp4`) cùng `scripts/reverse_amv_analyzer.py` (Full-song FFT sync, 7 tầng DNA phong cách, strip chuyển cảnh `±2f`, SBS kiểm chứng).
4. **[`skills/amv-motion-director/SKILL.md`](skills/amv-motion-director/SKILL.md)** *(Upgraded v2.0)* — Đạo diễn sáng tạo AMV/NV, nhịp *"Mượt rồi giật đồng hướng"*, luật Hold-Time, typography biên tập cao cấp, và **6 cổng kiểm định QA bắt buộc** (bổ sung cổng quét blackout/clip/freeze).
5. **[`skills/ae-peak-flow-pipeline/SKILL.md`](skills/ae-peak-flow-pipeline/SKILL.md)** *(Upgraded v2.0)* — Kiến trúc AE 2026 16-bit, bảng `matchName` kiểm chứng, **Peak-At-Cut Speed Graphs + 3-frame overscan `240°` MB**, Track Matte Zoom-Through Portal, 3-Tier HDR Deep Glow, OLED-Black Letterbox, và **7 nhóm bẫy ExtendScript** thực chiến.
6. **[`skills/ae-mcp-windows-setup/SKILL.md`](skills/ae-mcp-windows-setup/SKILL.md)** — Cài đặt & xử lý sự cố AE 2026 MCP trên Windows (`npm.cmd`, `Pref_SCRIPTING_FILE_NETWORK_SECURITY`, `aerender.exe -mfr ON 100`).

---

## 🚀 Hướng Dẫn Cài Đặt & Chạy Nhanh (Quickstart v2.0)

```powershell
# 1. Clone toàn bộ studio kèm trọn bộ 25 công cụ submodule (đã tinh gọn bỏ WickedEngine 700MB+)
git clone --recursive https://github.com/VietHungDev07/AetherFlow-AMV.git C:\DevLock\Sources\AetherFlow-AMV
cd C:\DevLock\Sources\AetherFlow-AMV

# 2. Cài Python dependencies & chạy Studio Doctor kiểm tra GPU/CUDA/AE
pip install -r requirements.txt
python scripts/check_env.py

# 3. Build Adobe After Effects 2026 MCP Server (dùng npm.cmd trên Windows)
cd tools\aftereffects-mcp-imt
npm.cmd install
npm.cmd run build
```

### Các Lệnh Sản Xuất Thực Chiến Trong `scripts/`

```powershell
# 1. Phân tích BPM, Sub-Bass Drops, Snares, Energy Zones & xuất script đặt Marker AE 2026
python scripts/beat_blueprint.py --audio path\to\song.mp3 --out-dir .\audio_analysis

# 2. Reverse-engineer video mẫu (hỗ trợ cắt ở bất kỳ đoạn nào trong bài hát!)
python scripts/reverse_amv_analyzer.py --ref path\to\style_ref.mp4 --audio path\to\song.mp3 --out-dir .\reverse_analysis

# 3. Quét cắt cảnh sạch flash-immune + đo letterbox bar + xuất JSON + contact sheet
python scripts/scan_shots.py --input path\to\raw_clip.mp4 --out-dir .\scans --fps 5

# 4. Tách AI Roto nhân vật anime (chống sập alpha cảnh tối!) & xuất CUDA Z-Depth 1080p chống flicker
python scripts/ai_roto_depth.py roto --input raw_clip.mp4 --start 48.05 --end 48.76 --scale 138 --out-dir .\assets\roto_hero
python scripts/ai_roto_depth.py depth --input raw_clip.mp4 --start 48.05 --end 48.76 --scale 138 --out-dir .\assets\depth_hero

# 5. Kiểm định master sau render AE: khóa +0.00ms, quét blackout/clip/freeze & dựng SBS 60fps
python scripts/audit_and_sbs.py --master render.mp4 --audio song.mp3 --ref style_ref.mp4 --out-dir .\audit
```

---

## 🙏 Credits & Original Upstream Repositories

**AetherFlow-AMV** trân trọng ghi nhận toàn bộ tác giả và kho mã nguồn gốc của 25 công cụ tích hợp trong `tools/`. Mọi công cụ giữ nguyên bản quyền và giấy phép mã nguồn mở gốc của tác giả tương ứng:

| # | Thư mục trong `tools/` | Repo Gốc (Original Upstream) | Tác giả / Tổ chức | Ghi chú tích hợp |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `aftereffects-mcp-imt` | https://github.com/Immersive-Media-Technologies/aftereffects-mcp-imt | Immersive Media Technologies | Direct submodule (`v1.1.1`) |
| 2 | `BiRefNet` | https://github.com/ZhengPeng7/BiRefNet | Zheng Peng (`ZhengPeng7`) | Direct submodule (**NEW v2.0**, MIT) |
| 3 | `MatAnyone2` | https://github.com/pq-yang/MatAnyone2 | Peiqing Yang et al. (CVPR Highlight) | Direct submodule (**NEW v2.0**) |
| 4 | `Video-Depth-Anything` | https://github.com/DepthAnything/Video-Depth-Anything | Depth Anything Team (CVPR 2025 Highlight) | Direct submodule (**NEW v2.0**, Apache-2.0) |
| 5 | `TransNetV2` | https://github.com/soCzech/TransNetV2 | Tomáš Souček (`soCzech`) | Direct submodule (**NEW v2.0**, MIT) |
| 6 | `all-in-one` | https://github.com/mir-aidj/all-in-one | Taejun Kim (`mir-aidj`) | Direct submodule (**NEW v2.0**, MIT) |
| 7 | `demucs` | https://github.com/facebookresearch/demucs | Meta Research (Alexandre Défossez et al.) | Direct submodule |
| 8 | `beat_this` | https://github.com/CPJKU/beat_this | CPJKU (JKU Linz) | Direct submodule |
| 9 | `whisperX` | https://github.com/m-bain/whisperX | Max Bain | Direct submodule |
| 10 | `PySceneDetect` | https://github.com/Breakthrough/PySceneDetect | Brandon Castellano (Breakthrough) | Direct submodule |
| 11 | `Practical-RIFE` | https://github.com/hzwer/Practical-RIFE | Zhewei Huang / Megvii Research | Direct submodule |
| 12 | `Real-ESRGAN` | https://github.com/xinntao/Real-ESRGAN | Xintao Wang et al. | Direct submodule |
| 13 | `sam2` | https://github.com/facebookresearch/sam2 | Meta FAIR | Direct submodule |
| 14 | `anime-segmentation` | https://github.com/SkyTNT/anime-segmentation | SkyTNT | Direct submodule |
| 15 | `RobustVideoMatting` | https://github.com/PeterL1n/RobustVideoMatting | Shanchuan Lin et al. | Direct submodule |
| 16 | `Depth-Anything-V2` | https://github.com/DepthAnything/Depth-Anything-V2 | Depth Anything Team (HKU / TikTok) | Direct submodule |
| 17 | `DepthFlow` | https://github.com/BrokenSource/DepthFlow | BrokenSource | Via fork [`VietHungDev07/DepthFlow`](https://github.com/VietHungDev07/DepthFlow) |
| 18 | `talking-head-anime-3-demo` | https://github.com/pkhungurn/talking-head-anime-3-demo | Pramook Khungurn | Via fork [`VietHungDev07/talking-head-anime-3-demo`](https://github.com/VietHungDev07/talking-head-anime-3-demo) |
| 19 | `LivePortrait` | https://github.com/KwaiVGI/LivePortrait | Kuaishou Technology (KwaiVGI) | Direct submodule |
| 20 | `reanimate` | https://github.com/NiazMorshed2007/reanimate | Niaz Morshed | Via fork [`VietHungDev07/reanimate`](https://github.com/VietHungDev07/reanimate) |
| 21 | `Ultimate-AMV` | https://github.com/ElishaPervez/Ultimate-AMV | Elisha Pervez (`ElishaPervez`) | Direct submodule (**NEW v2.0** — Pre-Edit GUI + Python CLI: Dead Frame Remover, Smart Cut, ProRes, `audio-separator`) |
| 22 | `vocaloid-style-mv-pipeline` | https://github.com/EGSECDA/vocaloid-style-mv-pipeline | EGSECDA | Via fork [`VietHungDev07/vocaloid-style-mv-pipeline`](https://github.com/VietHungDev07/vocaloid-style-mv-pipeline) |
| 23 | `JIZURA` | https://github.com/852wa/JIZURA | 852wa | Via fork [`VietHungDev07/JIZURA`](https://github.com/VietHungDev07/JIZURA) |
| 24 | `PyonFX` | https://github.com/CoffeeStraw/PyonFX | CoffeeStraw | Direct submodule (`v0.11.0`) |
| 25 | `remotion-skills` | https://github.com/remotion-dev/skills | Remotion | Direct submodule |

*(Tham khảo bổ sung không clone submodule trên Windows do chứa ký tự `:` trong đường dẫn macOS: [`imMamdouhaboammar/motion-graphics-skills`](https://github.com/imMamdouhaboammar/motion-graphics-skills). Standalone Vulkan anime 60fps CLI không cần CUDA: [`nihui/rife-ncnn-vulkan`](https://github.com/nihui/rife-ncnn-vulkan).)*

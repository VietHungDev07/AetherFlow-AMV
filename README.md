# ⚡ AetherFlow-AMV

**AI-Powered AMV / NV Motion VFX & Lyric Production Studio**  
*Native Adobe After Effects 2026 MCP + Peak-At-Cut Flow Pipeline + 2.5D Parallax + 2D Anime Animation + Kinetic Typography + Optical Flow + Battle-Tested AI Skills*

---

## 🎯 Mục Đích & Tầm Nhìn

**AetherFlow-AMV** là một bộ studio mã nguồn mở hoàn chỉnh cho phép **AI Agent (Antigravity, Claude Code, Cursor)** hoặc editor con người dựng trọn gói **AMV (Anime Music Video)** và **NV (Novel Video / Kinetic Illustration MV)** chuẩn **1080p/4K 60fps 16-bit** — đi từ nhạc gốc + raw anime/tranh tĩnh đến file project **Adobe After Effects 2026 (`.aep`)** chỉnh sửa tự do, render mượt không khựng và khóa đồng bộ âm thanh **`+0.00 ms`**.

Thay vì dùng các script cắt ghép thô rời rạc, toàn bộ repo tổ chức theo kiến trúc **6 tầng sản xuất chuyên nghiệp** kèm bộ **AI Skills thực chiến** đã được kiểm chứng từng frame qua thực tế sản xuất.

---

## 🏗️ Kiến Trúc Pipeline 6 Tầng (End-to-End Flow)

```mermaid
flowchart LR
    A["Stage 1: Audio & Stem Sync<br/>demucs + FFT Sync"] --> B["Stage 2: Shot Curation & 60fps<br/>PySceneDetect + Practical-RIFE"]
    B --> C["Stage 3: NV / 2.5D / 3D VFX<br/>DepthFlow + TalkingHead3 + WickedEngine + reanimate"]
    C --> D["Stage 4: Kinetic Lyric Engines<br/>vocaloid-style-mv-pipeline + JIZURA"]
    D --> E["Stage 5: AE 2026 Master Rig<br/>aftereffects-mcp-imt + Peak-At-Cut Flow"]
    E --> F["Stage 6: QA & +0.00ms Gate<br/>aerender MFR + audit_and_sbs.py"]
```

---

## 📂 Cấu Trúc Thư Mục & Vai Trò Từng Thành Phần

```text
AetherFlow-AMV/
├── README.md                              # Tài liệu tổng quan kiến trúc & hướng dẫn chạy
├── .gitmodules                            # Khai báo 10 submodule tool cốt lõi
├── config/
│   └── mcp_config.example.json            # Mẫu cấu hình MCP nối After Effects 2026 cho Antigravity/AI
├── skills/                                # 🧠 Bộ AI Skills đúc kết từ thực chiến dựng AMV/NV
│   ├── amv-motion-director/SKILL.md       # Đạo diễn sáng tạo AMV/NV, nhịp điệu, typography & QA gate
│   ├── ae-peak-flow-pipeline/SKILL.md     # Kỹ thuật AE 2026 16-bit, Peak-At-Cut Flow, Track Matte & 5 bẫy ExtendScript
│   └── ae-mcp-windows-setup/SKILL.md      # Cài đặt & xử lý lỗi AE 2026 MCP trên Windows
├── ae-scripts/
│   └── aetherflow_helpers.jsx             # Thư viện ExtendScript ES3 tái sử dụng (Peak-At-Cut, Clean TimeRemap, Audit)
├── scripts/
│   ├── scan_shots.py                      # Quét điểm cắt chính xác từng frame + xuất contact sheet chọn cảnh sạch
│   └── audit_and_sbs.py                   # Kiểm định ffprobe, triệt tiêu AAC priming về +0.00ms, dựng SBS 60fps & sheet 0.25s
└── tools/                                 # 🛠️ Toàn bộ 10 công cụ nguồn mở (git submodules)
    ├── aftereffects-mcp-imt/              # Bridge MCP điều khiển trực tiếp Adobe After Effects 2026
    ├── vocaloid-style-mv-pipeline/        # Pipeline dựng MV lyric phong cách Vocaloid sync beat
    ├── JIZURA/                            # Engine hiệu ứng kinetic typography Nhật / Anime
    ├── DepthFlow/                         # Engine tạo chuyển động camera 2.5D depth-parallax cho tranh tĩnh
    ├── talking-head-anime-3-demo/         # Tạo chuyển động chớp mắt, xoay đầu, biểu cảm cho nhân vật 2D anime
    ├── reanimate/                         # Engine lập trình đồ họa vector / SVG / huy hiệu chuyển động
    ├── WickedEngine/                      # Real-time 3D Engine (shader, volumetric lighting, hạt 3D cho pass VFX)
    ├── Practical-RIFE/                    # Nội suy khung hình AI 24fps -> 60fps/120fps (Twixtor AI cho anime)
    ├── PySceneDetect/                     # Tự động tách cảnh chính xác tránh dính cut ẩn khi cắt AMV
    └── demucs/                            # Tách riêng stem Vocal / Drums / Bass để khóa lyric & beat drop
```

---

## 🛠️ Chi Tiết Từng Công Cụ Trong `tools/`

### 1. Tầng Tổng Hợp Master & Điều Khiển AI
| Tool | Mục đích & Ứng dụng trong AMV / NV Motion |
| :--- | :--- |
| **`tools/aftereffects-mcp-imt`** | **Trái tim của toàn studio.** Kết nối AI trực tiếp vào **Adobe After Effects 2026** qua MCP (`ae_do`, `ae_render_frame`, `ae_save_project`, `ae_comp_info`). Cho phép AI dựng project 16-bit thật, Speed Graph, Pixel Motion, Mask, Alpha Track Matte, 3-Tier HDR Glow và soi mắt trực tiếp từng frame trước khi render `aerender.exe`. |

### 2. Tầng Phân Tích Âm Thanh & Xử Lý Footage Nguồn
| Tool | Mục đích & Ứng dụng trong AMV / NV Motion |
| :--- | :--- |
| **`tools/demucs`** | Tách bản nhạc gốc thành 4 track độc lập (`vocals`, `drums`, `bass`, `other`). Giúp AI khóa **timeline lyric** chuẩn theo giọng hát và khóa **camera impact / flash** chuẩn theo tiếng trống/bass mà không bị nhiễu. |
| **`tools/PySceneDetect`** | Tự động phân đoạn anime gốc thành các take đơn (single-take) sạch hoàn toàn, tránh lỗi dính cut ẩn giữa chừng làm hỏng nội suy chuyển động. |
| **`tools/Practical-RIFE`** | Nội suy quang học (Optical Flow AI) chuyên dụng cho anime, nâng cảnh `24fps` lên `60fps` hoặc `120fps` siêu mượt cho các phân đoạn slow-motion cảm xúc hoặc kết hợp với AE `Pixel Motion`. |

### 3. Tầng Dựng NV (Novel Video), Tranh Tĩnh 2.5D & VFX 3D
| Tool | Mục đích & Ứng dụng trong AMV / NV Motion |
| :--- | :--- |
| **`tools/DepthFlow`** | Biến ảnh minh họa anime / CG tĩnh thành video có chiều sâu **2.5D Parallax** (dolly, zoom, orbital camera theo bản đồ độ sâu) — cực kỳ cần thiết cho NV Motion khi nguồn là tranh minh họa thay vì anime động. |
| **`tools/talking-head-anime-3-demo`** | Thổi hồn vào chân dung nhân vật anime 2D tĩnh (chớp mắt tự nhiên, xoay đầu nhẹ, biểu cảm mắt/miệng theo cảm xúc lời bài hát) rồi đưa thẳng vào AE compositing. |
| **`tools/reanimate`** | Tạo đồ họa vector / SVG lập trình chính xác (huy hiệu, vòng tròn ma thuật tối giản, đường hairline chuyển cảnh) có thể xuất nền trong suốt lồng vào AE. |
| **`tools/WickedEngine`** | Engine đồ họa 3D thời gian thực hiệu năng cao viết bằng C++ (hỗ trợ volumetric light, particle GPU, bloom HDR) dùng khi cần render các pass không gian/ánh sáng 3D thực thụ thay vì dùng hiệu ứng 3D giả. |

### 4. Tầng Kinetic Lyric & Typography
| Tool | Mục đích & Ứng dụng trong AMV / NV Motion |
| :--- | :--- |
| **`tools/vocaloid-style-mv-pipeline`** | Pipeline dựng MV lyric phong cách Vocaloid/JPOP với bố cục chữ động khớp từng âm tiết và beat nhạc. |
| **`tools/JIZURA`** | Thư viện & engine hiệu ứng kinetic typography chuyên cho thẩm mỹ anime/JP, bổ trợ ý tưởng chuyển động chữ bên cạnh native AE Text Animators. |

---

## 🧠 Bộ AI Skills Thực Chiến Trong `skills/`

Toàn bộ kinh nghiệm xương máu, công thức toán học và lỗi thực tế đã phát hiện + khắc phục trong quá trình dựng project AMV 60fps thực tế được đóng gói chuẩn định dạng `SKILL.md` để bất kỳ AI Agent nào đọc vào là làm chuẩn ngay từ lần đầu:

1. **[`skills/amv-motion-director/SKILL.md`](skills/amv-motion-director/SKILL.md)** — *Đạo diễn sáng tạo & chuẩn chất lượng:*
   - Luật thẩm mỹ cốt lõi: **Nói KHÔNG với quả cầu 3D giả, tam giác neon 2D thô, khung nền chữ oval đen**. Thay bằng **Glass-Prism / Rose-Mirror Diagonal Split Mask**, thanh veil mờ tuyến tính tinh tế, phân cấp font editorial (`SitkaDisplay` + `Bahnschrift-Bold` + `Arial-Black`).
   - Luật nhịp chuyển cảnh **"Mượt rồi giật đồng hướng"** và chuyển cảnh cảm xúc qua **Bokeh Rack-Focus Crossfade** kèm tông màu hoài niệm ấm nhẹ.
   - Quy trình 6 bước + **5 cổng kiểm định QA bắt buộc** (`ffprobe`, `+0.00 ms` audio sync, bù độ trễ reference SBS, audit zero-error, soi sheet `0.25s` & `0.10s`).
2. **[`skills/ae-peak-flow-pipeline/SKILL.md`](skills/ae-peak-flow-pipeline/SKILL.md)** — *Kỹ thuật After Effects 2026 MCP & Peak-At-Cut Flow:*
   - **Kiến trúc Camera mượt không khựng:** Giải thích vì sao S-curve `inSpd=0` + nhảy 1-frame trên cùng 1 layer làm Motion Blur `240°` bị bóng ngược, và công thức **14+ Adjustment Layer tách theo từng shot `[CAM]` + Speed Graph đạt đỉnh vận tốc ngay tại điểm cắt + 3-frame overscan** (đã xác minh đồ thị vận tốc đạt đỉnh `+247.8 %/s` xuyên điểm cắt, không overshoot).
   - **Bảng `matchName` đã kiểm chứng thực tế trên AE 26.0** cho 17 effect native GPU (bao gồm những điểm hay sai như `ADBE Stroke-0005` dùng thang `0..1`, `ADBE Rotate Z`, `ADBE Text Selector Smoothness`).
   - **5 cái bẫy ExtendScript chết người & cách triệt tiêu:** Lỗi keyframe Time Remap thừa gây tua nhanh `17×`, lỗi đặt `inPoint` trước `timeRemapEnabled` gây màn hình đen, lỗi thứ tự `parent` lệch tọa độ, lỗi `TwoD_SPATIAL` vs `ThreeD_SPATIAL` tangents & tốc độ không dấu, và hiệu chuẩn **3-Tier HDR Deep Glow** chống cháy sáng mặt + đặt **Letterbox lên trên Beat Flash** để viền đen tuyệt đối `#000000`.
   - Công thức **Zoom-Through-Letter Alpha Track Matte Portal** (`PRE_SO_GOOD_Portal`) và lệnh render `aerender.exe -mfr ON 100` kèm khử độ trễ priming `+21.3 ms` của AAC về **`+0.00 ms`**.
3. **[`skills/ae-mcp-windows-setup/SKILL.md`](skills/ae-mcp-windows-setup/SKILL.md)** — *Thiết lập Windows & Xử lý sự cố:*
   - Dùng `npm.cmd` vượt PowerShell ExecutionPolicy, bật `Pref_SCRIPTING_FILE_NETWORK_SECURITY`, cấu hình `mcp_config.json`, xử lý cold-start Scripting plugin và khóa file MP4 khi đang mở trình phát.

---

## 🚀 Hướng Dẫn Cài Đặt Nhanh (Quickstart)

### 1. Clone toàn bộ repo kèm 10 công cụ submodule
```powershell
git clone --recursive https://github.com/VietHungDev07/AetherFlow-AMV.git C:\DevLock\Sources\AetherFlow-AMV
cd C:\DevLock\Sources\AetherFlow-AMV
```
*(Nếu đã clone trước đó, chạy `git submodule update --init --recursive`.)*

### 2. Build After Effects MCP Server
```powershell
cd C:\DevLock\Sources\AetherFlow-AMV\tools\aftereffects-mcp-imt
npm.cmd install
npm.cmd run build
```

### 3. Nối MCP vào Antigravity / AI Agent
1. Mở After Effects 2026 → **Edit → Preferences → Scripting & Expressions** → tích **Allow Scripts to Write Files and Access Network**.
2. Sao chép mẫu từ [`config/mcp_config.example.json`](config/mcp_config.example.json) vào file `mcp_config.json` của AI Agent.
3. Nạp thư mục `skills/` vào agent (hoặc trỏ agent đọc `skills/amv-motion-director/SKILL.md` & `skills/ae-peak-flow-pipeline/SKILL.md` trước khi dựng dự án mới).

### 4. Chạy các script hỗ trợ Python (Quét cảnh & Kiểm định hậu kỳ)
```powershell
# Quét cắt cảnh sạch & xuất contact sheet trước khi dựng
python scripts/scan_shots.py --input path\to\raw_clip.mp4 --out-dir .\scans --fps 5

# Kiểm định master sau render AE, khóa audio +0.00ms & dựng SBS 60fps
python scripts/audit_and_sbs.py --master render.mp4 --audio song.mp3 --ref style_ref.mp4 --out-dir .\audit
```

---

## 💡 Giấy Phép & Ghi Nhận
Mã nguồn trong `skills/`, `ae-scripts/`, `scripts/` và cấu trúc tích hợp thuộc về **AetherFlow-AMV (`VietHungDev07`)**. Mỗi công cụ bên trong `tools/` giữ nguyên giấy phép mã nguồn mở gốc của tác giả tương ứng (`aftereffects-mcp-imt`, `DepthFlow`, `JIZURA`, `vocaloid-style-mv-pipeline`, `talking-head-anime-3-demo`, `reanimate`, `WickedEngine`, `Practical-RIFE`, `PySceneDetect`, `demucs`).

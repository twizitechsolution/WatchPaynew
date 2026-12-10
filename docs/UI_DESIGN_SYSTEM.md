# WatchPay — UI Design System

## 1. Color Palette (Extracted from `style.css?v=25` & `login.php`)
### Core Tokens (`:root`)
- **Background (`--bg`):** `#0F172A` (Auth page radial gradient `#020817` → `#061a3a`)
- **Card Surface (`--card`):** `#1E293B` (Glassmorphic cards: `rgba(7, 22, 48, 0.88)` with `backdrop-filter: blur(18px)`)
- **Border (`--border`):** `#334155` (Glow accents: `rgba(0, 217, 255, 0.28)` cyan, `#10B981` emerald, `#F59E0B` gold/amber, `#EC4899` pink, `#8B5CF6` purple)
- **Primary (`--primary`):** `#3B82F6` / `#1677FF` (Electric Blue) & `#00D9FF` (Cyan Accent)
- **Success (`--success`):** `#10B981` / `#00D68F` / `#00A86B` (Run Account / Active / Credit)
- **Warning (`--warning`):** `#F59E0B` / `#FFC107` (Pending Activation / Gold KPI)
- **Danger (`--danger`):** `#EF4444` / `#FF4D67` / `#D91F43` (Stop Account / Debit / Stopped)
- **Text Primary (`--text`):** `#F8FAFC` / `#FFFFFF`
- **Text Secondary (`--text-secondary`):** `#94A3B8` / `#8EDFFF` (cyan-tinted subtitle)

## 2. Typography
- **Font Families:** `'Inter', 'Poppins', sans-serif` (weights `400`, `500`, `600`, `700`, `800`)
- **Brand Wordmark:** `32px`, `font-weight: 800`, `letter-spacing: 1.5px`, cyan/blue glow text-shadow on login.
- **Page Headings:** `24px–28px`, `font-weight: 700`.
- **Card Titles:** `20px` desktop (`17px` mobile `≤480px`), `font-weight: 600`.
- **KPI / Balance Numbers:** `28px–36px` desktop (`24px` mobile), `font-weight: 700–800`, `tabular-nums`.
- **Body & Nav Links:** `14px` (`font-weight: 500`); Mobile bottom nav `11px`.

## 3. Layout & Dimensions
- **Top Header (`.header`):** Fixed top, `height: 64px` (`60px` on mobile), `padding: 12px 24px`, `z-index: 100`, `background: var(--card)`, `border-bottom: 1px solid var(--border)`.
- **Left Sidebar (`.sidebar`):** Fixed left (`top: 64px; bottom: 0`), `width: 240px` (`200px` at `≤1024px`, hidden at `≤768px`), `background: var(--card)`, `border-right: 1px solid var(--border)`.
  - Active item: `color: var(--primary)`, `background: rgba(59, 130, 246, 0.1)`, `border-right: 3px solid var(--primary)`.
- **Main Content (`.main-content`):** `margin-left: 240px` (`200px` at `≤1024px`, `0` at `≤768px`), `margin-top: 64px`, `padding: 32px` (`24px 20px` at `≤1024px`, `16px 14px 84px` at `≤768px`).
- **Mobile Bottom Navigation (`.bottom-nav`):** Visible at `≤768px`, fixed bottom, 5 items with elevated `64x64px` circular center `+` FAB (`margin-top: -24px`, `linear-gradient(135deg, #2563EB, #1d4ed8)`).

## 4. Radii, Shadows & Transitions
- **Radii:** `--radius: 16px` (cards), `--radius-sm: 8px` (badges/chips), `--radius-lg: 24px` (auth card / modals), `10px–14px` (buttons/inputs).
- **Shadows:**
  - `--shadow: 0 4px 6px -1px rgba(0,0,0,0.3), 0 2px 4px -2px rgba(0,0,0,0.2)`
  - `--shadow-lg: 0 10px 15px -3px rgba(0,0,0,0.4), 0 4px 6px -4px rgba(0,0,0,0.3)`
- **Transition:** `250ms cubic-bezier(0.4, 0, 0.2, 1)`

### AI Agent Design System Prompt

> **Design & UI Specification — Modern Dark-Mode SaaS Analytics Aesthetic**
> Build the page using **React, Tailwind CSS, Framer Motion, and Lucide React icons**, strictly adhering to the following visual design system and interaction patterns:
> **1. Color Palette & Surfaces**
>
> - **Canvas Background:** Deep obsidian slate (`bg-slate-950`) with crisp off-white primary text (`text-slate-50` / `text-white`).
> - **Elevated Cards & Containers:** Semi-transparent dark slate (`bg-slate-900/75` to `bg-slate-900/80`) framed by subtle 1px borders (`border-slate-800`, hovering to `border-slate-700`).
> - **Nested Inputs & Metric Wells:** Deeper inset slate (`bg-slate-950/75` to `bg-slate-950/90`) with `border-slate-800` to create visual depth inside cards.
> - **Hero Gradient & Ambient Glow:** Feature heroes use a subtle diagonal gradient (`bg-linear-to-br from-slate-900 via-slate-900 to-sky-950/30`) paired with a soft, pulsing radial glow orb (`bg-sky-500/15 blur-3xl`) in the top-right corner.
> - **Primary Brand Accent (Sky Cyan):** Electric sky blue (`bg-sky-400 text-slate-950` for high-contrast primary CTA buttons; `border-sky-500/30 bg-sky-500/10 text-sky-300` for eyebrow pills and active filter tabs; `focus:border-sky-500/60 focus:ring-2 focus:ring-sky-500/30` for inputs).
> - **Secondary Action / Conversion Accent (Emerald):** Vibrant emerald (`bg-emerald-400 text-slate-950 hover:bg-emerald-300`) reserved for secondary conversion CTAs (e.g., "Contact Experts" / submit actions).
> - **Semantic Status Colors:**
> - _Success / Pass:_ `emerald-400` / `emerald-500/10` fill with `border-emerald-500/25`
> - _Warning:_ `amber-400` / `amber-500/10` fill with `border-amber-500/30`
> - _Critical / Error:_ `rose-400` or `rose-500` / `rose-500/10` fill with `border-rose-500/30`
>
> **2. Typography & Hierarchy**
>
> - **Eyebrow Badges & Section Kickers:** `text-xs font-semibold uppercase tracking-widest text-sky-400` (or `emerald-400` for contact/conversion headers).
> - **Hero Headings:** Bold, tight tracking (`text-3xl sm:text-4xl font-bold tracking-tight text-white sm:leading-[1.15]`), compacting to `text-xl font-bold` once data is loaded.
> - **Body & Supporting Copy:** Clean muted slate (`text-sm sm:text-base leading-relaxed text-slate-300` for lead copy; `text-xs` or `text-sm text-slate-400` for metadata and descriptions).
> - **Data, Metrics & Technical Values:** Monospace (`font-mono`) for all numeric scores, ratios, timestamps, HTTP statuses, URLs, and point badges (`text-xs` / `text-[11px]`).
>
> **3. Layout, Spacing & Geometry**
>
> - **Vertical Rhythm:** Generous vertical stacking (`space-y-8` between major sections; `gap-6` for primary dashboard grids; `space-y-3.5` for stacked result rows).
> - **Generous Corner Radii:** `rounded-3xl` for primary hero containers and modals, `rounded-2xl` for dashboard cards and list items, `rounded-xl` for buttons, inputs, and metric sub-cards, and `rounded-full` for pills and status badges.
> - **Asymmetric Dashboard Grids:** Use a 3-column desktop grid (`grid-cols-1 lg:grid-cols-3 gap-6`) pairing a centered summary/gauge card (1 col) with a detailed breakdown + 4-up KPI strip card (2 cols).
>
> **4. Interactive Components & Patterns**
>
> - **Filter & Tab Controls:** Combine pill-style category tabs (featuring a shared-layout animated highlight `bg-sky-500/15 ring-1 ring-sky-500/40`) with a segmented control bar (`bg-slate-950/90 border border-slate-800 p-1 rounded-xl`) for status/severity toggles.
> - **Data Visualization:** Use crisp SVG circular progress rings (`strokeLinecap="round"`) and thin horizontal progress bars (`h-2 rounded-full bg-slate-800`) colored dynamically by score thresholds (`>=80` emerald, `>=50` amber, `<50` rose).
> - **Modals:** Full-screen backdrop (`bg-slate-950/80 backdrop-blur-xs`) centering a `max-w-md rounded-3xl border-slate-800 bg-slate-900 p-6 shadow-2xl` dialog.
> - **Loading States:** Match the exact layout grid using `animate-pulse` rounded skeleton blocks (`border-slate-800 bg-slate-900/70`).
>
> **5. Motion & Micro-Interactions (Framer Motion)**
>
> - **Snappy, Subtle Entrances:** Fade-and-slide transitions (`initial={{ opacity: 0, y: 10 }}`, `animate={{ opacity: 1, y: 0 }}`, `duration: 0.22–0.35`, `ease: "easeOut"`).
> - **Staggered Lists:** Parent container with `staggerChildren: 0.05` so result cards cascade smoothly into view.
> - **Spring Tab Indicators & Tactile Buttons:** Use `layoutId` spring transitions (`stiffness: 420, damping: 32`) on active filter tabs, `whileTap={{ scale: 0.98 }}` on primary buttons, and animated width/stroke fills (`duration: 0.65–0.8`) on score bars and rings.

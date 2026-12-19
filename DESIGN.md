# EduManage Design Notes

EduManage should feel like a calm, well-made school office: warm paper, deep ink, a single confident emerald, and small marigold/terracotta accents used only where they carry meaning. Editorial typography on the public site, quiet density in the dashboard.

## Design principles

1. **Calm over busy.** Generous whitespace, one primary action per surface, hairline borders instead of heavy shadows.
2. **Editorial public site, operational dashboard.** The landing page uses a serif display voice and composition mock-ups built in CSS; the app uses the same palette with tighter spacing and tabular data.
3. **Real data, no theatre.** No fake customer counts or lorem ipsum. Demo Mode is clearly badged; empty states explain what to do next.
4. **Role clarity.** Each portal has its own title, navigation and scope. Restricted pages redirect to the overview with a plain-language notice ("That page isn't available for your role").
5. **Accessible by default.** Visible `:focus-visible` rings, labelled inputs, `role="status"`/`role="alert"` feedback, 44px touch targets, semantic headings, reduced-motion support.

## Tokens

Defined in `src/app/globals.css` via Tailwind v4 `@theme`:

| Token | Value | Use |
|---|---|---|
| `paper` | `#faf7f2` | App and page background |
| `paper-deep` | `#f1ebe1` | Inset panels, tracks |
| `cream` | `#fffdf9` | Cards and inputs |
| `ink` | `#16211f` | Headings and primary text |
| `ink-soft` | `#2c3a37` | Body copy |
| `muted` | `#5f6d69` | Secondary text |
| `faint` | `#8b9692` | Meta text, placeholders |
| `line` / `line-strong` | `#e4ddd1` / `#cfc6b7` | Borders and dividers |
| `brand` | `#155e52` | Primary actions, links, active nav |
| `brand-dark` | `#0e473e` | Hover/pressed |
| `brand-soft` / `brand-mist` | `#e2efea` / `#eef5f2` | Selected states, info surfaces |
| `marigold` / `marigold-soft` | `#e8a33d` / `#fbf1de` | Warnings, "due soon", highlights |
| `terracotta` / `terracotta-soft` | `#c4532f` / `#f9e7df` | Overdue, destructive, errors |
| `sage`, `mist`, `lilac` | `#d9e4dc`, `#eef2f0`, `#ece7f4` | Decorative surfaces |

Shadows: `--shadow-card` for resting cards, `--shadow-lift` for hover/popovers. Radius scale up to `--radius-xl2` (20px).

## Typography

- **Display:** Fraunces (serif) — landing hero, page titles, big numbers.
- **UI / body:** Manrope (sans) — everything else, with `text-wrap: balance` on headings and `pretty` on paragraphs.
- Both loaded through `next/font` with `display: swap` and CSS-variable fallbacks so builds work offline once cached.

## Components

Primitives live in `src/components/ui/`: `button`, `card`, `form` (`Field`, `Input`, `Textarea`, `Select`, `FormError`, `FormSuccess`), `badge`, `status-badge`, `dialog` (Radix), `confirm-dialog`, `stat-card`, `empty-state`, `page-header`, `avatar`, `submit-button`, `alert`, `copy-button`, `password-input`, `charts` (CSS/SVG only), `logo`, `action-form` and `use-action` (form submission helpers).

Domain components live in `src/components/features/<module>/` and compose only primitives + tokens.

## Layout

- **Public site:** sticky translucent header, hero with CSS-built dashboard preview, module bento, role portals, open-source section, FAQ, real footer links (`/privacy`, `/terms`, `/signup`, `/login`).
- **Auth:** split editorial panel + form card; Demo Mode shows quick-fill role buttons and a Demo badge.
- **Dashboard shell:** ink sidebar with role-filtered navigation and active state, mobile drawer, top bar with school name, mode badge, notifications and user menu. Content sits on `paper` with a 12-column max-width container.

## Motion

Subtle `fade-up`/`fade-in` entrances only. All animation and smooth scrolling are disabled under `prefers-reduced-motion: reduce`.

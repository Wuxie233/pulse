# Pulse — Design System

## Brand

### Name
Pulse

### Tagline
Take the pulse of your onchain wealth.

### Voice
Editorial, calm, plain-spoken. Not corporate. Not crypto-shill. Treat users like adults.

### Logo
"PULSE" wordmark in display serif, all caps. A heartbeat line is the brand's secondary mark — used as loader, divider, watermark, and the only graphic element on share cards.

The heartbeat line is the brand's primary motion element. Animating it is animating the brand.

## Color system

Pulse uses **撞色 color-blocking on a white canvas**. Think editorial magazine cover meets fintech: 60-70% white and bone, broken up by bold solid color sections (cobalt, ember, acid yellow) for hero moments, scroll-pinned reveals, finding cards, and the firewall verdict. Serif display type breathes through colored and white panels alike.

Cards come in two modes:
- **White cards** for high-density data (assets, approvals, radar)
- **Solid color cards** for editorial moments (findings, hero score, share preview)

Asset category and risk severity colors are semantic — same meaning across the product.

### Base

| Token | Hex | Use |
|---|---|---|
| White | `#FFFFFF` | Primary background |
| Bone | `#FAFAF7` | Secondary background, hero, footer |
| Paper | `#F4EFE6` | Optional warm editorial panel |
| Ink | `#0A0A0A` | Primary text |
| Char | `#1A1A1A` | Strong UI |
| Slate | `#6B6B6B` | Secondary text |
| Mist | `#A8A8A8` | Tertiary text |
| Hairline | `#E8E5DE` | Borders, dividers |

### Primary accent

| Token | Hex | Use |
|---|---|---|
| Ember | `#FF5C28` | Primary brand, hero pulse line, primary CTAs |
| Ember Deep | `#E04A1A` | Hover / pressed |
| Ember Soft | `#FFE8DC` | Soft section tint |

### Block palette (撞色)

Bold colors that paint full-bleed sections, finding cards, and hero moments. White still dominates (60-70% of total surface).

| Token | Hex | Use |
|---|---|---|
| Cobalt | `#1B3DFF` | Score reveal full-bleed, CTA panels, contrast partner to Ember, finding cards |
| Cobalt Deep | `#0A23BF` | Cobalt pressed |
| Acid | `#FFE600` | Pop callouts, sparing emphasis |
| Forest | `#0F5132` | Deep healthy accent, "safe state" full panels |

### Risk severity (semantic)

Used on score, findings, approvals, firewall verdict.

| Token | Hex | Label |
|---|---|---|
| Verde | `#16A34A` | Safe |
| Amber | `#F59E0B` | Caution |
| Crimson | `#DC2626` | Danger |
| Wine | `#7F1D1D` | Critical |

### Asset category (data viz)

Used on asset card stripes, asset chips, distribution graphics.

| Category | Token | Hex |
|---|---|---|
| Stablecoin | Sky | `#3B82F6` |
| ETH derivative (mETH, cmETH) | Ember | `#FF5C28` |
| BTC derivative (fBTC) | Bronze | `#D97706` |
| RWA / yield-bearing (USDY, USDe) | Sage | `#10B981` |
| LP / multi-token | Iris | `#8B5CF6` |
| Governance / utility | Slate | `#64748B` |
| Unknown | Mist | `#A8A8A8` |

### Block + card usage rule

1. **Sections alternate** between white and solid color block. Never put two saturated sections back to back.
2. **Cards CAN be solid colored**, especially Finding cards and hero score card. When colored, type is white or bone — never ink.
3. **Asset cards stay white** with a 4-px category color stripe (high-density data needs white background).
4. **Hero moments** (score reveal, firewall verdict, CTA panels) use full-bleed Cobalt or severity color.
5. **Type on color**: always max contrast. White on Cobalt / Ember / Crimson; Ink on Acid yellow / Bone.
6. **Never mix more than 2 strong colors per viewport.** White space is the third color.

### Per-page color map

| Section | Surface treatment |
|---|---|
| Landing hero | White, Ember pulse line, Ink type |
| Landing CTA panel | Cobalt full-bleed, white type |
| Scan loading | Bone, Ember breathing dot |
| Score reveal | Cobalt full-bleed → settles to white |
| Risk radar | White card on Bone background |
| Findings (3 cards) | Each card solid color (Cobalt / Ember Soft / Bone), severity dot upper-right |
| Action plan | Bone panel, Ember numbered marks |
| Assets grid | White cards, category stripe |
| Approvals | White card, Crimson severity dots |
| On-chain proof | Bone panel, Ember accents |
| Share card preview | Bone card, Ember pulse line, Ink type |
| Pre-trade firewall verdict | Full viewport flash (Verde / Amber / Crimson) → settles to white |
| Verify | White, Ember stamp |

## Typography

### Free stack (default)

- **Display**: Instrument Serif — hero, finding titles, share card score
- **UI / body**: Inter — interface, body, labels
- **Numbers / mono**: JetBrains Mono — all numbers, addresses, hashes

### Paid stack (if budget approved later)

- Display: PP Editorial New
- UI: Söhne
- Mono: Söhne Mono

### Scale

Use clamp for fluid type.

| Token | clamp | Use |
|---|---|---|
| Display XL | `clamp(64px, 11vw, 160px)` | Landing hero |
| Display L | `clamp(48px, 7vw, 96px)` | Score, section heads |
| Display M | `clamp(32px, 4.5vw, 56px)` | Finding titles |
| Title L | `clamp(20px, 2vw, 28px)` | Card titles |
| Body L | `18px` | Editorial paragraphs |
| Body | `16px` | UI body |
| Caption | `13px` | Labels, badges (uppercase, +0.08em tracking) |
| Mono L | `clamp(48px, 7vw, 96px)` | Score numbers |
| Mono | `14px` | Hashes, addresses |

### Type rules

- Display always at tight tracking `-0.02em`
- Body line-height `1.5`
- All numbers `font-variant-numeric: tabular-nums`
- Address truncation: first 6 + last 4 in mono
- Score and balance use Mono L

## Spacing

8-pt grid. Common values: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 / 128.

### Page horizontal padding

- Mobile 20px
- Tablet 48px
- Desktop 80px
- Wide 128px

### Content max width

- Main report 1280px
- Editorial sections 880px
- Landing hero full bleed

## Card system

### Anatomy

- Background: White (default) OR one of the Block palette colors (for hero / finding cards)
- Border: 1px Hairline `#E8E5DE` on white cards, none on color cards
- Radius: 16px default, 24px for hero / finding cards
- Padding: 32px desktop, 24px mobile
- Optional 4px left stripe in category or severity color (white cards only)
- Hover (interactive only, white cards only): `translateY(-2px)` + `box-shadow 0 12px 32px rgba(10,10,10,0.08)`

### When to use which card

- High-density data (assets, approvals, radar, proof) → white card
- Editorial moment (findings, hero score, share preview) → color card
- Type color rule: Ink on white / Acid / Bone; White or Bone on Cobalt / Ember / Crimson / Forest

### Variants

| Variant | Use | Notes |
|---|---|---|
| Hero score | Score + ring + health label | Full width, white, generous padding |
| Risk dimension | One of 5 dimensions | Mini sparkline + label + score |
| Finding | Editorial top-3 | Tall card, big title + paragraph + sub-data |
| Action | Numbered 01-05 | Title + rationale + magnetic CTA |
| Asset | One position | Logo + name + balance + USD + stripe |
| Approval row | One open approval | Compact horizontal + severity dot + Revoke |
| Proof | On-chain anchor | Hash + ts + explorer link + copy |
| Share preview | Mock of PNG | Looks like the actual card it will export |

## Iconography

- Lucide Icons throughout
- Stroke width 1.5
- Default Ink, active Ember, semantic colors in context

## Imagery / illustration

- No stock illustration
- No 3D mascots
- Brand graphics only: heartbeat line variants, score rings, paper-grain backgrounds

## Loading state (art moment)

A breathing dot center stage on Bone background. Below it, stagger-in lines: "Reading mETH…", "Reading USDY…", "Checking approvals…", "Composing report…".

Don't rush. 8-12 seconds is fine if the moment looks intentional.

## Accessibility

- Min body 16px, min label 13px with strong contrast
- Color never the only signal; every severity has icon + label + color
- `prefers-reduced-motion: reduce` → opacity-only 200ms transitions
- Focus rings in Ember, 2px solid + 2px offset
- Semantic HTML, proper heading order

## Tokens file

A `web/lib/design/tokens.ts` exports the full design system as typed constants. Tailwind config and components both import from it. Single source of truth.

# Pulse — Motion Principles

## Five rules

### 1. Motion serves narrative, not decoration
Every animation must answer a question: what changed, why now, what does the user understand differently after this?

### 2. Numbers earn their motion
Score reveals, balance changes, count-ups: always `easeOutExpo` over 800-1200ms. Tabular numerals locked. Never lerp digits visually; count up properly.

### 3. One hero element per page
- Landing: heartbeat line drawing into the Pulse wordmark
- Scan report: score ring + count-up
- Pre-trade firewall: full-viewport verdict flash
- Verify: hash materializing into a stamp

Never compete with yourself.

### 4. Stagger reveals beat fade-ups
When introducing a list (findings, actions, assets), stagger 80-120ms with mask-reveal or `clip-path` from the bottom. No opacity-only fade-up.

### 5. Reduced motion is first-class
`prefers-reduced-motion: reduce` removes all transforms and keeps only 200ms opacity transitions. Test in the first sprint.

## Easing curves

| Use | Curve |
|---|---|
| Default reveal | `cubic-bezier(0.16, 1, 0.3, 1)` (expo out) |
| Hover, micro | `cubic-bezier(0.4, 0, 0.2, 1)` |
| Score count-up | GSAP `power4.out` over 1200ms |
| Page transition | `cubic-bezier(0.65, 0, 0.35, 1)` |
| Verdict flash | `cubic-bezier(0.22, 1, 0.36, 1)` |

## Per-section motion plan

### Landing
- Hero copy mask-reveals on load, 300ms after first paint, lines stagger 100ms
- Heartbeat line draws left → right over 1.6s, settles into wordmark position
- Custom cursor active in hero only, magnetic on address input
- On scroll, hero translates up and out as next section enters

### Scan loading state
- Breathing dot (CSS) centered on Bone background
- Status lines stagger-in below
- On data arrive, dot expands and the report page swipes in

### Score reveal
- Number counts up 0 → actual over 1200ms `power4.out`
- Score ring fills concurrently via `strokeDashoffset`
- Health label slides in from right with mask-reveal, 200ms after score finishes
- AI summary line types in character by character over 300ms

### Risk radar
- ScrollTrigger pins the section briefly
- Radar starts as 5 dots at center
- Each axis extends outward in sequence, 120ms stagger
- Polygon fill comes last
- Hover a dimension label to highlight its axis (200ms tween)

### Findings
- Three cards stagger reveal (200ms each)
- Clip-path inset reveal from bottom
- Title splits per word with mask reveal

### Action plan
- Numbered items slide in from left, 100ms stagger
- Each CTA is magnetic, 8px attraction zone, returns on leave

### Assets
- Cards stagger as they scroll into view
- Category stripe animates first (0 → 100% width over 400ms)
- Content fades in 100ms after stripe

### Pre-trade firewall verdict
- Viewport background flashes verdict color (Verde / Amber / Crimson) for 1000ms, then returns to white
- Verdict word splits per character with stagger
- Explanation reveals with mask after flash

### Share card preview
- Card mockup floats in with subtle 3D tilt (max 6° on hover)
- Generate button triggers an export animation suggesting "minting" the PNG

## What we never do

- Bouncy spring easings
- Looping ambient particles
- Color cycling on hover
- Custom cursors everywhere (only in hero + key CTAs)
- Sound
- "Wow" without information
- Parallax for parallax's sake

## Implementation

- **GSAP 3** + **ScrollTrigger** for hero, pinning, count-ups
- **Lenis** for smooth scroll
- **Framer Motion** for component-level micro-animation (form, buttons)
- **View Transitions API** for page changes
- **CSS** for the breathing dot, hover, and reduced-motion fallback

## Performance budget

- Idle CPU after hero settle: < 5%
- Cumulative Layout Shift: 0
- First meaningful paint on landing: < 1.5s
- All animation > 60fps on a 2020 mid-range laptop

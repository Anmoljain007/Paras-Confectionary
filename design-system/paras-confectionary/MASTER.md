# Paras Confectionary — Design System

This file is the design source of truth for future UI changes. It records the direction approved for the storefront and the current React + Vite implementation.

## Product and audience

A premium confectionery storefront for browsing cakes, pastries, donuts, cookies, chocolates and giftable treats. The experience should feel like a cinematic bakery campaign, but shopping tasks must remain obvious and fast.

## Visual direction

- Mood: editorial luxury, warm, tactile, handcrafted and quietly theatrical.
- Core palette: dark chocolate, espresso, warm cream and muted antique gold.
- Use burgundy/red only as a dessert accent, not as the primary brand colour.
- Large expressive serif headlines; restrained sans-serif UI labels; script only as a small accent.
- Photography should be rich, food-focused and warm-lit. Keep card imagery consistent in crop and tone.
- Avoid generic pink gradients, neon glow, excessive glassmorphism and dashboard-like UI.

## Colour tokens

| Token | Value | Role |
|---|---|---|
| Ink | `#170907` | Main dark background |
| Ink 2 | `#24100C` | Cards and dark surfaces |
| Ink 3 | `#321912` | Hover / elevated dark surface |
| Cream | `#F4EADB` | Light sections and primary light text |
| Cream 2 | `#E8D7C0` | Secondary light surfaces |
| Gold | `#DCA85F` | Primary accent and actions |
| Gold light | `#F3D39E` | Highlight text |
| Muted | `#B9A697` | Secondary text |
| Wine | `#501E1E` | Rare dessert accent |

## Typography

- Display: Cormorant Garamond, 400–600.
- UI/body: DM Sans, 400–700.
- Script accent: Allura, used sparingly for emotional words only.
- Eyebrows and metadata: 7–10px, uppercase, 0.15–0.23em tracking.
- Body: aim for 13–15px for normal copy and 11px minimum for compact metadata; preserve comfortable line-height, especially on mobile.

## Components and layout

- Max content width: 1240px.
- Desktop navigation: transparent dark bar with fine gold underline for active links.
- Primary button: gold fill, dark text, sharp/near-square corners, subtle lift on hover.
- Secondary button: transparent with thin gold border.
- Product cards: image-led, badge and wishlist overlay, single clear add action, price and category visible.
- Product details: image gallery and concise purchase controls on one side, ingredients and delivery notes below.
- Cart and checkout: high contrast, minimal distractions, clear totals and validation feedback.
- Light sections are used as visual breathing spaces between dark cinematic sections.

## Motion system

- Hero: 3D cake enters with a restrained scale/rotation reveal; decorative orbit and fine particles remain subtle.
- Scroll story: one hero cake scene responds to scroll progress; the following story stage crossfades three short editorial image-and-copy beats without mounting another WebGL canvas.
- Section reveal: short upward fade, one-time trigger, no large distances.
- Product cards: 6–8px lift and gentle image zoom; avoid constant loops on every card.
- Respect `prefers-reduced-motion`. The site must remain navigable if motion is disabled.
- Keep WebGL effects decorative; all product names, prices, buttons and checkout controls remain normal DOM elements.

## Responsive rules

- Desktop: multi-column hero and product grids; cinematic story stage.
- Tablet: simplify navigation and use 2–3 columns depending on width.
- Mobile: stacked hero; two-column product/category grids; story cake above copy; no horizontal overflow; tap targets at least 40px where practical.
- Avoid scroll pinning on narrow screens if it impairs reading or scrolling.

## Accessibility and UX

- Keep semantic headings and labels.
- Provide alt text for product images.
- Use visible keyboard focus and accessible button labels.
- Maintain sufficient contrast for small text and muted metadata.
- Do not communicate state by colour alone.
- Always make quantity, remove, category filter and checkout actions keyboard-operable.
- Keep a reduced-motion path.

## Current implementation notes

- Runtime: React 19 + Vite 8 + React Router 7.
- Catalogue: 71 unique products across 10 categories, with 5–10 products in each category.
- 3D: Three.js + React Three Fiber + Drei; the hero cake is procedural geometry, not a downloaded model.
- Motion: GSAP + ScrollTrigger; Lenis provides smooth wheel scrolling when reduced motion is not requested.
- Cart and wishlist: local storage only.
- Checkout currently records order details in browser storage. Server-side order persistence and payment-gateway integration are required for live operations.
- Mage-UI is a reference for animation treatment; this build uses lightweight in-project React/CSS interactions rather than importing Mage-UI's separate Next.js-oriented component codebase into Vite.
- UI UX Pro Max is a design-intelligence workflow, not a runtime component package. This master document captures the chosen product-wide visual and UX rules.

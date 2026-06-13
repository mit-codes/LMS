---
name: Luminous Learning Architecture
colors:
  surface: '#f8f9ff'
  surface-dim: '#ccdbf3'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e6eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d5e3fc'
  on-surface: '#0d1c2e'
  on-surface-variant: '#414753'
  inverse-surface: '#233144'
  inverse-on-surface: '#eaf1ff'
  outline: '#727784'
  outline-variant: '#c1c6d5'
  surface-tint: '#005db8'
  primary: '#0053a6'
  on-primary: '#ffffff'
  primary-container: '#046bd2'
  on-primary-container: '#ebefff'
  inverse-primary: '#aac7ff'
  secondary: '#085db5'
  on-secondary: '#ffffff'
  secondary-container: '#65a1fd'
  on-secondary-container: '#003670'
  tertiary: '#006141'
  on-tertiary: '#ffffff'
  tertiary-container: '#007c55'
  on-tertiary-container: '#b5ffd7'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d6e3ff'
  primary-fixed-dim: '#aac7ff'
  on-primary-fixed: '#001b3e'
  on-primary-fixed-variant: '#00458d'
  secondary-fixed: '#d6e3ff'
  secondary-fixed-dim: '#a9c7ff'
  on-secondary-fixed: '#001b3d'
  on-secondary-fixed-variant: '#00468c'
  tertiary-fixed: '#6ffbbe'
  tertiary-fixed-dim: '#4edea3'
  on-tertiary-fixed: '#002113'
  on-tertiary-fixed-variant: '#005236'
  background: '#f8f9ff'
  on-background: '#0d1c2e'
  surface-variant: '#d5e3fc'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 60px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  title-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  container-max: 1280px
  gutter: 24px
  margin-mobile: 16px
---

## Brand & Style
The brand personality is professional, authoritative, yet profoundly accessible. This design system focuses on a **Corporate / Modern** aesthetic that prioritizes clarity and educational momentum. It balances the high-energy vibrancy of its primary blue with a calm, expansive slate-based environment. 

The visual narrative is one of "Structured Enlightenment," utilizing ample whitespace, precise alignment, and subtle depth to guide students through complex skill acquisition without cognitive overload. The emotional response should be one of confidence, reliability, and academic progress.

## Colors
The palette is anchored by a vibrant royal blue, signifying intelligence and trust. 

- **Primary & Secondary:** Use the Primary Blue for main actions and brand moments. The Secondary Blue is reserved strictly for hover states and active interactions to provide a subtle, tactile darkening effect.
- **Surface Strategy:** Layers are defined by the transition from the Slate-50 background to Pure White surfaces. 
- **Typography Tones:** Headings utilize a deep Slate-900 for maximum contrast and legibility, while body text uses Slate-600 to reduce visual fatigue during long reading sessions.
- **Semantic Feedback:** Status tokens use high-chroma text against desaturated backgrounds to ensure glanceability without breaking the professional tone.

## Typography
This design system employs **Plus Jakarta Sans** across all roles to maintain a cohesive, soft-geometric feel. 

- **Headlines:** Use tight letter-spacing and bold weights for a modern, editorial look.
- **Body:** Standard body text is set at 16px with a generous 1.5x line height to optimize for educational content consumption.
- **Labels:** Small labels and overlines should use the medium or semi-bold weight to ensure legibility despite the smaller scale. 
- **Scale:** For mobile devices, large displays scale down to a maximum of 28px to prevent awkward line breaks while maintaining hierarchy.

## Layout & Spacing
The layout follows a **Fixed Grid** philosophy for desktop (centered 1280px container) and a **Fluid Grid** for mobile devices. 

- **Grid System:** A 12-column grid is used for desktop layouts with 24px gutters. On tablet (768px+), this shifts to an 8-column grid, and on mobile, a 4-column grid with 16px margins.
- **Rhythm:** Spacing follows a 4px base unit. Vertical rhythm should primarily use `lg` (24px) for component grouping and `xxl` (48px) for section breathing room.
- **Alignment:** Consistent left-alignment is preferred for all educational content to maintain a predictable reading "F-pattern."

## Elevation & Depth
Depth is communicated through **Tonal Layers** combined with **Ambient Shadows**. This design system avoids harsh blacks in its shadows, instead using desaturated slate tints to maintain a clean look.

- **Level 0 (Base):** Slate-50 background. No shadow.
- **Level 1 (Cards):** Pure White surface with a 1px border (#e2e8f0) and a subtle shadow: `0px 1px 3px rgba(15, 23, 42, 0.05)`.
- **Level 2 (Dropdowns/Hover):** Raised state with a more pronounced, diffused shadow: `0px 10px 15px -3px rgba(15, 23, 42, 0.1)`.
- **Level 3 (Modals):** High elevation using a backdrop blur (8px) on the overlay and a deep shadow to focus user attention.

## Shapes
The design uses a **Rounded** shape language to appear approachable and friendly. 

- **Standard Elements:** Buttons, inputs, and small cards use a 0.5rem (8px) corner radius.
- **Large Containers:** Course cards and modal containers use `rounded-lg` (1rem / 16px) to emphasize their role as primary content holders.
- **Interactive Pill:** Small tags or status indicators may use a fully rounded/pill shape to distinguish them from actionable buttons.

## Components

- **Buttons:** 
  - *Primary:* Solid #046bd2 background, white text. No border.
  - *Secondary:* Ghost style with Primary Blue text and a 1px border of #e2e8f0. 
  - *Interaction:* All buttons transition to #045cb4 on hover with a 200ms ease-in-out.
- **Inputs:** 
  - White background, 1px #e2e8f0 border. On focus, the border changes to Primary Blue with a 3px soft blue glow (ring).
- **Cards:** 
  - Must include the Level 1 shadow and 1px border. Padding should be uniform at 24px (`lg`).
- **Chips/Badges:** 
  - Used for course categories. Use the Status Token logic (Light tinted BG, Darker text) even for non-status categories to maintain visual harmony.
- **Progress Bars:** 
  - Background of #e2e8f0 with a Primary Blue fill. Height should be 8px for standard progress and 4px for secondary metrics.
- **Navigation:** 
  - Top bar should be Pure White with a subtle bottom border of #e2e8f0. Active links are indicated by Primary Blue text and a 2px bottom bar.
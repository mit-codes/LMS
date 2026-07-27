# Dropdown Fix Plan - Progress

## Step 1: Fix `select.jsx` (Core Component) ✅
- [x] Increase max-height from `max-h-48` to `max-h-72` (288px)
- [x] Add `positionMethod="fixed"` on Positioner to prevent scroll closing
- [x] Enhance animation with stagger effects on list items (AnimatePresence, staggered list items)
- [x] Add overscroll-behavior containment

## Step 2: Fix `FacultyDirectory.jsx` - Custom Dropdown ✅
- [x] Fix custom course multi-select dropdown to render via portal so it doesn't get clipped by overflow-y-auto

## Step 3: Fix Popup Modals (Animation Consistency)
- [x] LeadDetail.jsx - Ensure all 4 modals have consistent AnimatePresence + motion
- [x] FeeManagement.jsx - Ensure consistent animations
- [x] CoursesBatches.jsx - Ensure consistent animations (2 modals)
- [x] BatchDetail.jsx - Ensure consistent animations (Edit Batch Modal)


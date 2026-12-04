# Paginated operation menus — B1-MENU-01
Owner approved Option 3: compact square tiles, horizontal page swipes, arrows and page indicators, selected-mode details, explicit Deploy. No production placeholder tiles. Preserve Sector Rebound identity and existing artwork. Utility actions Custom, Practice and Daily remain directly accessible; experimental Forward Bays remains separate QA access.
 
## Component contract
Data-driven item IDs, display labels, descriptions, icon/art identifiers, and allowlisted actions. Four tiles per page at the initial landscape target; responsive wrapping on narrow screens, with deliberate overflow only where necessary. Page count derived from item count, stable selection by ID, clamped navigation, keyboard arrows, accessible names and pressed state. Swipe changes page, never launches gameplay; only explicit Deploy invokes selected action. No saved preference or network protocol change. Reuse model and gesture semantics for future Hangar/cosmetics; do not force identical screen layouts.
 
## Phases
1. Pure reusable pagination state and gesture classification with unit tests.
2. Integrate into Solo menu, promote CTF as Solo-only with existing reward exemption explicitly disclosed; preserve all rules and existing launch handlers. Keep CTF tests updated to select then deploy.
3. Real browser navigation, touch cancellation, keyboard, page indicators, viewport geometry and no clipped actions; physical Android acceptance.
4. Consider reuse in other screens independently. Reference Word Search implementation before gesture integration; its source has not yet been reviewed in this pass.
 
Baseline 93e7939; full CTF regression 46742502306 PASS. 18 natural matches: 17 pickups, 15 captures, 12 capture-target finishes; standard map 6/6 capture. No LAN CTF or Dossier progression change authorized by this UI decision. No merge/sign/publish.

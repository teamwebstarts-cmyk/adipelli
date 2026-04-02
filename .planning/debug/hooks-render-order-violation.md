---
status: diagnosed
trigger: "Rendered more hooks than during the previous render error in ScanReceipt.tsx"
created: 2026-04-01T00:00:00Z
updated: 2026-04-01T00:00:00Z
---

## Current Focus
hypothesis: CONFIRMED - Hook at line 1583 (captureBtnScale) is called AFTER early returns at lines 1480 and 1491
test: Traced hook execution through all render paths in ScanReceiptScreen
expecting: Different hook counts depending on permission/state path
next_action: Report ROOT CAUSE FOUND

## Symptoms
expected: Component should render with consistent hook calls regardless of state
actual: React throws "Rendered more hooks than during the previous render" error
errors: ["Rendered more hooks than during the previous render"]
reproduction: Scan receipt and progress through different states (idle → uploading → result)
started: After adding ProcessingScreen (with 2 new hooks), SuccessScreen (with 3 new hooks), and QualityIndicators (with 6 new hooks)

## Eliminated
(none yet)

## Evidence

### 1. ScanReceiptScreen Structure (lines 1384-1603)
- Main component has early returns for permission states (lines 1480-1517)
- Early return at line 1481 if `permission === null`
- Early return at line 1492 if `!permission.granted`
- **CRITICAL**: Hooks called AFTER these early returns at line 1583: `captureBtnScale = useRef()`

### 2. Exact Hook Call Sequence in Main Component
**Lines 1384-1428 (ALWAYS CALLED - before early returns):**
1. Line 1385: `useNavigation()` - Hook 1
2. Line 1386: `useRoute()` - Hook 2
3. Line 1390: `useCameraPermissions()` - Hook 3
4. Line 1391: `useState(photoUri)` - Hook 4
5. Line 1392: `useState(uploading)` - Hook 5
6. Line 1393: `useState(phase)` - Hook 6
7. Line 1394: `useState(scanResult)` - Hook 7
8. Line 1396: `useRef(cameraRef)` - Hook 8
9. Lines 1399-1420: `useEffect()` - Hook 9
10. Line 1422: `useCallback(goBackToStreak)` - Hook 10

**Lines 1480-1517: EARLY RETURNS**
- Line 1480: `if (permission === null) return <...>` - **EXITS HERE**
- Line 1491: `if (!permission.granted) return <...>` - **EXITS HERE**

**Lines 1583+ (ONLY CALLED if permission granted AND photoUri === null):**
11. Line 1583: `useRef(captureBtnScale)` - Hook 11 - **SOMETIMES NOT CALLED**

### 3. Control Flow Analysis
**Render Path 1: Permission loading (permission === null)**
- Hooks called: 1-10 (stops at line 1480 early return)
- **Line 1581: never reached**
- **Line 1583 (captureBtnScale useRef): NEVER called**
- Total hook count: 10

**Render Path 2: Permission denied (!permission.granted)**
- Hooks called: 1-10 (stops at line 1491 early return)
- **Line 1581: never reached**
- **Line 1583 (captureBtnScale useRef): NEVER called**
- Total hook count: 10

**Render Path 3: Permission granted, showing camera**
- Hooks called: 1-10 from before early returns, then line 1583: captureBtnScale
- No early return (lines 1536 and 1566 don't return because scanResult=null, photoUri=null)
- **Line 1603: renders camera view**
- **Line 1583 (captureBtnScale useRef): CALLED**
- Total hook count: 11

**THE PROBLEM:** Same component, different hook counts (10 vs 11) depending on permission state

### 4. Error Manifestation
When component transitions between states:
1. First render: permission denied → 10 hooks called
2. User grants permission → re-render
3. Component now tries to call 11 hooks (includes captureBtnScale at line 1583)
4. React detects hook count mismatch: "Rendered more hooks than during the previous render"
5. **CRASH**

### 5. Why New Components Matter
While ProcessingScreen (line 354), SuccessScreen (line 662), QualityIndicators (line 1235),
and StreakMilestoneCard (line 578) all have hooks, they are child components and are fine
as long as they're not conditionally rendered. The real issue is the parent ScanReceiptScreen's
hook ordering violation at line 1583.

## Resolution
root_cause: |
  **PRIMARY VIOLATION:** React Rules of Hooks - conditional hook calls in ScanReceiptScreen

  Line 1583 `const captureBtnScale = useRef(...)` is called AFTER two early return
  statements (lines 1480-1517). This violates the requirement that hooks must be called
  in the same order on every render.

  Render sequence:
  - Path A (permission loading/denied): Calls 10 hooks, returns early at line 1481/1491
  - Path B (permission granted): Calls 11 hooks including line 1583

  When the component re-renders with changed permission state, React detects the hook
  count changed from 10 to 11 and throws: "Rendered more hooks than during the previous render"

  **WHY IT HAPPENS NOW:** The new animation components (ProcessingScreen, SuccessScreen,
  QualityIndicators, StreakMilestoneCard) increased the complexity and re-render frequency,
  making the permission state changes trigger re-renders that expose this pre-existing bug.

  **ROOT CAUSE LOCATION:** Line 1583 in apps/find/screens/CoffeeStreak/ScanReceipt.tsx

fix: |
  Move the useRef hook call at line 1583 to BEFORE the early returns.

  Recommended placement: After line 1428 (after useCallback), before line 1430 (before function declarations)

  Change from:
  ```typescript
  // Line 1428
  }, [navigation, storeId, storeName]);

  const handleCapture = async () => {    // Line 1430
    ...

  // Line 1582 - Camera state
  const captureBtnScale = useRef(new Animated.Value(1)).current;  // WRONG LOCATION
  ```

  To:
  ```typescript
  // Line 1428
  }, [navigation, storeId, storeName]);

  const captureBtnScale = useRef(new Animated.Value(1)).current;  // MOVE HERE - BEFORE functions

  const handleCapture = async () => {    // THEN functions
    ...
  ```

  This ensures captureBtnScale is always initialized before any early returns occur.

files_changed: ["apps/find/screens/CoffeeStreak/ScanReceipt.tsx"]

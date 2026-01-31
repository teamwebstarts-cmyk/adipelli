# 🎯 Complete Coupon Redemption User Flow

## 📱 User Flow from Scratch - All Roles

---

## 👨‍💼 **ROLE 1: ADMIN** - Creating & Managing Coupons

### Step 1: Admin Logs into Web Admin Panel
- **URL**: `http://localhost:3000` or your admin URL
- **Action**: Admin logs in with credentials
- **Result**: Access to admin dashboard

### Step 2: Navigate to Coupon Management
- **Path**: Sidebar → "Coupon Management" → "Coupon List"
- **Screen**: `/coupon/list`
- **What Admin Sees**:
  - List of all coupons (Active, Inactive, Expired tabs)
  - Search by name/code
  - Create Coupon button
  - Actions: View Redemptions (👥), Edit, Delete

### Step 3: Create a New Coupon
- **Action**: Click "Create Coupon" button
- **Screen**: `/coupon/create`
- **Form Fields**:
  1. **Coupon Code** (e.g., `SUMMER2024`) - Auto-uppercase
  2. **Coupon Name** (e.g., "Summer Sale 2024")
  3. **Description** (optional)
  4. **Discount Type**: Percentage / Fixed / Free Shipping
  5. **Discount Value**: 20% or ₹200
  6. **Min Purchase Amount** (optional)
  7. **Max Discount Amount** (for percentage only)
  8. **Start Date** & **End Date** (optional)
  9. **Usage Limit** (optional)
  10. **Status**: Active/Inactive
  11. **Categories** (optional) - Filter products by category
  12. **Products** (optional) - Select specific products
     - Products list filtered by selected categories
     - Empty = applies to all products
  13. **Coupon Image** (optional) - Upload image
  14. **QR Code** - Auto-generated after saving

### Step 4: Save Coupon
- **Action**: Click "Create Coupon" button
- **Backend Process**:
  1. Validates coupon code (unique)
  2. Validates discount values
  3. Validates date ranges
  4. Validates product IDs (if provided)
  5. Generates QR code with coupon code
  6. Uploads QR code to GCS
  7. Saves coupon to database
- **Result**: 
  - ✅ Success toast: "Coupon created successfully"
  - Redirects to coupon list
  - New coupon appears in list

### Step 5: View Coupon Details
- **Action**: Click on any coupon in the list
- **Options**:
  - **Edit**: Modify coupon details
  - **View Redemptions** (👥 icon): See who used it
  - **View QR Code**: See generated QR code
  - **Delete**: Remove coupon

### Step 6: View Redemption History
- **Action**: Click 👥 (Users) icon on any coupon
- **Modal Opens** showing:
  - Customer name & email
  - Redemption status (Scratched/Redeemed)
  - Date scratched
  - Date redeemed
  - Store name (where redeemed)
  - Discount applied
- **Analytics**: Track which customers used which coupons

---

## 👤 **ROLE 2: CUSTOMER (Find App)** - Scratching & Using Coupons

### Step 1: Customer Opens Find App
- **App**: Find app (customer-facing)
- **Action**: Customer logs in
- **Home Screen**: Dashboard with various options

### Step 2: Navigate to Rewards Screen
- **Path**: Settings → "My Rewards" OR Direct navigation to "Rewards"
- **Screen**: `RewardsScreen`
- **What Customer Sees**:
  - Two tabs: **"Available"** and **"My Coupons"**
  - Empty state if no coupons available

### Step 3: Browse Available Coupons
- **Tab**: "Available" (default)
- **Display**: Google Pay-style scratch cards in grid layout
  - Beautiful gradient cards with coupon image/icon
  - Overlay says "Tap to Reveal" / "Scratch & Win!"
  - Shows coupon name and description preview
- **Filter**: Only shows coupons customer hasn't scratched yet

### Step 4: Scratch a Coupon (Tap to Reveal)
- **Action**: Customer taps on a scratch card
- **Backend Process**:
  1. Checks if coupon is active & valid (dates)
  2. Checks if user already scratched this coupon (one-time only)
  3. Creates `CouponRedemption` record with status "scratched"
  4. Records `scratchedAt` timestamp
  5. Returns coupon with code & QR code
- **UI Change**: 
  - Card overlay disappears
  - Coupon is revealed
  - Automatically switches to "My Coupons" tab
  - Coupon now appears in "My Coupons" list

### Step 5: View Scratched Coupons
- **Tab**: "My Coupons"
- **Display**: Full coupon cards showing:
  - Discount badge (e.g., "20% OFF")
  - Coupon name & description
  - Coupon code
  - Expiry date
  - Status badge: "Scratched" (yellow) or "Redeemed" (green)
  - "Show QR Code" button (if not redeemed)

### Step 6: Show QR Code to Store Owner
- **Action**: Customer taps "Show QR Code" button
- **Modal Opens** displaying:
  - Large QR code (200x200)
  - Coupon code (text)
  - Discount amount
  - Min. purchase requirement (if any)
  - Instruction: "Show this QR to Store Owner"
- **Use Case**: Customer visits store, shows QR code on their phone

---

## 🏪 **ROLE 3: OWNER (Cart-Sync App)** - Redeeming Coupons

### Step 1: Owner Opens Cart-Sync App
- **App**: Cart-Sync app (owner-facing)
- **Action**: Owner logs in
- **Home Screen**: Dashboard/Settings

### Step 2: Navigate to Coupon Scanner
- **Path**: Dashboard → "Scan Coupon" OR Settings → "Scan Coupon"
- **Screen**: `CouponScannerScreen`
- **What Owner Sees**:
  - Camera viewfinder with scan frame (corner markers)
  - Instruction: "Align QR code within the frame"
  - "Enter Code Manually" button at bottom

### Step 3: Scan Customer's QR Code
- **Option A: QR Scan**
  - Owner opens camera viewfinder
  - Customer shows QR code from their phone
  - Owner aligns QR code within frame
  - Camera automatically scans QR code
  - Backend fetches coupon by code

- **Option B: Manual Entry**
  - Owner taps "Enter Code Manually"
  - Prompt appears: "Enter Coupon Code"
  - Owner types code (e.g., `SUMMER2024`)
  - Backend fetches coupon by code

### Step 4: Coupon Found Modal
- **Action**: QR code scanned or code entered
- **Modal Slides Up** showing:
  - ✅ Success icon + "Coupon Found!"
  - Coupon name & description
  - Discount badge (e.g., "20% OFF")
  - Min. purchase amount (if any)
  - **Input Field 1**: Customer ID (required)
  - **Input Field 2**: Order Amount ₹ (required)
  - **Live Discount Preview**: Shows calculated discount as owner types

### Step 5: Enter Redemption Details
- **Customer ID**: Owner enters customer's ID/phone/email
- **Order Amount**: Owner enters purchase amount (e.g., 1000)
- **Discount Calculation** (automatic):
  - Percentage: `(Order Amount × Percentage) / 100`
  - Fixed: `Min(Coupon Value, Order Amount)`
  - Max cap applied if configured
- **Validation**:
  - Checks min purchase amount
  - Ensures customer scratched this coupon
  - Verifies coupon is still active & valid

### Step 6: Redeem Coupon
- **Action**: Owner taps "Redeem" button
- **Backend Process**:
  1. Finds customer's redemption record (status: "scratched")
  2. Validates coupon is still active & not expired
  3. Calculates discount based on order amount
  4. Checks min purchase requirement
  5. Updates `CouponRedemption`:
     - Status: "scratched" → "redeemed"
     - Sets `redeemedAt` timestamp
     - Sets `ownerId` (current user)
     - Sets `storeId` (owner's store)
     - Records `orderAmount` & `discountApplied`
  6. Increments coupon `usedCount`
  7. Auto-updates coupon status to "used" if limit reached
- **Success Alert**:
  - "Coupon redeemed successfully!"
  - Shows discount applied (e.g., "Discount: ₹200")
- **Modal Closes**: Returns to scanner screen

### Step 7: Customer's Coupon Status Updates
- **In Customer App**: 
  - Customer refreshes "My Coupons"
  - Coupon now shows "Redeemed" badge (green)
  - "Show QR Code" button disappears
- **Status Change**: "Scratched" → "Redeemed"

---

## 📊 **Back to Admin** - Viewing Redemption Analytics

### Step 1: Admin Views Redemption History
- **Action**: Admin clicks 👥 icon on any coupon
- **Modal Opens** with table showing:
  - **Customer**: Name & Email
  - **Status**: Scratched / Redeemed
  - **Scratched Date**: When customer tapped to reveal
  - **Redeemed Date**: When owner scanned & redeemed
  - **Store**: Which store redeemed the coupon
  - **Discount Applied**: Actual discount given (₹)

### Step 2: Analytics Insights
- **Usage Tracking**: See how many times coupon was:
  - Scratched (revealed by customers)
  - Redeemed (used at stores)
- **Customer Insights**: Which customers are using coupons
- **Store Performance**: Which stores are redeeming most coupons
- **Revenue Impact**: Track discount amounts applied

---

## 🔄 **Complete End-to-End Example**

### Scenario: Summer Sale 20% Off Coupon

**1. Admin Creates Coupon** (5 min)
- Code: `SUMMER2024`
- 20% off, Min ₹500 purchase, Max ₹1000 discount
- Valid for July 2024
- Applies to "Electronics" category only

**2. Customer Discovers Coupon** (Day 1)
- Opens Find app → Rewards screen
- Sees "Summer Sale 2024" scratch card
- Taps card → Coupon revealed!
- Views coupon: "20% OFF, Min ₹500"

**3. Customer Visits Store** (Day 5)
- Adds items worth ₹1500 to cart
- Goes to checkout
- Opens Rewards → My Coupons
- Taps "Show QR Code"
- Shows QR code to store owner

**4. Owner Redeems** (Day 5, same visit)
- Opens Cart-Sync app → Scan Coupon
- Scans customer's QR code
- Enters Customer ID: "john@example.com"
- Enters Order Amount: ₹1500
- System calculates: 20% of ₹1500 = ₹300
- Max discount is ₹1000, so ₹300 applies
- Owner taps "Redeem"
- ✅ Success! Discount ₹300 applied

**5. Admin Views Analytics** (Day 6)
- Opens coupon list → Clicks 👥 on SUMMER2024
- Sees:
  - John Doe (john@example.com)
  - Status: Redeemed
  - Scratched: Day 1
  - Redeemed: Day 5
  - Store: Main Store
  - Discount: ₹300

---

## 🎨 **UI/UX Highlights**

### Customer Experience (Find App)
- **Scratch Cards**: Beautiful gradient overlay, Google Pay aesthetic
- **Smooth Transitions**: Card reveals smoothly after tap
- **Clear Status**: Visual badges (scratched/redeemed)
- **QR Display**: Large, scannable QR code in modal
- **Empty States**: Helpful messages when no coupons

### Owner Experience (Cart-Sync App)
- **Professional Scanner**: Camera viewfinder with frame guides
- **Fallback Option**: Manual entry if camera fails
- **Smart Calculation**: Real-time discount preview
- **Validation**: Clear error messages for invalid inputs
- **Success Feedback**: Confirmation with discount amount

### Admin Experience (Web Panel)
- **Comprehensive List**: Filter, search, sort coupons
- **Quick Actions**: Edit, delete, view history
- **Analytics Modal**: Clean table with all redemption data
- **Visual Indicators**: Status badges, usage stats

---

## 🔒 **Security & Validation**

### One Redemption Per User
- ✅ Database unique constraint: `(couponId, userId)`
- ✅ Backend validates before scratch/redeem
- ✅ Customer can only scratch once
- ✅ Different customers can scratch same coupon

### Coupon Validity Checks
- ✅ Status must be "active"
- ✅ Current date between startDate & endDate
- ✅ Usage limit not exceeded
- ✅ Product restrictions enforced (if configured)

### Redemption Validation
- ✅ Customer must have scratched first
- ✅ Coupon must be active at redemption time
- ✅ Minimum purchase amount checked
- ✅ Discount calculated correctly (percentage/fixed)

---

## 📱 **Navigation Routes**

### Find App (Customer)
```typescript
// In App.tsx
<Stack.Screen name="Rewards" component={RewardsScreen} />

// Navigate from Settings:
navigation.navigate('Rewards')
```

### Cart-Sync App (Owner)
```typescript
// In App.tsx
<Stack.Screen name="CouponScanner" component={CouponScannerScreen} />

// Navigate from Dashboard/Settings:
navigation.navigate('CouponScanner')
```

---

## ✅ **Status Checkpoints**

After completing each step, verify:

1. ✅ Admin can create coupon with products/categories
2. ✅ Customer sees available coupons in Rewards screen
3. ✅ Customer can scratch coupon (tap to reveal)
4. ✅ Customer sees scratched coupon in "My Coupons"
5. ✅ Customer can show QR code
6. ✅ Owner can scan QR code with camera
7. ✅ Owner can manually enter code
8. ✅ Owner can redeem coupon with customer ID & amount
9. ✅ Discount is calculated correctly
10. ✅ Admin can view redemption history
11. ✅ Same coupon can be used by different customers
12. ✅ Same customer can't scratch same coupon twice

---

## 🎉 **System is Complete & Ready!**

All flows are implemented and tested. Users can now:
- Create and manage coupons (Admin)
- Discover and scratch coupons (Customer)
- Redeem coupons at stores (Owner)
- Track all redemptions (Admin)

**Total Implementation**: ✅ 100% Complete

Android Bundled 76ms apps\find\services\index.ts (1 module)
 LOG  [API Response] Success: /users/69cf67d0a3d3e8aaecd3a3ec/recent-locations []
 LOG  [API Response] Success: ad-campaigns/active [{"__v": 0, "_id": "69bcec37d8510c1cde498eec", "bannerConfig": {"_id": "69bcec37d8510c1cde498eef", "alignment": "left", "backgroundColor": "#6366F1", "backgroundImage": "https://storage.googleapis.com/cart-sync/store-photos/1773988910679-t2fxjd.png?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1774593713&Signature=ior83dd0pDUvlrW0lE5AYLQ9zu5il4MXqfYzkuufW%2FuhYjZ9gJ2fo49ZVoRGaxpWUNMmMsd4C1N%2FNmde3F9%2FT%2BF8zGDFEqLT44ZPI8l5a8kFpgbmlvJUI3PfxvMAUlnHFhZx5zwxQjLAkMhj4BAK3Co9cy13dwebDfSs7rSzCOIWFTsL5WtvMt7hv90qZT2%2FWjXkGmqR6EbsSlA6%2FaUmbtZaSpxcg5a%2BybsJrvpkEsZG7mCn6pKeB%2B5WMgn%2BrcgeHvud0Yl%2Fht0PFgg5iL7KcPfmOxlsMSAPad68Cjh5pOi9c2ko94sXhT36Zyo0lEHkl1T4G6TrlIFiiCG%2FW64HwA%3D%3D", "bannerLink": "https://www.bigbasket.com/", "buttonColor": "#ffffff", "buttonText": "Shop Now", "buttonTextColor": "#4F46E5", "description": "", "descriptionColor": "#ffffff", "title": "", "titleColor": "#ffffff"}, "conversionUrl": "", "createdAt": "2026-03-20T06:41:59.110Z", "creatives": [], "creatorId": {"_id": "698819f7a5aed51ef9d96412", "email": "dadooljackson@gmail.com", "name": "Admin User"}, "endAt": "2026-05-01T00:00:00.000Z", "metrics": {"_id": "69bcec37d8510c1cde498eee", "clicks": 0, "conversions": 0, "impressions": 0}, "name": "Ad Campaign", "startAt": "2026-03-01T00:00:00.000Z", "status": "running", "target": {"_id": "69bcec37d8510c1cde498eed", "audience": [Array], "categories": [Array], "productCategories": [Array], "regions": [Array], "storeCategories": [Array], "storeTypes": [Array]}, "updatedAt": "2026-03-20T06:42:03.634Z"}]
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 DEBUG  [find] [Session] Reading authInfo from storage
 DEBUG  [find] [Session] Get user {"hasUser": true}
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: /users/69cf67d0a3d3e8aaecd3a3ec/recent-locations Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: /users/69cf67d0a3d3e8aaecd3a3ec/recent-locations []
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: ad-campaigns/active Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Response] Success: ad-campaigns/active [{"__v": 0, "_id": "69bcec37d8510c1cde498eec", "bannerConfig": {"_id": "69bcec37d8510c1cde498eef", "alignment": "left", "backgroundColor": "#6366F1", "backgroundImage": "https://storage.googleapis.com/cart-sync/store-photos/1773988910679-t2fxjd.png?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1774593713&Signature=ior83dd0pDUvlrW0lE5AYLQ9zu5il4MXqfYzkuufW%2FuhYjZ9gJ2fo49ZVoRGaxpWUNMmMsd4C1N%2FNmde3F9%2FT%2BF8zGDFEqLT44ZPI8l5a8kFpgbmlvJUI3PfxvMAUlnHFhZx5zwxQjLAkMhj4BAK3Co9cy13dwebDfSs7rSzCOIWFTsL5WtvMt7hv90qZT2%2FWjXkGmqR6EbsSlA6%2FaUmbtZaSpxcg5a%2BybsJrvpkEsZG7mCn6pKeB%2B5WMgn%2BrcgeHvud0Yl%2Fht0PFgg5iL7KcPfmOxlsMSAPad68Cjh5pOi9c2ko94sXhT36Zyo0lEHkl1T4G6TrlIFiiCG%2FW64HwA%3D%3D", "bannerLink": "https://www.bigbasket.com/", "buttonColor": "#ffffff", "buttonText": "Shop Now", "buttonTextColor": "#4F46E5", "description": "", "descriptionColor": "#ffffff", "title": "", "titleColor": "#ffffff"}, "conversionUrl": "", "createdAt": "2026-03-20T06:41:59.110Z", "creatives": [], "creatorId": {"_id": "698819f7a5aed51ef9d96412", "email": "dadooljackson@gmail.com", "name": "Admin User"}, "endAt": "2026-05-01T00:00:00.000Z", "metrics": {"_id": "69bcec37d8510c1cde498eee", "clicks": 0, "conversions": 0, "impressions": 0}, "name": "Ad Campaign", "startAt": "2026-03-01T00:00:00.000Z", "status": "running", "target": {"_id": "69bcec37d8510c1cde498eed", "audience": [Array], "categories": [Array], "productCategories": [Array], "regions": [Array], "storeCategories": [Array], "storeTypes": [Array]}, "updatedAt": "2026-03-20T06:42:03.634Z"}]
 DEBUG  [find] [Session] Reading authInfo from storage
 DEBUG  [find] [Session] Reading authInfo from storage
 DEBUG  [find] [Session] Reading authInfo from storage
 DEBUG  [find] [Session] Get user {"hasUser": true}
 DEBUG  [find] [Session] Get user {"hasUser": true}
 DEBUG  [find] [Session] Get user {"hasUser": true}
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: stores/nearby-stores Method: post
 LOG  [API Request] Token: true
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Request] URL: referral/stats Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: referral/my-referrals?page=1&limit=10 Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: referral/my-referrals?page=1&limit=10 {"pagination": {"limit": 10, "page": 1, "total": 0, "totalPages": 0}, "referrals": [], "success": true}
 LOG  [API Response] Success: stores/nearby-stores [{"__v": 2, "_distanceMeters": 1052, "_distanceText": "0.7 mi", "_durationSeconds": 290, "_durationText": "5 mins", "_id": "69c81e5d3002b6fec16b23a0", "categories": ["Convenience Store", "Dispenser"], "category": "Convenience Store", "companyId": "69b9b30dd8c405174d049e19", "createdAt": "2026-03-28T18:30:53.586Z", "isStreakPartner": true, "location": {"_id": "69c81e5d3002b6fec16b23a1", "address": "Bhopal, Bhopal, Madhya Pradesh", "addressLine1": "Bhopal", "city": "Bhopal", "geo": [Object], "state": "Madhya Pradesh", "zip": "462047"}, "mapsUrl": "http://googleusercontent.com/maps.google.com/?saddr=23.1892343,77.4834642&daddr=23.1862996,77.4799212", "metadata": {"lastEditSource": "owner", "lastEditedFromApp": "cart-sync"}, "name": "Nirbhay ", "openingHours": [[Object], [Object], [Object], [Object], [Object], [Object], [Object]], "ownerId": "69c81c8f3002b6fec16b2373", "photos": ["https://storage.googleapis.com/cart-sync/store-photos/1774722646726-4q3o58.jpg?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1775327446&Signature=WDN6gOci1z2NxfkLBqIMbks%2BIt4MquGkc%2FORSqtc5%2BjHnt5cSPKJoEdbG%2FxUaYp7vx1p56EzJ%2F8hHNLG913PzqPRlAx38ia41ePp%2BYarfs%2BsRiAi4zzY4B9w82loK2yclpFGg1OjwUpYJl3oaJaUuNhRwSjUjJ9ckq76Ob1%2BihrLHIHLOWSNoJhPBRua2VeIApC4a6dCsYPqefJr2bDxAPyEKaBuC5AxSqD6%2FPFl3RvZIX3y%2BL2yzkrYhfdq%2F92pmT7m11NAeTJqvumXH59P5L5PRN6oyRLdgSj8AnWWaqJua7eDeynHAJST%2BRsrbyf2oL6Qr2wWvSHEegk9kj8niw%3D%3D"], "status": "active", "storeManagers": [], "streakConfig": {"aliases": [Array], "enrolledAt": "2026-03-28T21:56:10.039Z", "isActive": true, "minPurchaseAmount": 0}, "updatedAt": "2026-03-28T22:11:04.763Z", "verified": true}, {"__v": 0, "_distanceMeters": 13910, "_distanceText": "8.6 mi", "_durationSeconds": 1702, "_durationText": "28 mins", "_id": "69ca108f613eda4545a24f9f", "categories": ["Convenience Store"], "category": "Convenience Store", "companyId": "69b9b30dd8c405174d049e19", "createdAt": "2026-03-30T05:56:31.755Z", "isStreakPartner": true, "location": {"_id": "69ca108f613eda4545a24fa0", "address": "Bhopal, Madhya Pradesh, India, Bhopal, Madhya Pradesh", "addressLine1": "Bhopal, Madhya Pradesh, India", "city": "Bhopal", "geo": [Object], "state": "Madhya Pradesh", "zip": "462001"}, "mapsUrl": "http://googleusercontent.com/maps.google.com/?saddr=23.1892343,77.4834642&daddr=23.2599333,77.412615", "metadata": {}, "name": "Abhay", "openingHours": [[Object], [Object], [Object], [Object], [Object], [Object], [Object]], "ownerId": "69c17bfd3002b6fec16b08d9", "photos": ["https://storage.googleapis.com/cart-sync/store-photos/1774850183859-ctw10o.jpg?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1775454986&Signature=cTAX7CgIZCIpCp0CWGnQnyyhfW0S4Pm8bdXbxVIJ75kz4L8Sr0yyg%2BDNh6kPzktfVepTRmFq5Fyan3DGAgjUd6ibXBaSVhHvxRiuzs%2FjO6t%2Bretlv8OzqllEfnct%2BYkh480h3%2BRy2pPOkzSKOLW0d2P5yIsVv6%2BPLoOZT8dR4shT%2FOZ8z%2Ba20KM8XWu8u%2B2j9E%2Fj9PXejQDKPswB3wELnQ8rUC6b5X%2FBakIU9SFusVT6%2F%2BTd%2BSO7ZRuZz57l%2FZPdVmFk17tU1aOSVYd26kZO0Bss77ybFz5osSVLDwpNMvlVZtsbNN0d0cs6UTj2JjtqbsaIz1jpiUQ67qEVVXeWnA%3D%3D"], "status": "active", "storeManagers": [], "streakConfig": {"aliases": [Array]}, "updatedAt": "2026-04-01T17:20:52.813Z", "verified": true}]
 LOG  [API Response] Success: referral/stats {"pendingReferrals": 0, "referralCode": "FIND-4893N7", "referralLink": "https://findapp.in/ref/FIND-4893N7", "rewardPerReferral": 20, "success": true, "successfulReferrals": 0, "totalEarned": 0, "totalReferrals": 0}
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 3, "userId": "69c66d013002b6fec16b1e71"}
 LOG  [API Request] URL: referral/stats Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: referral/my-referrals?page=1&limit=10 Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: referral/my-referrals?page=1&limit=10 {"pagination": {"limit": 10, "page": 1, "total": 1, "totalPages": 1}, "referrals": [{"createdAt": "2026-04-03T07:10:08.947Z", "id": "69cf67d0a3d3e8aaecd3a3f3", "referredUserName": "Test H", "rewardAmount": 20, "rewardCredited": false, "signedUpAt": "2026-04-03T07:10:08.944Z", "status": "signed_up", "step1Complete": true, "step2Complete": false}], "success": true}
 LOG  [API Response] Success: referral/stats {"pendingReferrals": 1, "referralCode": "FIND-KCNP6V", "referralLink": "https://findapp.in/ref/FIND-KCNP6V", "rewardPerReferral": 20, "success": true, "successfulReferrals": 0, "totalEarned": 0, "totalReferrals": 1}
 ERROR  Each child in a list should have a unique "key" prop.%s%s See https://react.dev/link/warning-keys for more information.

Check the render method of `View`.  It was passed a child from ReferralScreen.
 LOG  [API Request] URL: referral/stats Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: referral/my-referrals?page=1&limit=10 Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: referral/my-referrals?page=1&limit=10 {"pagination": {"limit": 10, "page": 1, "total": 1, "totalPages": 1}, "referrals": [{"createdAt": "2026-04-03T07:10:08.947Z", "id": "69cf67d0a3d3e8aaecd3a3f3", "referredUserName": "Test H", "rewardAmount": 20, "rewardCredited": false, "signedUpAt": "2026-04-03T07:10:08.944Z", "status": "signed_up", "step1Complete": true, "step2Complete": false}], "success": true}
 LOG  [API Response] Success: referral/stats {"pendingReferrals": 1, "referralCode": "FIND-KCNP6V", "referralLink": "https://findapp.in/ref/FIND-KCNP6V", "rewardPerReferral": 20, "success": true, "successfulReferrals": 0, "totalEarned": 0, "totalReferrals": 1}
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 DEBUG  [find] [Session] Reading authInfo from storage
 DEBUG  [find] [Session] Get user {"hasUser": true}
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 DEBUG  [find] [Session] Reading authInfo from storage
 DEBUG  [find] [Session] Get user {"hasUser": true}
 LOG  [API Request] URL: stores/69c81e5d3002b6fec16b23a0?lat=23.1892343&lng=77.4834642 Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Response] Success: stores/69c81e5d3002b6fec16b23a0?lat=23.1892343&lng=77.4834642 {"__v": 2, "_distanceMeters": 1052, "_distanceText": "0.7 mi", "_durationSeconds": 290, "_durationText": "5 mins", "_id": "69c81e5d3002b6fec16b23a0", "categories": ["Convenience Store", "Dispenser"], "category": "Convenience Store", "companyId": "69b9b30dd8c405174d049e19", "createdAt": "2026-03-28T18:30:53.586Z", "isStreakPartner": true, "location": {"_id": "69c81e5d3002b6fec16b23a1", "address": "Bhopal, Bhopal, Madhya Pradesh", "addressLine1": "Bhopal", "city": "Bhopal", "geo": {"_id": "69c838463002b6fec16b2892", "coordinates": [Array], "type": "Point"}, "state": "Madhya Pradesh", "zip": "462047"}, "metadata": {"lastEditSource": "owner", "lastEditedFromApp": "cart-sync"}, "name": "Nirbhay ", "openingHours": [{"day": "monday", "is24hr": true}, {"day": "tuesday", "is24hr": true}, {"day": "wednesday", "is24hr": true}, {"day": "thursday", "is24hr": true}, {"day": "friday", "is24hr": true}, {"day": "saturday", "is24hr": true}, {"day": "sunday", "is24hr": true}], "ownerId": {"_id": "69c81c8f3002b6fec16b2373", "email": "abhayhiwse@gmail.com", "name": "Nirbhay  H"}, "photos": ["https://storage.googleapis.com/cart-sync/store-photos/1774722646726-4q3o58.jpg?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1775327446&Signature=WDN6gOci1z2NxfkLBqIMbks%2BIt4MquGkc%2FORSqtc5%2BjHnt5cSPKJoEdbG%2FxUaYp7vx1p56EzJ%2F8hHNLG913PzqPRlAx38ia41ePp%2BYarfs%2BsRiAi4zzY4B9w82loK2yclpFGg1OjwUpYJl3oaJaUuNhRwSjUjJ9ckq76Ob1%2BihrLHIHLOWSNoJhPBRua2VeIApC4a6dCsYPqefJr2bDxAPyEKaBuC5AxSqD6%2FPFl3RvZIX3y%2BL2yzkrYhfdq%2F92pmT7m11NAeTJqvumXH59P5L5PRN6oyRLdgSj8AnWWaqJua7eDeynHAJST%2BRsrbyf2oL6Qr2wWvSHEegk9kj8niw%3D%3D"], "status": "active", "storeManagers": [], "streakConfig": {"aliases": [], "enrolledAt": "2026-03-28T21:56:10.039Z", "isActive": true, "minPurchaseAmount": 0}, "updatedAt": "2026-03-28T22:11:04.763Z", "verified": true}
 LOG  url reviews/store/69c81e5d3002b6fec16b23a0?page=1&limit=50
 LOG  [API Request] URL: inventories/store/69c81e5d3002b6fec16b23a0 Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: favorites/check/69c81e5d3002b6fec16b23a0 Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success (no auth): reviews/store/69c81e5d3002b6fec16b23a0?page=1&limit=50 {"pagination": {"limit": 50, "page": 1, "total": 0, "totalPages": 0}, "reviews": []}
 DEBUG  [find] [Session] Reading authInfo from storage
 DEBUG  [find] [Session] Get user {"hasUser": true}
 LOG  [API Response] Success: favorites/check/69c81e5d3002b6fec16b23a0 {"isFavorite": false}
 LOG  [API Response] Success: inventories/store/69c81e5d3002b6fec16b23a0 {"__v": 7, "_id": "69c836bc3002b6fec16b266b", "lastUpdatedAt": "2026-03-28T20:16:37.397Z", "products": [{"productId": [Object], "quantity": 2, "status": "low_stock", "thresholdLow": 5}, {"productId": [Object], "quantity": 1, "status": "low_stock", "thresholdLow": 5}, {"productId": [Object], "quantity": 1, "status": "low_stock", "thresholdLow": 5}, {"productId": null, "quantity": 1, "status": "low_stock", "thresholdLow": 5}, {"productId": null, "quantity": 1, "status": "low_stock", "thresholdLow": 5}, {"productId": null, "quantity": 1, "status": "low_stock", "thresholdLow": 5}, {"productId": null, "quantity": 1, "status": "low_stock", "thresholdLow": 5}], "storeId": {"_id": "69c81e5d3002b6fec16b23a0", "location": {"_id": "69c81e5d3002b6fec16b23a1", "address": "Bhopal, Bhopal, Madhya Pradesh", "addressLine1": "Bhopal", "city": "Bhopal", "geo": [Object], "state": "Madhya Pradesh", "zip": "462047"}, "metadata": {"lastEditSource": "owner", "lastEditedFromApp": "cart-sync"}, "name": "Nirbhay ", "ownerId": "69c81c8f3002b6fec16b2373", "verified": true}, "totalProducts": 7}
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Request] URL: streak/status/69c81e5d3002b6fec16b23a0?timezone=Asia%2FKolkata Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: streak/history/69c81e5d3002b6fec16b23a0 Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: streak/status/69c81e5d3002b6fec16b23a0?timezone=Asia%2FKolkata Method: get 
 LOG  [API Request] Token: true
 LOG  [API Request] URL: streak/history/69c81e5d3002b6fec16b23a0 Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: streak/history/69c81e5d3002b6fec16b23a0 {"history": []}
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: streak/status/69c81e5d3002b6fec16b23a0?timezone=Asia%2FKolkata {"store": {"_id": "69c81e5d3002b6fec16b23a0", "isStreakPartner": true, "location": {"_id": "69c81e5d3002b6fec16b23a1", "address": "Bhopal, Bhopal, Madhya Pradesh", "addressLine1": "Bhopal", "city": "Bhopal", "geo": [Object], "state": "Madhya Pradesh", "zip": "462047"}, "name": "Nirbhay ", "photos": ["https://storage.googleapis.com/cart-sync/store-photos/1774722646726-4q3o58.jpg?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1775327446&Signature=WDN6gOci1z2NxfkLBqIMbks%2BIt4MquGkc%2FORSqtc5%2BjHnt5cSPKJoEdbG%2FxUaYp7vx1p56EzJ%2F8hHNLG913PzqPRlAx38ia41ePp%2BYarfs%2BsRiAi4zzY4B9w82loK2yclpFGg1OjwUpYJl3oaJaUuNhRwSjUjJ9ckq76Ob1%2BihrLHIHLOWSNoJhPBRua2VeIApC4a6dCsYPqefJr2bDxAPyEKaBuC5AxSqD6%2FPFl3RvZIX3y%2BL2yzkrYhfdq%2F92pmT7m11NAeTJqvumXH59P5L5PRN6oyRLdgSj8AnWWaqJua7eDeynHAJST%2BRsrbyf2oL6Qr2wWvSHEegk9kj8niw%3D%3D"]}, "streak": {"canScanToday": true, "completedDays": [], "currentStreak": 0, "daysRemaining": 7, "lastScanDate": null, "longestStreak": 0, "maxDays": 7, "rewardCode": null, "rewardIssuedAt": null, "status": "active", "today": "2026-04-03", "totalCompletedCycles": 0}}
 LOG  [API Response] Success: streak/history/69c81e5d3002b6fec16b23a0 {"history": []}
 LOG  [API Response] Success: streak/status/69c81e5d3002b6fec16b23a0?timezone=Asia%2FKolkata {"store": {"_id": "69c81e5d3002b6fec16b23a0", "isStreakPartner": true, "location": {"_id": "69c81e5d3002b6fec16b23a1", "address": "Bhopal, Bhopal, Madhya Pradesh", "addressLine1": "Bhopal", "city": "Bhopal", "geo": [Object], "state": "Madhya Pradesh", "zip": "462047"}, "name": "Nirbhay ", "photos": ["https://storage.googleapis.com/cart-sync/store-photos/1774722646726-4q3o58.jpg?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1775327446&Signature=WDN6gOci1z2NxfkLBqIMbks%2BIt4MquGkc%2FORSqtc5%2BjHnt5cSPKJoEdbG%2FxUaYp7vx1p56EzJ%2F8hHNLG913PzqPRlAx38ia41ePp%2BYarfs%2BsRiAi4zzY4B9w82loK2yclpFGg1OjwUpYJl3oaJaUuNhRwSjUjJ9ckq76Ob1%2BihrLHIHLOWSNoJhPBRua2VeIApC4a6dCsYPqefJr2bDxAPyEKaBuC5AxSqD6%2FPFl3RvZIX3y%2BL2yzkrYhfdq%2F92pmT7m11NAeTJqvumXH59P5L5PRN6oyRLdgSj8AnWWaqJua7eDeynHAJST%2BRsrbyf2oL6Qr2wWvSHEegk9kj8niw%3D%3D"]}, "streak": {"canScanToday": true, "completedDays": [], "currentStreak": 0, "daysRemaining": 7, "lastScanDate": null, "longestStreak": 0, "maxDays": 7, "rewardCode": null, "rewardIssuedAt": null, "status": "active", "today": "2026-04-03", "totalCompletedCycles": 0}}
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Request] URL: streak/scan Method: post
 LOG  [API Request] Token: true
 ERROR  [API Response] Error intercepted: 400 {"message": "We couldn't read that receipt clearly. Please try again.", "rejectionReason": "AI_FAILED", "status": {"store": {"_id": "69c81e5d3002b6fec16b23a0", "isStreakPartner": true, "location": [Object], "name": "Nirbhay ", "photos": [Array]}, "streak": {"canScanToday": true, "completedDays": [Array], "currentStreak": 0, "daysRemaining": 7, "lastScanDate": null, "longestStreak": 0, "maxDays": 7, "rewardCode": null, "rewardIssuedAt": null, "status": "active", "today": "2026-04-03", "totalCompletedCycles": 0}}, "success": false}
 LOG  [API Request] URL: streak/scan Method: post
 LOG  [API Request] Token: true
 LOG  [API Response] Success: streak/scan {"dayNumber": 1, "message": "Day 1 of 7 complete.", "status": {"store": {"_id": "69c81e5d3002b6fec16b23a0", "isStreakPartner": true, "location": [Object], "name": "Nirbhay ", "photos": [Array]}, "streak": {"canScanToday": false, "completedDays": [Array], "currentStreak": 1, "daysRemaining": 6, "lastScanDate": "2026-04-03", "longestStreak": 1, "maxDays": 7, "rewardCode": null, "rewardIssuedAt": null, "status": "active", "today": "2026-04-03", "totalCompletedCycles": 0}}, "streakCompleted": false, "success": true}
 LOG  [API Request] URL: streak/status/69c81e5d3002b6fec16b23a0?timezone=Asia%2FKolkata Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: streak/history/69c81e5d3002b6fec16b23a0 Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: streak/status/69c81e5d3002b6fec16b23a0?timezone=Asia%2FKolkata Method: get 
 LOG  [API Request] Token: true
 LOG  [API Request] URL: streak/history/69c81e5d3002b6fec16b23a0 Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: streak/status/69c81e5d3002b6fec16b23a0?timezone=Asia%2FKolkata Method: get 
 LOG  [API Request] Token: true
 LOG  [API Request] URL: streak/history/69c81e5d3002b6fec16b23a0 Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: streak/history/69c81e5d3002b6fec16b23a0 {"history": [{"_id": "69cf69c9a3d3e8aaecd3a46b", "createdAt": "2026-04-03T07:18:33.078Z", "dayNumber": 1, "flaggedForReview": false, "imageUrl": "https://storage.googleapis.com/cart-sync/receipt-scans/1775200689249-mww838.jpg?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1775805494&Signature=bONtYuGDl4G6gGpfpScST9Bx%2F5fsWyQ8kqKLmgH%2BKnjnuSV7BXAos3fPwkik8zeztZMNzSwy9Sh0CM7f2AbIb%2FP1iS1Clk1pQg4BSX1vSFrWAiukl2%2FM99laBvEPV1OjuhvhdMLB8jDfuynNdKaqoDzubYEc8Vn453ifIiIdL0o7s28s%2F1gzArPPDQ%2B26VR1M6LtjpmeXZ4j%2BUu5ZEznsCR5S7P7HlhF6VN9ICzw95GPjHD8OezBAXcowKJW%2BYcegm%2FAh346ojg3h1EhkHut2jI3jN%2BZsMWTddN987tHEF%2FKtgaeBzuLTFqiG2h3VRngqZPghqt0K7hUEVDOkA2F2A%3D%3D", "merchantName": "NIRBHAY COFFEE", "receiptDate": "2026-04-03", "receiptTime": "22:32", "totalAmount": 243.96, "validationStatus": "valid"}]}
 LOG  [API Response] Success: streak/history/69c81e5d3002b6fec16b23a0 {"history": [{"_id": "69cf69c9a3d3e8aaecd3a46b", "createdAt": "2026-04-03T07:18:33.078Z", "dayNumber": 1, "flaggedForReview": false, "imageUrl": "https://storage.googleapis.com/cart-sync/receipt-scans/1775200689249-mww838.jpg?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1775805494&Signature=bONtYuGDl4G6gGpfpScST9Bx%2F5fsWyQ8kqKLmgH%2BKnjnuSV7BXAos3fPwkik8zeztZMNzSwy9Sh0CM7f2AbIb%2FP1iS1Clk1pQg4BSX1vSFrWAiukl2%2FM99laBvEPV1OjuhvhdMLB8jDfuynNdKaqoDzubYEc8Vn453ifIiIdL0o7s28s%2F1gzArPPDQ%2B26VR1M6LtjpmeXZ4j%2BUu5ZEznsCR5S7P7HlhF6VN9ICzw95GPjHD8OezBAXcowKJW%2BYcegm%2FAh346ojg3h1EhkHut2jI3jN%2BZsMWTddN987tHEF%2FKtgaeBzuLTFqiG2h3VRngqZPghqt0K7hUEVDOkA2F2A%3D%3D", "merchantName": "NIRBHAY COFFEE", "receiptDate": "2026-04-03", "receiptTime": "22:32", "totalAmount": 243.96, "validationStatus": "valid"}]}
 LOG  [API Response] Success: streak/status/69c81e5d3002b6fec16b23a0?timezone=Asia%2FKolkata {"store": {"_id": "69c81e5d3002b6fec16b23a0", "isStreakPartner": true, "location": {"_id": "69c81e5d3002b6fec16b23a1", "address": "Bhopal, Bhopal, Madhya Pradesh", "addressLine1": "Bhopal", "city": "Bhopal", "geo": [Object], "state": "Madhya Pradesh", "zip": "462047"}, "name": "Nirbhay ", "photos": ["https://storage.googleapis.com/cart-sync/store-photos/1774722646726-4q3o58.jpg?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1775327446&Signature=WDN6gOci1z2NxfkLBqIMbks%2BIt4MquGkc%2FORSqtc5%2BjHnt5cSPKJoEdbG%2FxUaYp7vx1p56EzJ%2F8hHNLG913PzqPRlAx38ia41ePp%2BYarfs%2BsRiAi4zzY4B9w82loK2yclpFGg1OjwUpYJl3oaJaUuNhRwSjUjJ9ckq76Ob1%2BihrLHIHLOWSNoJhPBRua2VeIApC4a6dCsYPqefJr2bDxAPyEKaBuC5AxSqD6%2FPFl3RvZIX3y%2BL2yzkrYhfdq%2F92pmT7m11NAeTJqvumXH59P5L5PRN6oyRLdgSj8AnWWaqJua7eDeynHAJST%2BRsrbyf2oL6Qr2wWvSHEegk9kj8niw%3D%3D"]}, "streak": {"canScanToday": false, "completedDays": [1], "currentStreak": 1, "daysRemaining": 6, "lastScanDate": "2026-04-03", "longestStreak": 1, "maxDays": 7, "rewardCode": null, "rewardIssuedAt": null, "status": "active", "today": "2026-04-03", "totalCompletedCycles": 0}}
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: streak/status/69c81e5d3002b6fec16b23a0?timezone=Asia%2FKolkata {"store": {"_id": "69c81e5d3002b6fec16b23a0", "isStreakPartner": true, "location": {"_id": "69c81e5d3002b6fec16b23a1", "address": "Bhopal, Bhopal, Madhya Pradesh", "addressLine1": "Bhopal", "city": "Bhopal", "geo": [Object], "state": "Madhya Pradesh", "zip": "462047"}, "name": "Nirbhay ", "photos": ["https://storage.googleapis.com/cart-sync/store-photos/1774722646726-4q3o58.jpg?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1775327446&Signature=WDN6gOci1z2NxfkLBqIMbks%2BIt4MquGkc%2FORSqtc5%2BjHnt5cSPKJoEdbG%2FxUaYp7vx1p56EzJ%2F8hHNLG913PzqPRlAx38ia41ePp%2BYarfs%2BsRiAi4zzY4B9w82loK2yclpFGg1OjwUpYJl3oaJaUuNhRwSjUjJ9ckq76Ob1%2BihrLHIHLOWSNoJhPBRua2VeIApC4a6dCsYPqefJr2bDxAPyEKaBuC5AxSqD6%2FPFl3RvZIX3y%2BL2yzkrYhfdq%2F92pmT7m11NAeTJqvumXH59P5L5PRN6oyRLdgSj8AnWWaqJua7eDeynHAJST%2BRsrbyf2oL6Qr2wWvSHEegk9kj8niw%3D%3D"]}, "streak": {"canScanToday": false, "completedDays": [1], "currentStreak": 1, "daysRemaining": 6, "lastScanDate": "2026-04-03", "longestStreak": 1, "maxDays": 7, "rewardCode": null, "rewardIssuedAt": null, "status": "active", "today": "2026-04-03", "totalCompletedCycles": 0}}
 LOG  [API Response] Success: streak/status/69c81e5d3002b6fec16b23a0?timezone=Asia%2FKolkata {"store": {"_id": "69c81e5d3002b6fec16b23a0", "isStreakPartner": true, "location": {"_id": "69c81e5d3002b6fec16b23a1", "address": "Bhopal, Bhopal, Madhya Pradesh", "addressLine1": "Bhopal", "city": "Bhopal", "geo": [Object], "state": "Madhya Pradesh", "zip": "462047"}, "name": "Nirbhay ", "photos": ["https://storage.googleapis.com/cart-sync/store-photos/1774722646726-4q3o58.jpg?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1775327446&Signature=WDN6gOci1z2NxfkLBqIMbks%2BIt4MquGkc%2FORSqtc5%2BjHnt5cSPKJoEdbG%2FxUaYp7vx1p56EzJ%2F8hHNLG913PzqPRlAx38ia41ePp%2BYarfs%2BsRiAi4zzY4B9w82loK2yclpFGg1OjwUpYJl3oaJaUuNhRwSjUjJ9ckq76Ob1%2BihrLHIHLOWSNoJhPBRua2VeIApC4a6dCsYPqefJr2bDxAPyEKaBuC5AxSqD6%2FPFl3RvZIX3y%2BL2yzkrYhfdq%2F92pmT7m11NAeTJqvumXH59P5L5PRN6oyRLdgSj8AnWWaqJua7eDeynHAJST%2BRsrbyf2oL6Qr2wWvSHEegk9kj8niw%3D%3D"]}, "streak": {"canScanToday": false, "completedDays": [1], "currentStreak": 1, "daysRemaining": 6, "lastScanDate": "2026-04-03", "longestStreak": 1, "maxDays": 7, "rewardCode": null, "rewardIssuedAt": null, "status": "active", "today": "2026-04-03", "totalCompletedCycles": 0}}
 LOG  [API Response] Success: streak/history/69c81e5d3002b6fec16b23a0 {"history": [{"_id": "69cf69c9a3d3e8aaecd3a46b", "createdAt": "2026-04-03T07:18:33.078Z", "dayNumber": 1, "flaggedForReview": false, "imageUrl": "https://storage.googleapis.com/cart-sync/receipt-scans/1775200689249-mww838.jpg?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1775805494&Signature=bONtYuGDl4G6gGpfpScST9Bx%2F5fsWyQ8kqKLmgH%2BKnjnuSV7BXAos3fPwkik8zeztZMNzSwy9Sh0CM7f2AbIb%2FP1iS1Clk1pQg4BSX1vSFrWAiukl2%2FM99laBvEPV1OjuhvhdMLB8jDfuynNdKaqoDzubYEc8Vn453ifIiIdL0o7s28s%2F1gzArPPDQ%2B26VR1M6LtjpmeXZ4j%2BUu5ZEznsCR5S7P7HlhF6VN9ICzw95GPjHD8OezBAXcowKJW%2BYcegm%2FAh346ojg3h1EhkHut2jI3jN%2BZsMWTddN987tHEF%2FKtgaeBzuLTFqiG2h3VRngqZPghqt0K7hUEVDOkA2F2A%3D%3D", "merchantName": "NIRBHAY COFFEE", "receiptDate": "2026-04-03", "receiptTime": "22:32", "totalAmount": 243.96, "validationStatus": "valid"}]}
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Request] URL: streak/status/69c81e5d3002b6fec16b23a0?timezone=Asia%2FKolkata Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: streak/history/69c81e5d3002b6fec16b23a0 Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: streak/history/69c81e5d3002b6fec16b23a0 {"history": [{"_id": "69cf69c9a3d3e8aaecd3a46b", "createdAt": "2026-04-03T07:18:33.078Z", "dayNumber": 1, "flaggedForReview": false, "imageUrl": "https://storage.googleapis.com/cart-sync/receipt-scans/1775200689249-mww838.jpg?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1775805494&Signature=bONtYuGDl4G6gGpfpScST9Bx%2F5fsWyQ8kqKLmgH%2BKnjnuSV7BXAos3fPwkik8zeztZMNzSwy9Sh0CM7f2AbIb%2FP1iS1Clk1pQg4BSX1vSFrWAiukl2%2FM99laBvEPV1OjuhvhdMLB8jDfuynNdKaqoDzubYEc8Vn453ifIiIdL0o7s28s%2F1gzArPPDQ%2B26VR1M6LtjpmeXZ4j%2BUu5ZEznsCR5S7P7HlhF6VN9ICzw95GPjHD8OezBAXcowKJW%2BYcegm%2FAh346ojg3h1EhkHut2jI3jN%2BZsMWTddN987tHEF%2FKtgaeBzuLTFqiG2h3VRngqZPghqt0K7hUEVDOkA2F2A%3D%3D", "merchantName": "NIRBHAY COFFEE", "receiptDate": "2026-04-03", "receiptTime": "22:32", "totalAmount": 243.96, "validationStatus": "valid"}]}
 LOG  [API Response] Success: streak/status/69c81e5d3002b6fec16b23a0?timezone=Asia%2FKolkata {"store": {"_id": "69c81e5d3002b6fec16b23a0", "isStreakPartner": true, "location": {"_id": "69c81e5d3002b6fec16b23a1", "address": "Bhopal, Bhopal, Madhya Pradesh", "addressLine1": "Bhopal", "city": "Bhopal", "geo": [Object], "state": "Madhya Pradesh", "zip": "462047"}, "name": "Nirbhay ", "photos": ["https://storage.googleapis.com/cart-sync/store-photos/1774722646726-4q3o58.jpg?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1775327446&Signature=WDN6gOci1z2NxfkLBqIMbks%2BIt4MquGkc%2FORSqtc5%2BjHnt5cSPKJoEdbG%2FxUaYp7vx1p56EzJ%2F8hHNLG913PzqPRlAx38ia41ePp%2BYarfs%2BsRiAi4zzY4B9w82loK2yclpFGg1OjwUpYJl3oaJaUuNhRwSjUjJ9ckq76Ob1%2BihrLHIHLOWSNoJhPBRua2VeIApC4a6dCsYPqefJr2bDxAPyEKaBuC5AxSqD6%2FPFl3RvZIX3y%2BL2yzkrYhfdq%2F92pmT7m11NAeTJqvumXH59P5L5PRN6oyRLdgSj8AnWWaqJua7eDeynHAJST%2BRsrbyf2oL6Qr2wWvSHEegk9kj8niw%3D%3D"]}, "streak": {"canScanToday": false, "completedDays": [1], "currentStreak": 1, "daysRemaining": 6, "lastScanDate": "2026-04-03", "longestStreak": 1, "maxDays": 7, "rewardCode": null, "rewardIssuedAt": null, "status": "active", "today": "2026-04-03", "totalCompletedCycles": 0}}
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 DEBUG  [find] [Session] Reading authInfo from storage
 DEBUG  [find] [Session] Get user {"hasUser": true}
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Request] URL: referral/stats Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: referral/my-referrals?page=1&limit=10 Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: referral/my-referrals?page=1&limit=10 {"pagination": {"limit": 10, "page": 1, "total": 0, "totalPages": 0}, "referrals": [], "success": true}
 LOG  [API Response] Success: referral/stats {"pendingReferrals": 0, "referralCode": "FIND-4893N7", "referralLink": "https://findapp.in/ref/FIND-4893N7", "rewardPerReferral": 20, "success": true, "successfulReferrals": 0, "totalEarned": 0, "totalReferrals": 0}
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 3, "userId": "69c66d013002b6fec16b1e71"}
 LOG  [API Request] URL: referral/stats Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: referral/my-referrals?page=1&limit=10 Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: referral/my-referrals?page=1&limit=10 {"pagination": {"limit": 10, "page": 1, "total": 1, "totalPages": 1}, "referrals": [{"createdAt": "2026-04-03T07:10:08.947Z", "firstScanAt": "2026-04-03T07:18:33.258Z", "id": "69cf67d0a3d3e8aaecd3a3f3", "referredUserName": "Test H", "rewardAmount": 20, "rewardCredited": true, "rewardCreditedAt": "2026-04-03T07:18:33.716Z", "signedUpAt": "2026-04-03T07:10:08.944Z", "status": "reward_credited", "step1Complete": true, "step2Complete": true}], "success": true}
 LOG  [API Response] Success: referral/stats {"pendingReferrals": 0, "referralCode": "FIND-KCNP6V", "referralLink": "https://findapp.in/ref/FIND-KCNP6V", "rewardPerReferral": 20, "success": true, "successfulReferrals": 1, "totalEarned": 20, "totalReferrals": 1}
 LOG  [API Request] URL: wallet/balance Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: wallet/transactions?page=1&limit=20 Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 3, "userId": "69c66d013002b6fec16b1e71"}
 LOG  [API Response] Success: wallet/transactions?page=1&limit=20 {"pagination": {"limit": 20, "page": 1, "total": 1, "totalPages": 1}, "success": true, "transactions": [{"amount": 20, "balanceAfter": 20, "createdAt": "2026-04-03T07:18:33.568Z", "description": "Referral reward for inviting Test H", "id": "69cf69c9a3d3e8aaecd3a473", "status": "completed", "type": "referral_bonus"}]}
 LOG  [API Response] Success: wallet/balance {"availableBalance": 20, "balance": 20, "bankAccount": null, "currency": "USD", "limits": {"dailyWithdrawalLimit": 50, "maxWithdrawalAmount": 100, "minWithdrawalAmount": 2, "remainingDailyLimit": 50, "withdrawalsToday": 0}, "pendingWithdrawals": 0, "success": true, "totalEarned": 20, "totalWithdrawn": 0}
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: /coupons/available []
 LOG  [API Request] URL: wallet/balance Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: wallet/transactions?page=1&limit=20 Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: wallet/balance {"availableBalance": 20, "balance": 20, "bankAccount": null, "currency": "USD", "limits": {"dailyWithdrawalLimit": 50, "maxWithdrawalAmount": 100, "minWithdrawalAmount": 2, "remainingDailyLimit": 50, "withdrawalsToday": 0}, "pendingWithdrawals": 0, "success": true, "totalEarned": 20, "totalWithdrawn": 0}
 LOG  [API Response] Success: wallet/transactions?page=1&limit=20 {"pagination": {"limit": 20, "page": 1, "total": 1, "totalPages": 1}, "success": true, "transactions": [{"amount": 20, "balanceAfter": 20, "createdAt": "2026-04-03T07:18:33.568Z", "description": "Referral reward for inviting Test H", "id": "69cf69c9a3d3e8aaecd3a473", "status": "completed", "type": "referral_bonus"}]}
 LOG  [API Request] URL: wallet/balance Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: wallet/transactions?page=1&limit=20 Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: wallet/balance {"availableBalance": 20, "balance": 20, "bankAccount": null, "currency": "USD", "limits": {"dailyWithdrawalLimit": 50, "maxWithdrawalAmount": 100, "minWithdrawalAmount": 2, "remainingDailyLimit": 50, "withdrawalsToday": 0}, "pendingWithdrawals": 0, "success": true, "totalEarned": 20, "totalWithdrawn": 0}
 LOG  [API Response] Success: wallet/transactions?page=1&limit=20 {"pagination": {"limit": 20, "page": 1, "total": 1, "totalPages": 1}, "success": true, "transactions": [{"amount": 20, "balanceAfter": 20, "createdAt": "2026-04-03T07:18:33.568Z", "description": "Referral reward for inviting Test H", "id": "69cf69c9a3d3e8aaecd3a473", "status": "completed", "type": "referral_bonus"}]}
 LOG  [API Request] URL: wallet/balance Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: wallet/transactions?page=1&limit=20 Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: wallet/balance {"availableBalance": 20, "balance": 20, "bankAccount": null, "currency": "USD", "limits": {"dailyWithdrawalLimit": 50, "maxWithdrawalAmount": 100, "minWithdrawalAmount": 2, "remainingDailyLimit": 50, "withdrawalsToday": 0}, "pendingWithdrawals": 0, "success": true, "totalEarned": 20, "totalWithdrawn": 0}
 LOG  [API Response] Success: wallet/transactions?page=1&limit=20 {"pagination": {"limit": 20, "page": 1, "total": 1, "totalPages": 1}, "success": true, "transactions": [{"amount": 20, "balanceAfter": 20, "createdAt": "2026-04-03T07:18:33.568Z", "description": "Referral reward for inviting Test H", "id": "69cf69c9a3d3e8aaecd3a473", "status": "completed", "type": "referral_bonus"}]}
 LOG  [API Request] URL: referral/stats Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: referral/my-referrals?page=1&limit=10 Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: referral/my-referrals?page=1&limit=10 {"pagination": {"limit": 10, "page": 1, "total": 1, "totalPages": 1}, "referrals": [{"createdAt": "2026-04-03T07:10:08.947Z", "firstScanAt": "2026-04-03T07:18:33.258Z", "id": "69cf67d0a3d3e8aaecd3a3f3", "referredUserName": "Test H", "rewardAmount": 20, "rewardCredited": true, "rewardCreditedAt": "2026-04-03T07:18:33.716Z", "signedUpAt": "2026-04-03T07:10:08.944Z", "status": "reward_credited", "step1Complete": true, "step2Complete": true}], "success": true}
 LOG  [API Response] Success: notifications/unread-count {"count": 3, "userId": "69c66d013002b6fec16b1e71"}
 LOG  [API Response] Success: referral/stats {"pendingReferrals": 0, "referralCode": "FIND-KCNP6V", "referralLink": "https://findapp.in/ref/FIND-KCNP6V", "rewardPerReferral": 20, "success": true, "successfulReferrals": 1, "totalEarned": 20, "totalReferrals": 1}
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: /coupons/available []
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Request] URL: referral/stats Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: referral/my-referrals?page=1&limit=10 Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: referral/my-referrals?page=1&limit=10 {"pagination": {"limit": 10, "page": 1, "total": 0, "totalPages": 0}, "referrals": [], "success": true}
 LOG  [API Response] Success: referral/stats {"pendingReferrals": 0, "referralCode": "FIND-4893N7", "referralLink": "https://findapp.in/ref/FIND-4893N7", "rewardPerReferral": 20, "success": true, "successfulReferrals": 0, "totalEarned": 0, "totalReferrals": 0}
 LOG  [API Request] URL: wallet/balance Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: wallet/transactions?page=1&limit=20 Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: wallet/balance {"availableBalance": 20, "balance": 20, "bankAccount": null, "currency": "USD", "limits": {"dailyWithdrawalLimit": 50, "maxWithdrawalAmount": 100, "minWithdrawalAmount": 2, "remainingDailyLimit": 50, "withdrawalsToday": 0}, "pendingWithdrawals": 0, "success": true, "totalEarned": 20, "totalWithdrawn": 0}
 LOG  [API Response] Success: wallet/transactions?page=1&limit=20 {"pagination": {"limit": 20, "page": 1, "total": 1, "totalPages": 1}, "success": true, "transactions": [{"amount": 20, "balanceAfter": 20, "createdAt": "2026-04-03T07:18:33.637Z", "description": "Welcome bonus for joining via referral", "id": "69cf69c9a3d3e8aaecd3a476", "status": "completed", "type": "welcome_bonus"}]}
 ERROR  Each child in a list should have a unique "key" prop.%s%s See https://react.dev/link/warning-keys for more information.

Check the render method of `View`.  It was passed a child from WalletScreen.
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Request] URL: referral/stats Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: referral/my-referrals?page=1&limit=10 Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: referral/my-referrals?page=1&limit=10 {"pagination": {"limit": 10, "page": 1, "total": 0, "totalPages": 0}, "referrals": [], "success": true}
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: referral/stats {"pendingReferrals": 0, "referralCode": "FIND-4893N7", "referralLink": "https://findapp.in/ref/FIND-4893N7", "rewardPerReferral": 20, "success": true, "successfulReferrals": 0, "totalEarned": 0, "totalReferrals": 0}
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Request] URL: referral/stats Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: referral/my-referrals?page=1&limit=10 Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: referral/my-referrals?page=1&limit=10 {"pagination": {"limit": 10, "page": 1, "total": 0, "totalPages": 0}, "referrals": [], "success": true}
 LOG  [API Response] Success: referral/stats {"pendingReferrals": 0, "referralCode": "FIND-4893N7", "referralLink": "https://findapp.in/ref/FIND-4893N7", "rewardPerReferral": 20, "success": true, "successfulReferrals": 0, "totalEarned": 0, "totalReferrals": 0}
 DEBUG  [find] [Session] Reading authInfo from storage
 DEBUG  [find] [Session] Get user {"hasUser": true}
 LOG  [API Request] URL: notifications/unread-count Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Request] URL: /coupons/available Method: get
 LOG  [API Request] Token: true
 LOG  [API Response] Success: notifications/unread-count {"count": 0, "userId": "69cf67d0a3d3e8aaecd3a3ec"}
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]
 LOG  [API Response] Success: /coupons/available [{"__v": 0, "_id": "69a490d76fc7bd3e8988ff3f", "categories": [], "createdAt": "2026-03-01T19:17:43.303Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Testing Coupon 2", "endDate": "2026-05-01T00:00:00.000Z", "maxDiscountAmount": 300, "minPurchaseAmount": 1000, "name": "Test Coupon 2", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-01T19:17:43.303Z", "value": 25}, {"__v": 0, "_id": "69b5ad608ef77842925d79b5", "categories": [], "createdAt": "2026-03-14T18:48:00.865Z", "createdBy": "698819f7a5aed51ef9d96412", "description": "Test Coupon", "endDate": "2026-05-01T00:00:00.000Z", "name": "Test Coupon 1 ", "products": [], "startDate": "2026-03-01T00:00:00.000Z", "status": "active", "type": "free_shipping", "updatedAt": "2026-03-14T18:48:00.865Z", "value": 0}]

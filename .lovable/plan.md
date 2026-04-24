

## Enhanced Notification System - Instagram/Facebook Style

### Overview
Transform the existing basic notification system into a rich, visual notification experience with real-time pop-ups, product images, and clear visual indicators across the app.

---

### Phase 1: Database Schema Enhancement

**Extend `notifications` table with new columns:**
```sql
ALTER TABLE notifications 
ADD COLUMN image_url text,
ADD COLUMN entity_type text, -- 'offer', 'trade', 'message', 'listing'
ADD COLUMN entity_id uuid,
ADD COLUMN meta jsonb DEFAULT '{}'::jsonb;
```

This enables:
- Product thumbnails in notification feed
- Deep linking to specific entities
- Rich metadata (bid amount, status, sender info)

---

### Phase 2: Real-time Toast Pop-ups (WebView Friendly)

**Create new hook: `src/hooks/useNotificationToast.ts`**
- Subscribe to real-time notification inserts
- When new notification received while online:
  - Show Sonner toast with product image, title, "View" button
  - Auto-dismiss after 5 seconds
  - Clickable to navigate to `link_url`
  - Play subtle sound effect (optional)

**Integrate into `App.tsx`** or layout component so it works on all pages.

---

### Phase 3: Enhanced Bottom Navigation Badges

**Update `BottomNav.tsx`:**
- Add unread message count query
- Add separate badge for "Messages" tab
- Show combined unread count

**Badge counters needed:**
1. **Bytter (Offers)**: Unread/pending offers received
2. **Chat (Messages)**: Conversations with unread messages  
3. **Bell icon**: Total unread notifications

---

### Phase 4: Enhanced Notifications Page

**Update `NotificationsPage.tsx`:**
- Show product image thumbnail on each notification
- Add type icons (swap icon, coins icon, message icon, etc.)
- Add status colors:
  - Green = accepted/success
  - Orange = pending/waiting
  - Red = declined/cancelled
  - Blue = new info
- Better visual distinction for unread vs read
- Show "NEW" badge on unread items

---

### Phase 5: Highlight Updates in Messages Page

**Update `MessagesPage.tsx`:**
- Add unread message indicator per conversation
- Bold text + colored edge strip for conversations with new messages
- Show "NEW" dot/badge on conversation card
- When user opens conversation, mark notifications for that thread as read

---

### Phase 6: Highlight Updates in Offers Page

**Enhance `OffersPage.tsx`:**
- The "NY" badge already exists (good!)
- Add edge strip color for new offers
- When viewing an offer, auto-mark related notifications as read

---

### Phase 7: Complete Notification Triggers

**Create new edge function: `notify-offer-status-change/index.ts`**
Triggers for:
- Bid accepted: "Din bud ble akseptert!" + product image
- Bid declined: "Din bud ble avslått" + product image
- Counter-offer received: "Du har fått et mottilbud" + product image
- Trade status changed: "Bytte oppdatert" + status info

**Enhance existing functions:**
- `notify-new-offer`: Add `image_url`, `entity_type`, `entity_id`, `meta`
- `notify-new-message`: Add `image_url` (listing thumbnail), entity info

**Option: Use database triggers** instead of edge functions for status changes (more reliable):
```sql
CREATE OR REPLACE FUNCTION notify_offer_status_change()
RETURNS trigger AS $$
BEGIN
  IF OLD.status != NEW.status THEN
    -- Insert notification based on status change
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

---

### Phase 8: Auto-Mark as Read Logic

**Add utility function and use in components:**
- When viewing `/offers/:id` - mark related offer notifications as read
- When viewing `/messages/:conversationId` - mark related message notifications as read
- Use a single mutation or backend call

---

### Implementation Files

| File | Changes |
|------|---------|
| **Database Migration** | Add columns: `image_url`, `entity_type`, `entity_id`, `meta` |
| `src/hooks/useNotificationToast.ts` | NEW: Real-time toast pop-ups |
| `src/components/NotificationBell.tsx` | Minor: ensure refresh on updates |
| `src/components/BottomNav.tsx` | Add unread messages count badge |
| `src/pages/NotificationsPage.tsx` | Major: add images, icons, colors |
| `src/pages/MessagesPage.tsx` | Add unread indicators, auto-read |
| `src/pages/OffersPage.tsx` | Add auto-mark-as-read |
| `supabase/functions/notify-offer-status-change/index.ts` | NEW: Status change notifications |
| `supabase/functions/notify-new-offer/index.ts` | Add image_url, entity data |
| `supabase/functions/notify-new-message/index.ts` | Add image_url, entity data |

---

### Visual Design

**Toast Pop-up:**
```
┌─────────────────────────────────────┐
│ [IMG] Nytt tilbud! 🔔              │
│       "Lego Batman bil" - 50 kr     │
│                        [Se tilbud]  │
└─────────────────────────────────────┘
```

**Notification Feed Item:**
```
┌─────────────────────────────────────┐
│ [Green edge] [IMG] [🔄 Swap icon]  │
│              Tilbud akseptert!      │
│              "Lego bil" ble aksept. │
│              2 min siden      [NY]  │
└─────────────────────────────────────┘
```

---

### Technical Approach

1. **Real-time Strategy**: Use existing Supabase Realtime subscriptions (already implemented in NotificationBell)
2. **Toast Library**: Use existing Sonner for toast pop-ups
3. **Deep Linking**: `link_url` already supports this
4. **Badge Updates**: React Query cache invalidation on realtime events

This plan builds on your existing infrastructure and adds the Instagram/Facebook-style experience you requested, all working in WebView without native push dependencies.


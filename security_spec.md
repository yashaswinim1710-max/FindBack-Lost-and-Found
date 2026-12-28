# FindBack Security Specification (Phase 0)

## 1. Data Invariants
1. **Simplified Report Integrity**:
   - `lostItems` can only be created with `status == 'Active'`, `reporterId == request.auth.uid`, and fields limited to `itemName`, `category`, `lostLocation`. Only `reporterId` can edit, delete, or confirm `"I Have Received the Item"` (`status == 'Returned Safely'`).
   - `foundItems` can only be created with `status == 'Active'`, `finderId == request.auth.uid`, and fields limited to `itemName`, `category`, `foundLocation`, `verificationQuestion` (no public photo field).
2. **No Public Discussion**:
   - Public discussions are completely removed. Communication on Found Items happens strictly through private verification answers (`claimResponses`) and private 1-to-1 conversations (`conversations`/`messages`).
3. **Claim Answer Confidentiality (`claimResponses`)**:
   - Deterministic ID `resp_{foundItemId}_{claimantId}` prevents duplicate answer spam per user.
   - `get` and `list` are strictly restricted to `finderId == request.auth.uid || claimantId == request.auth.uid`. Other claimants can never read anyone else's answer.
   - Submissions remain open while `foundItems.status != 'Returned Safely'` and stop automatically once `'Returned Safely'`.
4. **Multiple Independent Private 1-to-1 Conversations (`conversations`, `messages` & Storage)**:
   - Deterministic per-claimant ID `conv_{foundItemId}_{claimantId}` enables the finder to start and maintain separate independent private chats with multiple claimants simultaneously, while preventing duplicate chats for the same `(foundItemId, claimantId)` pair.
   - Only `finderId` can initiate a `conv_{foundItemId}_{claimantId}` conversation (moving `foundItems` from `'Active'` to `'In Discussion'` on the first chat; additional claimants can have chats started while `'In Discussion'`), and chat creation stops once `'Returned Safely'`.
   - Only the two `participantIds` (`[finderId, claimantId]`) of that specific conversation can read `conversations`, read `messages`, or create `messages` while `conversations.status == 'Active'` and `foundItems.status != 'Returned Safely'`.
   - Chat photo attachments are strictly restricted to the 2 conversation participants (both via Firebase Storage `chat-images/{conversationId}/{finderId}_{claimantId}/{fileName}` and participant-locked `messages.imageUrl`).
5. **Lost-Item Owner Receipt Confirmation & Finder-Only +100 Reward Payout**:
   - Only the original Lost Item owner (`lostItems.reporterId == request.auth.uid`) can confirm `"I Have Received the Item"`, atomically marking their Lost Item AND the linked Found Item `'Returned Safely'` (locking all private chats for that Found Item without exposing other claimants' chats), closing the confirming owner's own private chat/claim if present, and creating deterministic `rewardTransactions/reward_{foundItemId}` (+100 pts to `finderId`).
   - Finder cannot mark their own Found Item `'Returned Safely'` (`confirmedOwnerId != finderId`).
6. **Equal Welcome Points & Verified Badge Progression**:
   - Every newly registered user receives `25` welcome points once upon first registration (`users.rewardBalance == 25`, `samaritans.points == 25`, coupled atomically with deterministic `rewardTransactions/welcome_{uid}`).
   - Returning users retain their existing balances; logging in never awards welcome points again.
   - `'Helper'` badge requires `points >= 200 && itemsReturned >= 2`; `'Guardian'` requires `points >= 500 && itemsReturned >= 5`; `'Civic Beacon'` requires `points >= 1000 && itemsReturned >= 10`.

## 2. The "Dirty Dozen" Payloads (Expected `PERMISSION_DENIED`)
1. Ghost field injection (`isVerified: true`) on `lostItems` or `foundItems` create.
2. Spoofing `reporterId` or `finderId` to another user's UID on create.
3. Creating `foundItems` directly with `status: 'Returned Safely'`.
4. Claimant attempting to submit a `claimResponses` answer after `foundItems.status == 'Returned Safely'`.
5. Claimant attempting to `list` all `claimResponses` for a `foundItemId` (rejected by `finderId == uid || claimantId == uid`).
6. Claimant attempting to directly create `conversations/conv_{foundItemId}_{claimantId}` (`finderId != request.auth.uid`).
7. Finder attempting to start a new conversation after `foundItems.status == 'Returned Safely'`.
8. Finder attempting to mark their own `foundItems` as `'Returned Safely'` (`confirmedOwnerId == finderId`).
9. Claimant A attempting to `get`, `list`, or create a `messages` doc in Claimant B's `conv_{foundItemId}_{claimantB}` conversation.
10. Participant attempting to send a `messages` doc after `foundItems.status == 'Returned Safely'` or `conversations.status == 'Closed'`.
11. Non-owner user attempting to read `users/{otherUid}` or update `rewardBalance` / `points` directly or inflate `'Helper'` badge before `itemsReturned >= 2`.
12. Attempting to create a duplicate `rewardTransactions/reward_{foundItemId}` after the Found Item is already `'Returned Safely'`.

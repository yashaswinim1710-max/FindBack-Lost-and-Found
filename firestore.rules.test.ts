/**
 * Verification specification test cases for FindBack Firestore Security Rules.
 * Intended for execution with @firebase/rules-unit-testing against the Firestore Emulator.
 */
export const DIRTY_DOZEN_SECURITY_CASES = [
  { id: 1, collection: 'foundItems', operation: 'create', desc: 'Reject ghost field injection on foundItems', expected: 'PERMISSION_DENIED' },
  { id: 2, collection: 'lostItems', operation: 'create', desc: 'Reject spoofed reporterId on lostItems', expected: 'PERMISSION_DENIED' },
  { id: 3, collection: 'foundItems', operation: 'create', desc: 'Reject creating foundItem directly as Returned Safely', expected: 'PERMISSION_DENIED' },
  { id: 4, collection: 'claimResponses', operation: 'create', desc: 'Reject submitting verification answer after Found Item is Returned Safely', expected: 'PERMISSION_DENIED' },
  { id: 5, collection: 'claimResponses', operation: 'list', desc: 'Reject claimant listing responses belonging to other claimants', expected: 'PERMISSION_DENIED' },
  { id: 6, collection: 'conversations', operation: 'create', desc: 'Reject claimant initiating conversation directly', expected: 'PERMISSION_DENIED' },
  { id: 7, collection: 'conversations', operation: 'create', desc: 'Reject starting a conversation after item is Returned Safely', expected: 'PERMISSION_DENIED' },
  { id: 8, collection: 'foundItems', operation: 'update', desc: 'Reject finder marking own Found item Returned Safely', expected: 'PERMISSION_DENIED' },
  { id: 9, collection: 'messages', operation: 'create', desc: 'Reject claimant reading or sending messages in another claimant private conversation', expected: 'PERMISSION_DENIED' },
  { id: 10, collection: 'messages', operation: 'create', desc: 'Reject sending message when item is Returned Safely or conversation is Closed', expected: 'PERMISSION_DENIED' },
  { id: 11, collection: 'samaritans', operation: 'update', desc: 'Reject unlocking Helper badge before itemsReturned >= 2 or self-updating points', expected: 'PERMISSION_DENIED' },
  { id: 12, collection: 'rewardTransactions', operation: 'create', desc: 'Reject duplicate reward transaction for already returned item', expected: 'PERMISSION_DENIED' },
] as const;

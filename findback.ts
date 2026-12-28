export type ItemType = 'lost' | 'found';

export type ItemCategory =
  | 'Electronics'
  | 'Bags'
  | 'Wallets'
  | 'Keys'
  | 'Documents'
  | 'Personal Items'
  | 'Accessories'
  | 'Clothing & Footwear'
  | 'Books'
  | 'Other'
  | 'Mobiles'
  | 'Laptops';

export type ItemStatus = 'open' | 'matched' | 'returned';

export type WorkflowStatusLabel = 'Active' | 'In Discussion' | 'Returned Safely';

export type ClaimStatus = 'pending' | 'verified' | 'declined';

export type ClaimResponseStatus = 'pending' | 'selected' | 'closed';

export type ConversationStatus = 'Active' | 'Closed';

export type NotificationType =
  | 'answer_submitted'
  | 'claimant_selected'
  | 'new_message'
  | 'item_returned';

export type SamaritanTier = 'Newcomer' | 'Helper' | 'Guardian' | 'Civic Beacon';

export type NavRoute =
  | 'home'
  | 'lost'
  | 'found'
  | 'rewards'
  | 'about'
  | 'account'
  | 'auth'
  | 'chat';

export const ITEM_CATEGORIES: ItemCategory[] = [
  'Electronics',
  'Bags',
  'Wallets',
  'Keys',
  'Documents',
  'Personal Items',
  'Accessories',
  'Clothing & Footwear',
  'Books',
  'Other',
];

export function matchesCategoryFilter(
  itemCategory: ItemCategory,
  filter: ItemCategory | 'All'
): boolean {
  if (filter === 'All') return true;
  if (filter === 'Electronics') {
    return (
      itemCategory === 'Electronics' ||
      itemCategory === 'Mobiles' ||
      itemCategory === 'Laptops'
    );
  }
  return itemCategory === filter;
}

/**
 * Synchronized verbatim with firebase-blueprint.json & firestore.rules
 */
export const BLUEPRINT_CONSTRAINTS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
  item: {
    nameMin: 2,
    nameMax: 100,
    titleMin: 3,
    titleMax: 100,
    descriptionMin: 10,
    descriptionMax: 600,
    locationMin: 2,
    locationMax: 120,
    verificationPromptMin: 5,
    verificationPromptMax: 200,
    reporterNameMax: 60,
    rewardMin: 50,
    rewardMax: 250,
  },
  claim: {
    answerMin: 2,
    answerMax: 400,
    claimantNameMax: 60,
  },
  chat: {
    textMax: 1000,
    previewMax: 300,
    maxImageBytes: 10 * 1024 * 1024,
  },
  profile: {
    displayNameMin: 2,
    displayNameMax: 60,
    neighborhoodMax: 80,
  },
} as const;

export interface ItemReport {
  id: string;
  type: ItemType;
  title: string;
  category: ItemCategory;
  location: string;
  dateEvent: string;
  status: ItemStatus;
  statusLabel: WorkflowStatusLabel;
  visibility: 'public' | 'archived';
  verificationPrompt: string;
  rewardPoints: number;
  reporterId: string;
  reporterName: string;
  selectedClaimantId?: string;
  selectedResponseId?: string;
  conversationId?: string;
  confirmedOwnerId?: string;
  matchedLostItemId?: string;
  matchedFoundItemId?: string;
  createdAtMs: number;
  isLegacy?: boolean;
  description?: string;
}

export interface ClaimResponse {
  id: string;
  foundItemId: string;
  foundItemName: string;
  finderId: string;
  claimantId: string;
  claimantName: string;
  answer: string;
  status: ClaimResponseStatus;
  createdAtMs: number;
}

export interface Conversation {
  id: string;
  foundItemId: string;
  foundItemName: string;
  finderId: string;
  finderName: string;
  claimantId: string;
  claimantName: string;
  participantIds: string[];
  status: ConversationStatus;
  lastMessageText?: string;
  lastMessageAtMs?: number;
  createdAtMs: number;
  closedAtMs?: number;
  thankYouGiftOpen?: boolean;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  foundItemId: string;
  finderId: string;
  claimantId: string;
  participantIds: string[];
  senderId: string;
  senderName: string;
  text: string;
  imageUrl?: string;
  imagePath?: string;
  createdAtMs: number;
}

export interface AppNotification {
  id: string;
  recipientId: string;
  actorId: string;
  actorName: string;
  type: NotificationType;
  title: string;
  message: string;
  foundItemId: string;
  conversationId?: string;
  read: boolean;
  createdAtMs: number;
}

export interface OwnershipClaim {
  id: string;
  itemId: string;
  itemTitle: string;
  itemReporterId: string;
  claimantId: string;
  claimantName: string;
  verificationAnswer: string;
  status: ClaimStatus;
  createdAtMs: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  neighborhood?: string;
  rewardBalance: number;
  itemsReturned: number;
  welcomeBonusClaimed?: boolean;
  createdAtMs?: number;
  lastRewardTxId?: string;
}

export interface SamaritanProfile {
  userId: string;
  displayName: string;
  district: string;
  points: number;
  itemsReturned: number;
  tierBadge: SamaritanTier;
  visibility: 'public' | 'private';
  lastRewardTxId?: string;
  updatedAtMs?: number;
}

export interface RewardTransaction {
  id: string;
  userId: string;
  itemId: string;
  claimId: string;
  pointsAwarded: number;
  reason: 'verified_item_return' | 'welcome_bonus';
  createdAtMs: number;
}

export interface AuthNotice {
  kind: 'registered' | 'login';
  provider: 'google' | 'password';
  message: string;
}

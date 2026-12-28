import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, googleProvider, storage } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firebaseErrors';
import { isSupportedImageFile, prepareChatImage } from '../lib/imageCompression';
import { computeSamaritanTier } from '../data/sampleData';
import {
  AppNotification,
  AuthNotice,
  BLUEPRINT_CONSTRAINTS,
  ChatMessage,
  ClaimResponse,
  Conversation,
  ItemCategory,
  ItemReport,
  ItemStatus,
  RewardTransaction,
  SamaritanProfile,
  UserProfile,
  WorkflowStatusLabel,
} from '../types/findback';

const CLEAN_SLATE_EPOCH_MS = Date.parse('2026-12-15T14:41:19Z');
const WELCOME_POINTS = 25;

export interface NewLostItemInput {
  itemName: string;
  category: ItemCategory;
  lostLocation: string;
}

export interface NewFoundItemInput {
  itemName: string;
  category: ItemCategory;
  foundLocation: string;
  verificationQuestion: string;
}

export interface AuthActionResult {
  user: User;
  isNewUser: boolean;
  provider: 'google' | 'password';
}

interface FindBackContextValue {
  user: User | null;
  authReady: boolean;
  userProfile: UserProfile | null;
  samaritanProfile: SamaritanProfile | null;
  items: ItemReport[];
  lostItems: ItemReport[];
  foundItems: ItemReport[];
  leaderboard: SamaritanProfile[];
  claimResponses: ClaimResponse[];
  myClaimResponses: ClaimResponse[];
  incomingClaimResponses: ClaimResponse[];
  conversations: Conversation[];
  messages: ChatMessage[];
  notifications: AppNotification[];
  unreadNotificationsCount: number;
  rewardTransactions: RewardTransaction[];
  isLoadingData: boolean;
  authError: string | null;
  authNotice: AuthNotice | null;
  clearAuthError: () => void;
  clearAuthNotice: () => void;
  signInWithGoogle: () => Promise<AuthActionResult | null>;
  registerWithEmail: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<AuthActionResult | null>;
  loginWithEmail: (email: string, password: string) => Promise<AuthActionResult | null>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  logout: () => Promise<void>;
  createLostItem: (input: NewLostItemInput) => Promise<ItemReport>;
  createFoundItem: (input: NewFoundItemInput) => Promise<ItemReport>;
  updateLostItem: (itemId: string, input: NewLostItemInput) => Promise<void>;
  updateFoundItem: (itemId: string, input: NewFoundItemInput) => Promise<void>;
  deleteReport: (item: ItemReport) => Promise<void>;
  markLostItemReceived: (
    lostItem: ItemReport,
    matchingFoundItem?: ItemReport | null
  ) => Promise<void>;
  submitClaimResponse: (foundItem: ItemReport, answer: string) => Promise<void>;
  selectClaimantAndStartChat: (
    foundItem: ItemReport,
    response: ClaimResponse
  ) => Promise<string>;
  sendChatMessage: (
    conversation: Conversation,
    text: string,
    imageFile?: File | null
  ) => Promise<void>;
  openThankYouGiftChat: (foundItemId: string) => Promise<string>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateNeighborhood: (neighborhood: string) => Promise<void>;
}

const FindBackContext = createContext<FindBackContextValue | null>(null);

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function toDateString(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function generateCleanId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

function mapStatusLabelToInternal(label: WorkflowStatusLabel): ItemStatus {
  if (label === 'Returned Safely') return 'returned';
  if (label === 'In Discussion') return 'matched';
  return 'open';
}

export function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  const msg = err instanceof Error ? err.message : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Please use Login instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email address or password. Please check your details and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    case 'auth/too-many-requests':
      return 'Too many attempts detected. Please wait a few minutes or reset your password.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return '';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password authentication is not enabled yet in Firebase Console (Authentication → Sign-in method). Enable Email/Password there or sign in with Google.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Firebase Authentication. Please try again.';
    default:
      if (msg.includes('popup-closed-by-user')) return '';
      return msg || 'Authentication failed. Please try again.';
  }
}

export function FindBackProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [samaritanProfile, setSamaritanProfile] = useState<SamaritanProfile | null>(null);

  const [cloudLostItems, setCloudLostItems] = useState<ItemReport[]>([]);
  const [cloudFoundItems, setCloudFoundItems] = useState<ItemReport[]>([]);
  const [cloudSamaritans, setCloudSamaritans] = useState<SamaritanProfile[]>([]);

  const [myClaimResponses, setMyClaimResponses] = useState<ClaimResponse[]>([]);
  const [incomingClaimResponses, setIncomingClaimResponses] = useState<ClaimResponse[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const [rewardTransactions, setRewardTransactions] = useState<RewardTransaction[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<AuthNotice | null>(null);

  const inFlightEnsureRef = useRef<{ uid: string; promise: Promise<{ isNewUser: boolean }> } | null>(
    null
  );
  const explicitAuthInProgressRef = useRef(false);

  const clearAuthError = useCallback(() => setAuthError(null), []);
  const clearAuthNotice = useCallback(() => setAuthNotice(null), []);

  const ensureUserRecords = useCallback(
    async (firebaseUser: User, preferredDisplayName?: string): Promise<{ isNewUser: boolean }> => {
      const uid = firebaseUser.uid;
      if (inFlightEnsureRef.current?.uid === uid) {
        return inFlightEnsureRef.current.promise;
      }

      const run = (async (): Promise<{ isNewUser: boolean }> => {
        await firebaseUser.getIdToken();
        const displayName = (
          preferredDisplayName ||
          firebaseUser.displayName ||
          firebaseUser.email?.split('@')[0] ||
          'Community Member'
        )
          .trim()
          .slice(0, BLUEPRINT_CONSTRAINTS.profile.displayNameMax);
        const email = (firebaseUser.email || '').trim().slice(0, 160);

        if (!email) {
          return { isNewUser: false };
        }

        const userRef = doc(db, 'users', uid);
        let userSnap;
        try {
          userSnap = await getDoc(userRef);
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${uid}`);
        }

        const samRef = doc(db, 'samaritans', uid);
        let samSnap;
        try {
          samSnap = await getDoc(samRef);
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `samaritans/${uid}`);
        }

        const existingSamData = samSnap.exists() ? samSnap.data() : null;
        let isNewUser = false;

        if (!userSnap.exists()) {
          isNewUser = true;
          if (!existingSamData) {
            const welcomeTxId = `welcome_${uid}`;
            try {
              const batch = writeBatch(db);
              batch.set(userRef, {
                uid,
                displayName,
                email,
                neighborhood: 'Central District',
                rewardBalance: WELCOME_POINTS,
                itemsReturned: 0,
                welcomeBonusClaimed: true,
                lastRewardTxId: welcomeTxId,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              batch.set(samRef, {
                userId: uid,
                displayName,
                district: 'Central District',
                points: WELCOME_POINTS,
                itemsReturned: 0,
                tierBadge: 'Newcomer',
                visibility: 'public',
                lastRewardTxId: welcomeTxId,
                updatedAt: serverTimestamp(),
              });
              batch.set(doc(db, 'rewardTransactions', welcomeTxId), {
                userId: uid,
                itemId: 'welcome_bonus',
                claimId: uid,
                pointsAwarded: WELCOME_POINTS,
                reason: 'welcome_bonus',
                createdAt: serverTimestamp(),
              });
              await batch.commit();

              setUserProfile({
                uid,
                displayName,
                email,
                neighborhood: 'Central District',
                rewardBalance: WELCOME_POINTS,
                itemsReturned: 0,
                welcomeBonusClaimed: true,
                lastRewardTxId: welcomeTxId,
                createdAtMs: Date.now(),
              });
              setSamaritanProfile({
                userId: uid,
                displayName,
                district: 'Central District',
                points: WELCOME_POINTS,
                itemsReturned: 0,
                tierBadge: 'Newcomer',
                visibility: 'public',
                lastRewardTxId: welcomeTxId,
                updatedAtMs: Date.now(),
              });
            } catch (error) {
              handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
            }
          } else {
            // Preserve pre-existing samaritan points if user profile doc was missing
            const preservedPoints = existingSamData.points ?? 0;
            const preservedReturned = existingSamData.itemsReturned ?? 0;
            try {
              await setDoc(userRef, {
                uid,
                displayName,
                email,
                neighborhood: existingSamData.district || 'Central District',
                rewardBalance: preservedPoints,
                itemsReturned: preservedReturned,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              setUserProfile({
                uid,
                displayName,
                email,
                neighborhood: existingSamData.district || 'Central District',
                rewardBalance: preservedPoints,
                itemsReturned: preservedReturned,
                createdAtMs: Date.now(),
              });
              setSamaritanProfile({
                userId: existingSamData.userId,
                displayName: existingSamData.displayName,
                district: existingSamData.district,
                points: preservedPoints,
                itemsReturned: preservedReturned,
                tierBadge: computeSamaritanTier(preservedPoints, preservedReturned),
                visibility: existingSamData.visibility,
                lastRewardTxId: existingSamData.lastRewardTxId,
                updatedAtMs: toMillis(existingSamData.updatedAt),
              });
            } catch (error) {
              handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
            }
          }
        } else {
          // Returning user: strictly preserve welcome points; run one-time pre-epoch test baseline cleanup if needed
          const data = userSnap.data();
          const hasLegacyGap = !('rewardBalance' in data) && existingSamData !== null;
          let activeBalance =
            typeof data.rewardBalance === 'number'
              ? data.rewardBalance
              : (existingSamData?.points ?? 0);
          let activeReturned =
            typeof data.itemsReturned === 'number'
              ? data.itemsReturned
              : (existingSamData?.itemsReturned ?? 0);

          const userUpdatedMs = toMillis(data.updatedAt);
          const samUpdatedMs = existingSamData ? toMillis(existingSamData.updatedAt) : 0;
          const hasPreEpochTestData =
            (userUpdatedMs < CLEAN_SLATE_EPOCH_MS ||
              (existingSamData !== null && samUpdatedMs < CLEAN_SLATE_EPOCH_MS)) &&
            (activeReturned > 0 ||
              activeBalance > WELCOME_POINTS ||
              (existingSamData !== null &&
                ((existingSamData.itemsReturned ?? 0) > 0 ||
                  (existingSamData.points ?? 0) > WELCOME_POINTS ||
                  existingSamData.tierBadge !== 'Newcomer')));

          if (hasPreEpochTestData) {
            const baselinePoints =
              data.welcomeBonusClaimed ||
              activeBalance >= WELCOME_POINTS ||
              (existingSamData?.points ?? 0) >= WELCOME_POINTS
                ? WELCOME_POINTS
                : 0;
            try {
              const resetBatch = writeBatch(db);
              resetBatch.update(userRef, {
                rewardBalance: baselinePoints,
                itemsReturned: 0,
                updatedAt: serverTimestamp(),
              });
              if (existingSamData) {
                resetBatch.update(samRef, {
                  points: baselinePoints,
                  itemsReturned: 0,
                  tierBadge: 'Newcomer',
                  updatedAt: serverTimestamp(),
                });
              }
              await resetBatch.commit();
              activeBalance = baselinePoints;
              activeReturned = 0;
            } catch {
              // Non-fatal fallback
            }
          } else if (hasLegacyGap) {
            try {
              await updateDoc(userRef, {
                rewardBalance: activeBalance,
                itemsReturned: activeReturned,
                updatedAt: serverTimestamp(),
              });
            } catch {
              // Non-fatal
            }
          }

          setUserProfile({
            uid: data.uid,
            displayName: data.displayName,
            email: data.email,
            neighborhood: data.neighborhood,
            rewardBalance: activeBalance,
            itemsReturned: activeReturned,
            welcomeBonusClaimed: Boolean(data.welcomeBonusClaimed),
            createdAtMs: toMillis(data.createdAt),
            lastRewardTxId: data.lastRewardTxId,
          });

          if (existingSamData) {
            const samPoints = hasPreEpochTestData
              ? activeBalance
              : (existingSamData.points ?? activeBalance);
            const samReturned = hasPreEpochTestData
              ? 0
              : (existingSamData.itemsReturned ?? activeReturned);
            setSamaritanProfile({
              userId: existingSamData.userId,
              displayName: existingSamData.displayName,
              district: existingSamData.district,
              points: samPoints,
              itemsReturned: samReturned,
              tierBadge: computeSamaritanTier(samPoints, samReturned),
              visibility: existingSamData.visibility,
              lastRewardTxId: existingSamData.lastRewardTxId,
              updatedAtMs: hasPreEpochTestData
                ? Date.now()
                : toMillis(existingSamData.updatedAt),
            });
          }
        }

        return { isNewUser };
      })();

      inFlightEnsureRef.current = { uid, promise: run };
      try {
        return await run;
      } catch (err) {
        inFlightEnsureRef.current = null;
        throw err;
      }
    },
    []
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        if (!explicitAuthInProgressRef.current) {
          try {
            await ensureUserRecords(nextUser);
          } catch (err) {
            console.error('Failed to sync user records:', err);
          }
        }
      } else {
        inFlightEnsureRef.current = null;
        setUserProfile(null);
        setSamaritanProfile(null);
        setMyClaimResponses([]);
        setIncomingClaimResponses([]);
        setConversations([]);
        setMessages([]);
        setNotifications([]);
        setRewardTransactions([]);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [ensureUserRecords]);

  // Public lostItems feed
  useEffect(() => {
    const q = query(
      collection(db, 'lostItems'),
      where('visibility', '==', 'public'),
      limit(100)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const loaded: ItemReport[] = snapshot.docs
          .map((docSnap) => {
            const d = docSnap.data();
            const createdAtMs = toMillis(d.createdAt);
            const statusLabel: WorkflowStatusLabel =
              d.status === 'Returned Safely' ? 'Returned Safely' : 'Active';
            return {
              id: docSnap.id,
              type: 'lost' as const,
              title: d.itemName,
              category: d.category,
              location: d.lostLocation,
              dateEvent: toDateString(createdAtMs),
              status: mapStatusLabelToInternal(statusLabel),
              statusLabel,
              visibility: d.visibility,
              verificationPrompt: '',
              rewardPoints: 0,
              reporterId: d.reporterId,
              reporterName: d.reporterName,
              matchedFoundItemId: d.matchedFoundItemId,
              createdAtMs,
            };
          })
          .filter((item) => item.createdAtMs >= CLEAN_SLATE_EPOCH_MS);
        loaded.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudLostItems(loaded);
        setIsLoadingData(false);
      },
      (error) => {
        setIsLoadingData(false);
        handleFirestoreError(error, OperationType.LIST, 'lostItems');
      }
    );
  }, []);

  // Public foundItems feed (strictly zero photographs)
  useEffect(() => {
    const q = query(
      collection(db, 'foundItems'),
      where('visibility', '==', 'public'),
      limit(100)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const loaded: ItemReport[] = snapshot.docs
          .map((docSnap) => {
            const d = docSnap.data();
            const createdAtMs = toMillis(d.createdAt);
            const statusLabel: WorkflowStatusLabel =
              d.status === 'Returned Safely'
                ? 'Returned Safely'
                : d.status === 'In Discussion'
                  ? 'In Discussion'
                  : 'Active';
            return {
              id: docSnap.id,
              type: 'found' as const,
              title: d.itemName,
              category: d.category,
              location: d.foundLocation,
              dateEvent: toDateString(createdAtMs),
              status: mapStatusLabelToInternal(statusLabel),
              statusLabel,
              visibility: d.visibility,
              verificationPrompt: d.verificationQuestion,
              rewardPoints: 100,
              reporterId: d.finderId,
              reporterName: d.finderName,
              selectedClaimantId: d.selectedClaimantId,
              selectedResponseId: d.selectedResponseId,
              conversationId: d.conversationId,
              confirmedOwnerId: d.confirmedOwnerId,
              matchedLostItemId: d.matchedLostItemId,
              createdAtMs,
            };
          })
          .filter((item) => item.createdAtMs >= CLEAN_SLATE_EPOCH_MS);
        loaded.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudFoundItems(loaded);
        setIsLoadingData(false);
      },
      (error) => {
        setIsLoadingData(false);
        handleFirestoreError(error, OperationType.LIST, 'foundItems');
      }
    );
  }, []);

  // Public contributors from Cloud Firestore
  useEffect(() => {
    const samQuery = query(
      collection(db, 'samaritans'),
      where('visibility', '==', 'public'),
      limit(50)
    );
    return onSnapshot(
      samQuery,
      (snapshot) => {
        const loaded: SamaritanProfile[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const pts = data.points ?? 0;
          const ret = data.itemsReturned ?? 0;
          return {
            userId: data.userId,
            displayName: data.displayName,
            district: data.district,
            points: pts,
            itemsReturned: ret,
            tierBadge: computeSamaritanTier(pts, ret),
            visibility: data.visibility,
            lastRewardTxId: data.lastRewardTxId,
            updatedAtMs: toMillis(data.updatedAt),
          };
        });
        setCloudSamaritans(loaded);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'samaritans');
      }
    );
  }, []);

  // Scoped authenticated listeners
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;

    const unsubMyResp = onSnapshot(
      query(collection(db, 'claimResponses'), where('claimantId', '==', uid), limit(100)),
      (snapshot) => {
        const loaded: ClaimResponse[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              foundItemId: data.foundItemId,
              foundItemName: data.foundItemName,
              finderId: data.finderId,
              claimantId: data.claimantId,
              claimantName: data.claimantName,
              answer: data.answer,
              status: data.status,
              createdAtMs: toMillis(data.createdAt),
            };
          })
          .filter((r) => r.createdAtMs >= CLEAN_SLATE_EPOCH_MS);
        loaded.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setMyClaimResponses(loaded);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'claimResponses')
    );

    const unsubIncomingResp = onSnapshot(
      query(collection(db, 'claimResponses'), where('finderId', '==', uid), limit(100)),
      (snapshot) => {
        const loaded: ClaimResponse[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              foundItemId: data.foundItemId,
              foundItemName: data.foundItemName,
              finderId: data.finderId,
              claimantId: data.claimantId,
              claimantName: data.claimantName,
              answer: data.answer,
              status: data.status,
              createdAtMs: toMillis(data.createdAt),
            };
          })
          .filter((r) => r.createdAtMs >= CLEAN_SLATE_EPOCH_MS);
        loaded.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setIncomingClaimResponses(loaded);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'claimResponses')
    );

    const unsubConvs = onSnapshot(
      query(
        collection(db, 'conversations'),
        where('participantIds', 'array-contains', uid),
        limit(50)
      ),
      (snapshot) => {
        const loaded: Conversation[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              foundItemId: data.foundItemId,
              foundItemName: data.foundItemName,
              finderId: data.finderId,
              finderName: data.finderName,
              claimantId: data.claimantId,
              claimantName: data.claimantName,
              participantIds: data.participantIds,
              status: data.status,
              lastMessageText: data.lastMessageText,
              lastMessageAtMs: data.lastMessageAt ? toMillis(data.lastMessageAt) : undefined,
              createdAtMs: toMillis(data.createdAt),
              closedAtMs: data.closedAt ? toMillis(data.closedAt) : undefined,
              thankYouGiftOpen: Boolean(data.thankYouGiftOpen),
            };
          })
          .filter((c) => c.createdAtMs >= CLEAN_SLATE_EPOCH_MS);
        loaded.sort(
          (a, b) => (b.lastMessageAtMs || b.createdAtMs) - (a.lastMessageAtMs || a.createdAtMs)
        );
        setConversations(loaded);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'conversations')
    );

    const unsubMessages = onSnapshot(
      query(
        collection(db, 'messages'),
        where('participantIds', 'array-contains', uid),
        limit(400)
      ),
      (snapshot) => {
        const loaded: ChatMessage[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              conversationId: data.conversationId,
              foundItemId: data.foundItemId,
              finderId: data.finderId,
              claimantId: data.claimantId,
              participantIds: data.participantIds,
              senderId: data.senderId,
              senderName: data.senderName,
              text: data.text,
              imageUrl: data.imageUrl,
              imagePath: data.imagePath,
              createdAtMs: toMillis(data.createdAt),
            };
          })
          .filter((m) => m.createdAtMs >= CLEAN_SLATE_EPOCH_MS);
        loaded.sort((a, b) => a.createdAtMs - b.createdAtMs);
        setMessages(loaded);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'messages')
    );

    const unsubNotifications = onSnapshot(
      query(collection(db, 'notifications'), where('recipientId', '==', uid), limit(50)),
      (snapshot) => {
        const loaded: AppNotification[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              recipientId: data.recipientId,
              actorId: data.actorId,
              actorName: data.actorName,
              type: data.type,
              title: data.title,
              message: data.message,
              foundItemId: data.foundItemId,
              conversationId: data.conversationId,
              read: Boolean(data.read),
              createdAtMs: toMillis(data.createdAt),
            };
          })
          .filter((n) => n.createdAtMs >= CLEAN_SLATE_EPOCH_MS);
        loaded.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setNotifications(loaded);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'notifications')
    );

    const unsubRewardTx = onSnapshot(
      query(collection(db, 'rewardTransactions'), where('userId', '==', uid), limit(50)),
      (snapshot) => {
        const loaded: RewardTransaction[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
              itemId: data.itemId,
              claimId: data.claimId,
              pointsAwarded: data.pointsAwarded,
              reason: data.reason,
              createdAtMs: toMillis(data.createdAt),
            };
          })
          .filter((tx) => tx.createdAtMs >= CLEAN_SLATE_EPOCH_MS);
        loaded.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setRewardTransactions(loaded);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'rewardTransactions')
    );

    const unsubMyUser = onSnapshot(
      doc(db, 'users', uid),
      (docSnap) => {
        if (!docSnap.exists()) return;
        const data = docSnap.data();
        setUserProfile((prev) => ({
          uid: data.uid,
          displayName: data.displayName,
          email: data.email,
          neighborhood: data.neighborhood,
          rewardBalance:
            typeof data.rewardBalance === 'number'
              ? data.rewardBalance
              : (prev?.rewardBalance ?? 0),
          itemsReturned:
            typeof data.itemsReturned === 'number'
              ? data.itemsReturned
              : (prev?.itemsReturned ?? 0),
          welcomeBonusClaimed: Boolean(data.welcomeBonusClaimed),
          createdAtMs: toMillis(data.createdAt),
          lastRewardTxId: data.lastRewardTxId,
        }));
      },
      () => {}
    );

    const unsubMySam = onSnapshot(
      doc(db, 'samaritans', uid),
      (docSnap) => {
        if (!docSnap.exists()) return;
        const sData = docSnap.data();
        const sPts = sData.points ?? 0;
        const sRet = sData.itemsReturned ?? 0;
        setSamaritanProfile({
          userId: sData.userId,
          displayName: sData.displayName,
          district: sData.district,
          points: sPts,
          itemsReturned: sRet,
          tierBadge: computeSamaritanTier(sPts, sRet),
          visibility: sData.visibility,
          lastRewardTxId: sData.lastRewardTxId,
          updatedAtMs: toMillis(sData.updatedAt),
        });
      },
      (error) => handleFirestoreError(error, OperationType.GET, `samaritans/${uid}`)
    );

    return () => {
      unsubMyResp();
      unsubIncomingResp();
      unsubConvs();
      unsubMessages();
      unsubNotifications();
      unsubRewardTx();
      unsubMyUser();
      unsubMySam();
    };
  }, [authReady, uid]);

  const signInWithGoogle = useCallback(async (): Promise<AuthActionResult | null> => {
    setAuthError(null);
    setAuthNotice(null);
    explicitAuthInProgressRef.current = true;
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const additionalInfo = getAdditionalUserInfo(result);
      const { isNewUser: createdDoc } = await ensureUserRecords(result.user);
      const isNewUser = Boolean(additionalInfo?.isNewUser || createdDoc);

      setAuthNotice(
        isNewUser
          ? {
              kind: 'registered',
              provider: 'google',
              message:
                'First-time Google registration complete! Your FindBack profile has been created with 25 welcome points.',
            }
          : {
              kind: 'login',
              provider: 'google',
              message:
                'Welcome back! Signed in to your existing Google-linked FindBack account.',
            }
      );

      return { user: result.user, isNewUser, provider: 'google' };
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      if (mapped) {
        setAuthError(mapped);
      }
      return null;
    } finally {
      explicitAuthInProgressRef.current = false;
    }
  }, [ensureUserRecords]);

  const registerWithEmail = useCallback(
    async (
      fullName: string,
      email: string,
      password: string
    ): Promise<AuthActionResult | null> => {
      setAuthError(null);
      setAuthNotice(null);
      const cleanName = fullName
        .trim()
        .slice(0, BLUEPRINT_CONSTRAINTS.profile.displayNameMax);
      const cleanEmail = email.trim();

      if (cleanName.length < BLUEPRINT_CONSTRAINTS.profile.displayNameMin) {
        setAuthError('Please enter your full name (at least 2 characters).');
        return null;
      }

      explicitAuthInProgressRef.current = true;
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName });
        await ensureUserRecords(cred.user, cleanName);
        sendEmailVerification(cred.user).catch(() => {});

        setAuthNotice({
          kind: 'registered',
          provider: 'password',
          message:
            'Registration complete! Welcome to FindBack — you received 25 welcome points for joining.',
        });

        return { user: cred.user, isNewUser: true, provider: 'password' };
      } catch (err) {
        const mapped = mapFirebaseAuthError(err);
        setAuthError(mapped || 'Unable to create account. Please try again.');
        return null;
      } finally {
        explicitAuthInProgressRef.current = false;
      }
    },
    [ensureUserRecords]
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthActionResult | null> => {
      setAuthError(null);
      setAuthNotice(null);
      const cleanEmail = email.trim();

      explicitAuthInProgressRef.current = true;
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        const { isNewUser } = await ensureUserRecords(cred.user);

        setAuthNotice({
          kind: 'login',
          provider: 'password',
          message: 'Welcome back! Signed in to your existing FindBack account.',
        });

        return { user: cred.user, isNewUser, provider: 'password' };
      } catch (err) {
        const mapped = mapFirebaseAuthError(err);
        setAuthError(mapped || 'Unable to log in. Please try again.');
        return null;
      } finally {
        explicitAuthInProgressRef.current = false;
      }
    },
    [ensureUserRecords]
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    setAuthError(null);
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      throw new Error('Please enter your account email address.');
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err) || 'Unable to send password reset email.');
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser || auth.currentUser.emailVerified) return;
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err) || 'Unable to send verification email.');
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthNotice(null);
    setAuthError(null);
    await signOut(auth);
  }, []);

  // 1. Report Lost (strictly 3 fields)
  const createLostItem = useCallback(async (input: NewLostItemInput): Promise<ItemReport> => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('Please sign in to submit a Lost Report.');
    }

    const itemName = input.itemName.trim().slice(0, BLUEPRINT_CONSTRAINTS.item.nameMax);
    const lostLocation = input.lostLocation
      .trim()
      .slice(0, BLUEPRINT_CONSTRAINTS.item.locationMax);
    const reporterName = (
      currentUser.displayName ||
      currentUser.email?.split('@')[0] ||
      'Community Member'
    )
      .trim()
      .slice(0, BLUEPRINT_CONSTRAINTS.item.reporterNameMax);

    if (itemName.length < BLUEPRINT_CONSTRAINTS.item.nameMin) {
      throw new Error('Item name must be at least 2 characters.');
    }
    if (lostLocation.length < BLUEPRINT_CONSTRAINTS.item.locationMin) {
      throw new Error('Please enter the location where the item was lost.');
    }

    const lostId = generateCleanId('lost');
    const lostRef = doc(db, 'lostItems', lostId);

    try {
      await setDoc(lostRef, {
        itemName,
        category: input.category,
        lostLocation,
        status: 'Active',
        visibility: 'public',
        reporterId: currentUser.uid,
        reporterName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `lostItems/${lostId}`);
    }

    const now = Date.now();
    return {
      id: lostId,
      type: 'lost',
      title: itemName,
      category: input.category,
      location: lostLocation,
      dateEvent: toDateString(now),
      status: 'open',
      statusLabel: 'Active',
      visibility: 'public',
      verificationPrompt: '',
      rewardPoints: 0,
      reporterId: currentUser.uid,
      reporterName,
      createdAtMs: now,
    };
  }, []);

  // 2. Report Found (strictly 4 fields)
  const createFoundItem = useCallback(async (input: NewFoundItemInput): Promise<ItemReport> => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('Please sign in to submit a Found Report.');
    }

    const itemName = input.itemName.trim().slice(0, BLUEPRINT_CONSTRAINTS.item.nameMax);
    const foundLocation = input.foundLocation
      .trim()
      .slice(0, BLUEPRINT_CONSTRAINTS.item.locationMax);
    const verificationQuestion = input.verificationQuestion
      .trim()
      .slice(0, BLUEPRINT_CONSTRAINTS.item.verificationPromptMax);
    const finderName = (
      currentUser.displayName ||
      currentUser.email?.split('@')[0] ||
      'Community Member'
    )
      .trim()
      .slice(0, BLUEPRINT_CONSTRAINTS.item.reporterNameMax);

    if (itemName.length < BLUEPRINT_CONSTRAINTS.item.nameMin) {
      throw new Error('Item name must be at least 2 characters.');
    }
    if (foundLocation.length < BLUEPRINT_CONSTRAINTS.item.locationMin) {
      throw new Error('Please enter the location where the item was found.');
    }
    if (verificationQuestion.length < BLUEPRINT_CONSTRAINTS.item.verificationPromptMin) {
      throw new Error('Verification question must be at least 5 characters.');
    }

    const foundId = generateCleanId('found');
    const foundRef = doc(db, 'foundItems', foundId);

    try {
      await setDoc(foundRef, {
        itemName,
        category: input.category,
        foundLocation,
        verificationQuestion,
        status: 'Active',
        visibility: 'public',
        finderId: currentUser.uid,
        finderName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `foundItems/${foundId}`);
    }

    const now = Date.now();
    return {
      id: foundId,
      type: 'found',
      title: itemName,
      category: input.category,
      location: foundLocation,
      dateEvent: toDateString(now),
      status: 'open',
      statusLabel: 'Active',
      visibility: 'public',
      verificationPrompt: verificationQuestion,
      rewardPoints: 100,
      reporterId: currentUser.uid,
      reporterName: finderName,
      createdAtMs: now,
    };
  }, []);

  const updateLostItem = useCallback(
    async (itemId: string, input: NewLostItemInput) => {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error('Please sign in to edit your report.');

      const itemName = input.itemName.trim().slice(0, BLUEPRINT_CONSTRAINTS.item.nameMax);
      const lostLocation = input.lostLocation
        .trim()
        .slice(0, BLUEPRINT_CONSTRAINTS.item.locationMax);

      if (itemName.length < BLUEPRINT_CONSTRAINTS.item.nameMin) {
        throw new Error('Item name must be at least 2 characters.');
      }
      if (lostLocation.length < BLUEPRINT_CONSTRAINTS.item.locationMin) {
        throw new Error('Please enter a valid location.');
      }

      try {
        await updateDoc(doc(db, 'lostItems', itemId), {
          itemName,
          category: input.category,
          lostLocation,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `lostItems/${itemId}`);
      }
    },
    []
  );

  const updateFoundItem = useCallback(
    async (itemId: string, input: NewFoundItemInput) => {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error('Please sign in to edit your report.');

      const itemName = input.itemName.trim().slice(0, BLUEPRINT_CONSTRAINTS.item.nameMax);
      const foundLocation = input.foundLocation
        .trim()
        .slice(0, BLUEPRINT_CONSTRAINTS.item.locationMax);
      const verificationQuestion = input.verificationQuestion
        .trim()
        .slice(0, BLUEPRINT_CONSTRAINTS.item.verificationPromptMax);

      if (itemName.length < BLUEPRINT_CONSTRAINTS.item.nameMin) {
        throw new Error('Item name must be at least 2 characters.');
      }
      if (foundLocation.length < BLUEPRINT_CONSTRAINTS.item.locationMin) {
        throw new Error('Please enter a valid location.');
      }
      if (verificationQuestion.length < BLUEPRINT_CONSTRAINTS.item.verificationPromptMin) {
        throw new Error('Verification question must be at least 5 characters.');
      }

      try {
        await updateDoc(doc(db, 'foundItems', itemId), {
          itemName,
          category: input.category,
          foundLocation,
          verificationQuestion,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `foundItems/${itemId}`);
      }
    },
    []
  );

  const deleteReport = useCallback(async (item: ItemReport) => {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Please sign in to delete your report.');

    const col = item.type === 'lost' ? 'lostItems' : 'foundItems';
    try {
      await deleteDoc(doc(db, col, item.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${col}/${item.id}`);
    }
  }, []);

  // Unified Lost-Item Owner Receipt Confirmation ("I Have Received the Item")
  // Marks Lost Item + optional linked Found Item Returned Safely, closes discussions/chats, awards +100 pts to Finder ONLY, notifies Finder ONLY
  const markLostItemReceived = useCallback(
    async (lostItem: ItemReport, matchingFoundItem?: ItemReport | null) => {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error('Authentication required.');
      if (lostItem.type !== 'lost' || lostItem.reporterId !== currentUser.uid) {
        throw new Error('Only the user who reported this lost item can confirm receipt.');
      }
      if (lostItem.statusLabel === 'Returned Safely') {
        throw new Error('This lost item has already been marked Returned Safely.');
      }

      if (!matchingFoundItem) {
        try {
          await updateDoc(doc(db, 'lostItems', lostItem.id), {
            status: 'Returned Safely',
            returnedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `lostItems/${lostItem.id}`);
        }
        return;
      }

      if (matchingFoundItem.type !== 'found' || matchingFoundItem.isLegacy) {
        throw new Error('Invalid found item selected.');
      }
      if (matchingFoundItem.reporterId === currentUser.uid) {
        throw new Error('You cannot confirm receipt against your own found item report.');
      }
      if (matchingFoundItem.statusLabel === 'Returned Safely') {
        throw new Error('The selected found item has already been marked Returned Safely.');
      }

      const finderId = matchingFoundItem.reporterId;
      const txId = `reward_${matchingFoundItem.id}`;
      const finderSamRef = doc(db, 'samaritans', finderId);
      const finderSamSnap = await getDoc(finderSamRef).catch(() => null);

      const ownerName = (
        currentUser.displayName ||
        currentUser.email?.split('@')[0] ||
        'Owner'
      )
        .trim()
        .slice(0, BLUEPRINT_CONSTRAINTS.profile.displayNameMax);
      const notifId = generateCleanId('notif');

      // If confirming owner also had their own private conversation/claim for this found item, close it
      const myOwnConv = conversations.find(
        (c) =>
          c.foundItemId === matchingFoundItem.id &&
          c.claimantId === currentUser.uid &&
          c.status === 'Active'
      );
      const myOwnResp = myClaimResponses.find(
        (r) => r.foundItemId === matchingFoundItem.id && r.status === 'selected'
      );

      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'lostItems', lostItem.id), {
          status: 'Returned Safely',
          matchedFoundItemId: matchingFoundItem.id,
          returnedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'foundItems', matchingFoundItem.id), {
          status: 'Returned Safely',
          confirmedOwnerId: currentUser.uid,
          matchedLostItemId: lostItem.id,
          returnedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        if (myOwnConv) {
          batch.update(doc(db, 'conversations', myOwnConv.id), {
            status: 'Closed',
            closedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        if (myOwnResp) {
          batch.update(doc(db, 'claimResponses', myOwnResp.id), {
            status: 'closed',
            updatedAt: serverTimestamp(),
          });
        }
        batch.set(doc(db, 'rewardTransactions', txId), {
          userId: finderId,
          itemId: matchingFoundItem.id,
          claimId: lostItem.id,
          pointsAwarded: 100,
          reason: 'verified_item_return',
          createdAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', finderId), {
          rewardBalance: increment(100),
          itemsReturned: increment(1),
          lastRewardTxId: txId,
          updatedAt: serverTimestamp(),
        });

        if (finderSamSnap?.exists()) {
          const prevPoints = finderSamSnap.data().points ?? 0;
          const prevReturned = finderSamSnap.data().itemsReturned ?? 0;
          const nextPoints = prevPoints + 100;
          const nextReturned = prevReturned + 1;
          batch.update(finderSamRef, {
            points: increment(100),
            itemsReturned: increment(1),
            tierBadge: computeSamaritanTier(nextPoints, nextReturned),
            lastRewardTxId: txId,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.update(finderSamRef, {
            points: increment(100),
            itemsReturned: increment(1),
            tierBadge: 'Newcomer',
            lastRewardTxId: txId,
            updatedAt: serverTimestamp(),
          });
        }

        // Send congratulatory reward notification ONLY to the finder
        const notifPayload: Record<string, unknown> = {
          recipientId: finderId,
          actorId: currentUser.uid,
          actorName: ownerName,
          type: 'item_returned',
          title: 'Congratulations! You earned +100 reward points',
          message:
            'Congratulations! 🎉 You earned 100 reward points for successfully helping someone recover their lost item. Thank you for being a part of FindBack!',
          foundItemId: matchingFoundItem.id,
          read: false,
          createdAt: serverTimestamp(),
        };
        if (myOwnConv) {
          notifPayload.conversationId = myOwnConv.id;
        }
        batch.set(doc(db, 'notifications', notifId), notifPayload);

        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `lostItems/${lostItem.id}`);
      }
    },
    [conversations, myClaimResponses]
  );

  // Claimant submits an answer to a Found Item's question (remains open even while In Discussion; stops only once Returned Safely)
  const submitClaimResponse = useCallback(
    async (foundItem: ItemReport, answer: string) => {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('Please sign in to submit your verification answer.');
      }
      if (foundItem.type !== 'found' || foundItem.isLegacy) {
        throw new Error('This listing does not support the Q&A claim workflow.');
      }
      if (foundItem.reporterId === currentUser.uid) {
        throw new Error('You cannot answer the verification question on your own found report.');
      }
      if (foundItem.statusLabel === 'Returned Safely') {
        throw new Error('This found item has already been returned safely.');
      }

      const trimmedAnswer = answer.trim().slice(0, BLUEPRINT_CONSTRAINTS.claim.answerMax);
      if (trimmedAnswer.length < BLUEPRINT_CONSTRAINTS.claim.answerMin) {
        throw new Error('Please provide at least 2 characters in your verification answer.');
      }

      const alreadySubmitted = myClaimResponses.some((r) => r.foundItemId === foundItem.id);
      if (alreadySubmitted) {
        throw new Error('You have already submitted an answer for this found item.');
      }

      const responseId = `resp_${foundItem.id}_${currentUser.uid}`;
      const responseRef = doc(db, 'claimResponses', responseId);

      const claimantName = (
        currentUser.displayName ||
        currentUser.email?.split('@')[0] ||
        'Community Member'
      )
        .trim()
        .slice(0, BLUEPRINT_CONSTRAINTS.claim.claimantNameMax);
      const notifId = generateCleanId('notif');

      try {
        const batch = writeBatch(db);
        batch.set(responseRef, {
          foundItemId: foundItem.id,
          foundItemName: foundItem.title.slice(0, BLUEPRINT_CONSTRAINTS.item.nameMax),
          finderId: foundItem.reporterId,
          claimantId: currentUser.uid,
          claimantName,
          answer: trimmedAnswer,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'notifications', notifId), {
          recipientId: foundItem.reporterId,
          actorId: currentUser.uid,
          actorName: claimantName,
          type: 'answer_submitted',
          title: 'New verification answer received',
          message: `${claimantName} answered your question for "${foundItem.title}".`,
          foundItemId: foundItem.id,
          read: false,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `claimResponses/${responseId}`);
      }
    },
    [myClaimResponses]
  );

  // Finder opens or resumes an independent private 1-to-1 conversation with ANY claimant
  const selectClaimantAndStartChat = useCallback(
    async (foundItem: ItemReport, response: ClaimResponse): Promise<string> => {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error('Authentication required.');
      if (foundItem.reporterId !== currentUser.uid) {
        throw new Error('Only the finder can start a private conversation.');
      }

      const convId = `conv_${foundItem.id}_${response.claimantId}`;
      const existingLocal = conversations.find((c) => c.id === convId);
      if (existingLocal) {
        return existingLocal.id;
      }

      const existingConv = await getDoc(doc(db, 'conversations', convId)).catch(() => null);
      if (existingConv?.exists()) {
        return convId;
      }

      if (foundItem.statusLabel === 'Returned Safely') {
        throw new Error('This found item has already been returned safely.');
      }

      const finderName = (
        foundItem.reporterName ||
        currentUser.displayName ||
        'Finder'
      )
        .trim()
        .slice(0, BLUEPRINT_CONSTRAINTS.item.reporterNameMax);
      const notifId = generateCleanId('notif');

      try {
        const batch = writeBatch(db);
        if (foundItem.statusLabel === 'Active') {
          batch.update(doc(db, 'foundItems', foundItem.id), {
            status: 'In Discussion',
            updatedAt: serverTimestamp(),
          });
        }
        if (response.status === 'pending') {
          batch.update(doc(db, 'claimResponses', response.id), {
            status: 'selected',
            updatedAt: serverTimestamp(),
          });
        }
        batch.set(doc(db, 'conversations', convId), {
          foundItemId: foundItem.id,
          foundItemName: foundItem.title.slice(0, BLUEPRINT_CONSTRAINTS.item.nameMax),
          finderId: foundItem.reporterId,
          finderName,
          claimantId: response.claimantId,
          claimantName: response.claimantName,
          participantIds: [foundItem.reporterId, response.claimantId],
          status: 'Active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'notifications', notifId), {
          recipientId: response.claimantId,
          actorId: currentUser.uid,
          actorName: finderName,
          type: 'claimant_selected',
          title: 'Private conversation started',
          message: `${finderName} started a private chat with you for "${foundItem.title}".`,
          foundItemId: foundItem.id,
          conversationId: convId,
          read: false,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
        return convId;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `conversations/${convId}`);
      }
    },
    [conversations]
  );

  // Confirmed owner voluntarily opts in to discuss an optional personal thank-you gift privately with the finder
  const openThankYouGiftChat = useCallback(
    async (foundItemId: string): Promise<string> => {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error('Please sign in to continue.');

      const foundSnap = await getDoc(doc(db, 'foundItems', foundItemId));
      if (!foundSnap.exists()) {
        throw new Error('Matching found item record could not be found.');
      }
      const fData = foundSnap.data();
      if (fData.status !== 'Returned Safely' || fData.confirmedOwnerId !== currentUser.uid) {
        throw new Error(
          'Only the original owner who confirmed receiving this item can open a thank-you gift chat.'
        );
      }

      const convId = `conv_${foundItemId}_${currentUser.uid}`;
      const convRef = doc(db, 'conversations', convId);
      const convSnap = await getDoc(convRef).catch(() => null);

      if (convSnap?.exists()) {
        const cData = convSnap.data();
        if (!cData.thankYouGiftOpen) {
          try {
            await updateDoc(convRef, {
              thankYouGiftOpen: true,
              updatedAt: serverTimestamp(),
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, `conversations/${convId}`);
          }
        }
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, thankYouGiftOpen: true } : c))
        );
        return convId;
      }

      const ownerName = (
        currentUser.displayName ||
        currentUser.email?.split('@')[0] ||
        'Owner'
      )
        .trim()
        .slice(0, BLUEPRINT_CONSTRAINTS.profile.displayNameMax);
      const finderId = String(fData.finderId);
      const finderName = String(fData.finderName || 'Finder').slice(
        0,
        BLUEPRINT_CONSTRAINTS.item.reporterNameMax
      );
      const foundItemName = String(fData.itemName || 'Found Item').slice(
        0,
        BLUEPRINT_CONSTRAINTS.item.nameMax
      );
      const now = Date.now();

      try {
        await setDoc(convRef, {
          foundItemId,
          foundItemName,
          finderId,
          finderName,
          claimantId: currentUser.uid,
          claimantName: ownerName,
          participantIds: [finderId, currentUser.uid],
          status: 'Closed',
          closedAt: serverTimestamp(),
          thankYouGiftOpen: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `conversations/${convId}`);
      }

      setConversations((prev) => {
        if (prev.some((c) => c.id === convId)) return prev;
        return [
          {
            id: convId,
            foundItemId,
            foundItemName,
            finderId,
            finderName,
            claimantId: currentUser.uid,
            claimantName: ownerName,
            participantIds: [finderId, currentUser.uid],
            status: 'Closed',
            createdAtMs: now,
            closedAtMs: now,
            thankYouGiftOpen: true,
          },
          ...prev,
        ];
      });
      return convId;
    },
    []
  );

  // Send text and/or optional photo in private 1-to-1 conversation
  const sendChatMessage = useCallback(
    async (conversation: Conversation, text: string, imageFile?: File | null) => {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error('Please sign in to send messages.');
      if (conversation.status !== 'Active' && !conversation.thankYouGiftOpen) {
        throw new Error('This conversation is closed because the item was returned safely.');
      }
      if (!conversation.participantIds.includes(currentUser.uid)) {
        throw new Error('You do not have permission to send messages in this conversation.');
      }

      const cleanText = text.trim().slice(0, BLUEPRINT_CONSTRAINTS.chat.textMax);
      if (!cleanText && !imageFile) {
        throw new Error('Please enter a message or choose a photo to send.');
      }

      let imageUrl: string | undefined;
      let imagePath: string | undefined;

      if (imageFile) {
        if (!isSupportedImageFile(imageFile)) {
          throw new Error('Please choose a valid image file from your gallery.');
        }
        if (imageFile.size > BLUEPRINT_CONSTRAINTS.chat.maxImageBytes) {
          throw new Error('Photo must be 10 MB or smaller.');
        }

        const prepared = await prepareChatImage(imageFile);
        const baseName = imageFile.name
          .replace(/\.[^/.]+$/, '')
          .replace(/[^a-zA-Z0-9._-]/g, '_')
          .slice(0, 60) || 'photo';
        const ext = prepared.contentType === 'image/jpeg' ? 'jpg' : 'png';
        const candidatePath = `chat-images/${conversation.id}/${conversation.finderId}_${conversation.claimantId}/${Date.now()}_${baseName}.${ext}`;
        const storageRef = ref(storage, candidatePath);

        try {
          const uploadPromise = (async () => {
            await uploadBytes(storageRef, prepared.blob, {
              contentType: prepared.contentType,
            });
            return getDownloadURL(storageRef);
          })();
          const timeoutPromise = new Promise<never>((_, reject) => {
            setTimeout(() => reject(new Error('storage-timeout')), 8000);
          });
          imageUrl = await Promise.race([uploadPromise, timeoutPromise]);
          imagePath = candidatePath;
        } catch {
          if (prepared.dataUrl) {
            imageUrl = prepared.dataUrl;
            imagePath = undefined;
          } else {
            throw new Error('Unable to process this photo. Please try a smaller JPG or PNG image.');
          }
        }
      }

      const senderName = (
        currentUser.displayName ||
        currentUser.email?.split('@')[0] ||
        'Participant'
      )
        .trim()
        .slice(0, BLUEPRINT_CONSTRAINTS.profile.displayNameMax);

      const otherParticipantId =
        currentUser.uid === conversation.finderId
          ? conversation.claimantId
          : conversation.finderId;

      const msgId = generateCleanId('msg');
      const notifId = generateCleanId('notif');
      const preview = (cleanText || 'Shared a photo').slice(
        0,
        BLUEPRINT_CONSTRAINTS.chat.previewMax
      );

      const messagePayload: Record<string, unknown> = {
        conversationId: conversation.id,
        foundItemId: conversation.foundItemId,
        finderId: conversation.finderId,
        claimantId: conversation.claimantId,
        participantIds: conversation.participantIds,
        senderId: currentUser.uid,
        senderName,
        text: cleanText,
        createdAt: serverTimestamp(),
      };
      if (imageUrl) {
        messagePayload.imageUrl = imageUrl;
      }
      if (imagePath) {
        messagePayload.imagePath = imagePath;
      }

      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'messages', msgId), messagePayload);
        batch.update(doc(db, 'conversations', conversation.id), {
          lastMessageText: preview,
          lastMessageAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'notifications', notifId), {
          recipientId: otherParticipantId,
          actorId: currentUser.uid,
          actorName: senderName,
          type: 'new_message',
          title: `New message about ${conversation.foundItemName}`,
          message: `${senderName}: ${preview}`.slice(0, 300),
          foundItemId: conversation.foundItemId,
          conversationId: conversation.id,
          read: false,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `messages/${msgId}`);
      }
    },
    []
  );

  const markNotificationRead = useCallback(async (notificationId: string) => {
    if (!auth.currentUser) return;
    try {
      await updateDoc(doc(db, 'notifications', notificationId), { read: true });
    } catch {
      // Non-fatal
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    if (!auth.currentUser) return;
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      unread.forEach((n) => {
        batch.update(doc(db, 'notifications', n.id), { read: true });
      });
      await batch.commit();
    } catch {
      // Non-fatal
    }
  }, [notifications]);

  const updateNeighborhood = useCallback(async (neighborhood: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    const clean = neighborhood
      .trim()
      .slice(0, BLUEPRINT_CONSTRAINTS.profile.neighborhoodMax);
    if (!clean) return;

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', currentUser.uid), {
        neighborhood: clean,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'samaritans', currentUser.uid), {
        district: clean,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setUserProfile((prev) => (prev ? { ...prev, neighborhood: clean } : prev));
      setSamaritanProfile((prev) => (prev ? { ...prev, district: clean } : prev));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${currentUser.uid}`);
    }
  }, []);

  const lostItems = useMemo(
    () => [...cloudLostItems].sort((a, b) => b.createdAtMs - a.createdAtMs),
    [cloudLostItems]
  );

  const foundItems = useMemo(
    () => [...cloudFoundItems].sort((a, b) => b.createdAtMs - a.createdAtMs),
    [cloudFoundItems]
  );

  const items = useMemo(
    () => [...lostItems, ...foundItems].sort((a, b) => b.createdAtMs - a.createdAtMs),
    [lostItems, foundItems]
  );

  const claimResponses = useMemo(() => {
    const map = new Map<string, ClaimResponse>();
    [...incomingClaimResponses, ...myClaimResponses].forEach((r) => map.set(r.id, r));
    return Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [incomingClaimResponses, myClaimResponses]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const leaderboard = useMemo(
    () =>
      cloudSamaritans
        .filter((s) => s.itemsReturned > 0 && (s.updatedAtMs ?? 0) >= CLEAN_SLATE_EPOCH_MS)
        .sort((a, b) => b.points - a.points),
    [cloudSamaritans]
  );

  const value = useMemo<FindBackContextValue>(
    () => ({
      user,
      authReady,
      userProfile,
      samaritanProfile,
      items,
      lostItems,
      foundItems,
      leaderboard,
      claimResponses,
      myClaimResponses,
      incomingClaimResponses,
      conversations,
      messages,
      notifications,
      unreadNotificationsCount,
      rewardTransactions,
      isLoadingData,
      authError,
      authNotice,
      clearAuthError,
      clearAuthNotice,
      signInWithGoogle,
      registerWithEmail,
      loginWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      logout,
      createLostItem,
      createFoundItem,
      updateLostItem,
      updateFoundItem,
      deleteReport,
      markLostItemReceived,
      submitClaimResponse,
      selectClaimantAndStartChat,
      sendChatMessage,
      openThankYouGiftChat,
      markNotificationRead,
      markAllNotificationsRead,
      updateNeighborhood,
    }),
    [
      user,
      authReady,
      userProfile,
      samaritanProfile,
      items,
      lostItems,
      foundItems,
      leaderboard,
      claimResponses,
      myClaimResponses,
      incomingClaimResponses,
      conversations,
      messages,
      notifications,
      unreadNotificationsCount,
      rewardTransactions,
      isLoadingData,
      authError,
      authNotice,
      clearAuthError,
      clearAuthNotice,
      signInWithGoogle,
      registerWithEmail,
      loginWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      logout,
      createLostItem,
      createFoundItem,
      updateLostItem,
      updateFoundItem,
      deleteReport,
      markLostItemReceived,
      submitClaimResponse,
      selectClaimantAndStartChat,
      sendChatMessage,
      openThankYouGiftChat,
      markNotificationRead,
      markAllNotificationsRead,
      updateNeighborhood,
    ]
  );

  return <FindBackContext.Provider value={value}>{children}</FindBackContext.Provider>;
}

export function useFindBack() {
  const ctx = useContext(FindBackContext);
  if (!ctx) {
    throw new Error('useFindBack must be used inside FindBackProvider');
  }
  return ctx;
}

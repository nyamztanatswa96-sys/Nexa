import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from './config';
import { handleFirestoreError, OperationType } from './errorHandler';
import type { OrderRecord, Reel, ShopReview, UserAccount } from '../types/nexa';

const safeId = (raw: string) =>
  raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || 'item_1';

const clampStr = (val: string, max: number) => val.trim().slice(0, max);

export async function syncUserProfileToCloud(payload: {
  user: UserAccount;
  walletBalance: number;
  leeBalance: number;
  streakDays: number;
  privateProfile: boolean;
  connectedWallet: string;
  phone?: string;
  shippingAddress?: string;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;

  const profilePath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;

  try {
    await setDoc(
      doc(db, 'users', uid),
      {
        uid: safeId(uid),
        name: clampStr(payload.user.name || 'Nexa Member', 80),
        handle: clampStr(
          payload.user.handle.startsWith('@') ? payload.user.handle : `@${payload.user.handle}`,
          40
        ).replace(/[^@a-zA-Z0-9._-]/g, ''),
        bio: clampStr(payload.user.bio || '', 150),
        location: clampStr(payload.user.location || '', 80),
        avatarUrl: clampStr(payload.user.avatarUrl || '', 600),
        category: clampStr(payload.user.selectedCategories[0] || 'Minimal', 40),
        followers: Number.isFinite(payload.user.followers) ? payload.user.followers : 0,
        following: Number.isFinite(payload.user.following) ? payload.user.following : 0,
        verified: Boolean(payload.user.verified),
        privateProfile: Boolean(payload.privateProfile),
        walletBalance: Number(payload.walletBalance.toFixed(2)),
        leeBalance: Number(payload.leeBalance.toFixed(2)),
        streakDays: Math.max(0, Math.min(365, Math.round(payload.streakDays))),
        selectedCategories: payload.user.selectedCategories.slice(0, 10),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }

  try {
    await setDoc(
      doc(db, 'users', uid, 'private', 'info'),
      {
        uid: safeId(uid),
        email: clampStr(auth.currentUser?.email || payload.user.email || '', 160),
        phone: clampStr(payload.phone || '', 32),
        shippingAddress: clampStr(payload.shippingAddress || '', 240),
        connectedWallet: clampStr(payload.connectedWallet || 'Card', 80),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }
}

export async function loadUserProfileFromCloud(uid: string) {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? snap.data() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveOrderToCloud(order: OrderRecord): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const orderId = safeId(order.id);
  const path = `users/${uid}/orders/${orderId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'orders', orderId), {
      id: orderId,
      ownerId: safeId(uid),
      status: order.status,
      paymentMethod: clampStr(order.paymentMethod || 'Card', 80),
      total: Number(order.total.toFixed(2)),
      rewardEarned: Number(order.rewardEarned.toFixed(2)),
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
      summaryTitle: clampStr(order.items[0]?.title || 'Nexa Order', 120),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function publishReelToCloud(reel: Reel): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const reelId = safeId(reel.id);
  const path = `reels/${reelId}`;
  try {
    await setDoc(doc(db, 'reels', reelId), {
      id: reelId,
      ownerId: safeId(uid),
      creatorName: clampStr(reel.creatorName, 80),
      creatorHandle: clampStr(reel.creatorHandle, 40),
      caption: clampStr(reel.caption, 300),
      category: clampStr(reel.category, 40),
      mediaUrl: clampStr(reel.imageUrl, 600),
      soundTrack: clampStr(reel.soundTrack, 100),
      featuredProductId: safeId(reel.featuredProductId),
      overlayVariant: reel.overlayVariant,
      likes: 1,
      views: 1,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveShopReviewToCloud(review: ShopReview): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const reviewId = safeId(review.id);
  const path = `shopReviews/${reviewId}`;
  try {
    await setDoc(doc(db, 'shopReviews', reviewId), {
      id: reviewId,
      ownerId: safeId(uid),
      authorName: clampStr(review.authorName, 80),
      rating: Math.max(1, Math.min(5, Math.round(review.rating))),
      comment: clampStr(review.comment, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMyOrdersFromCloud(): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) return 0;
  const path = `users/${uid}/orders`;
  try {
    const q = query(
      collection(db, 'users', uid, 'orders'),
      where('ownerId', '==', safeId(uid)),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

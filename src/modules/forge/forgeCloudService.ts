import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../auth/firebase';
import { validateForgeRecipe } from './forgeLogic';
import type { ForgeReceiptPayload, ForgeRecipe } from './types';

const FORGE_RECIPES_DEF_ID = 'forge_recipes';

/**
 * Loads admin-published custom forge recipes from permanent static game_definitions.
 */
export async function loadCustomForgeRecipesFromCloud(): Promise<ForgeRecipe[]> {
  try {
    const snap = await getDoc(doc(db, 'game_definitions', FORGE_RECIPES_DEF_ID));
    if (!snap.exists()) return [];
    const raw = snap.data() as Record<string, unknown>;
    const payload = raw.payload as Record<string, unknown> | undefined;
    if (!payload || !Array.isArray(payload.recipes)) return [];
    const valid: ForgeRecipe[] = [];
    for (const entry of payload.recipes) {
      const clean = validateForgeRecipe(entry);
      if (clean) valid.push(clean);
    }
    return valid;
  } catch (err) {
    console.warn('Could not load custom forge recipes from cloud:', err);
    return [];
  }
}

/**
 * Publishes data-driven custom forge recipes to /game_definitions/forge_recipes.
 * Firestore rules restrict this strictly to verified admins.
 */
export async function publishCustomForgeRecipesToCloud(
  recipes: readonly ForgeRecipe[],
): Promise<boolean> {
  try {
    await setDoc(doc(db, 'game_definitions', FORGE_RECIPES_DEF_ID), {
      definitionId: FORGE_RECIPES_DEF_ID,
      schemaVersion: 1,
      payload: {
        recipes: recipes.map((r) => ({
          id: r.id,
          ...(r.localeKey ? { localeKey: r.localeKey } : {}),
          ...(r.customName ? { customName: r.customName } : {}),
          outputItemId: r.outputItemId,
          outputQuantity: r.outputQuantity ?? 1,
          targetRarity: r.targetRarity,
          ingredients: r.ingredients.map((i) => ({ itemId: i.itemId, quantity: i.quantity })),
          currencyId: 'gold',
          currencyCost: r.currencyCost,
          requiredForgeLevel: r.requiredForgeLevel,
          startsDiscovered: r.startsDiscovered ?? true,
          xpReward: r.xpReward,
          isCustom: true,
          ...(r.createdBy ? { createdBy: r.createdBy } : {}),
          ...(r.createdAt ? { createdAt: r.createdAt } : {}),
        })),
      },
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('Failed publishing custom forge recipes to cloud:', err);
    return false;
  }
}

/**
 * Records an immutable server-timestamped blacksmith receipt under
 * /players/{uid}/forge_receipts/{receiptId} for cloud auditability.
 */
export async function recordForgeReceiptToCloud(
  uid: string,
  receipt: ForgeReceiptPayload,
): Promise<boolean> {
  try {
    await setDoc(doc(db, 'players', uid, 'forge_receipts', receipt.receiptId), {
      receiptId: receipt.receiptId,
      uid,
      action: receipt.action,
      targetItemId: receipt.targetItemId,
      ...(receipt.targetInstanceId ? { targetInstanceId: receipt.targetInstanceId } : {}),
      goldDelta: Math.floor(receipt.goldDelta),
      xpGained: Math.floor(receipt.xpGained),
      afterLevel: Math.floor(receipt.afterLevel),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('Could not record forge receipt to cloud:', err);
    return false;
  }
}

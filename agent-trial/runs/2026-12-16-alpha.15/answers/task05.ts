import { proofs } from '@proveanything/smartlinks'

export async function isClaimed(
  collectionId: string,
  productId: string,
  proofId: string,
): Promise<boolean> {
  const proof = await proofs.get(proofId, { collectionId, productId })
  // A pre-allocated proof that nobody has taken yet is marked claimable + virtual.
  if (proof.claimable === true && proof.virtual === true) return false
  // The owner is proof.userId.
  return typeof proof.userId === 'string' && proof.userId.length > 0
}

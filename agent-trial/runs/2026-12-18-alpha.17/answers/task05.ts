import { proofs } from '@proveanything/smartlinks'

export async function isClaimed(collectionId: string, productId: string, proofId: string): Promise<boolean> {
  const proof = await proofs.get(proofId, { collectionId, productId })
  // docs/proof-claiming-methods.md, "Is this proof claimed?": test `claimable`, never `userId`.
  // Older proofs may carry the flag inside `values`.
  const open = proof.claimable === true || proof.values?.claimable === true
  return !open
}

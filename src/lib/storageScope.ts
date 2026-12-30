/** Set exactly once before importing App and its Dexie consumers. */
let accountId: string | null = null;
export function selectStorageScope(userId: string | null) {
  accountId = userId;
}
export const currentAccountId = () => accountId;
export function storageDatabaseName() {
  return accountId ? `campus-capsule-v1-account-${accountId}` : 'campus-capsule-v1';
}

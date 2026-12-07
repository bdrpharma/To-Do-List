import { createContext, useContext } from 'react'

/**
 * Which user's storage `useLocalStorage` reads and writes.
 * Inside <StorageScope userId="…"> keys become `dayflow:u:<userId>:<key>`;
 * outside (e.g. on the sign-in pages) they are device-level `dayflow:<key>`.
 */
const StorageScopeContext = createContext(null)

export function StorageScope({ userId, children }) {
  return <StorageScopeContext.Provider value={userId}>{children}</StorageScopeContext.Provider>
}

export const useStorageScope = () => useContext(StorageScopeContext)

/**
 * Query keys for React Query
 * Centralized to avoid typos and ensure consistency
 */

export const queryKeys = {
  // Auth
  auth: {
    me: ["auth", "me"] as const,
  },

  // Watch Items
  watchItems: {
    all: ["items"] as const,
    detail: (id: string) => ["item", id] as const,
    history: (id: string) => ["item", id, "history"] as const,
  },

  // Notifications
  notifications: {
    all: ["notifications"] as const,
    unread: ["notifications", "unread"] as const,
    preferences: ["notifications", "preferences"] as const,
  },

  // Sources
  sources: {
    all: ["sources"] as const,
  },
} as const

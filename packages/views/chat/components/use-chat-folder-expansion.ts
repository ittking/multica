import { useState } from "react";
import type { ChatSession } from "@multica/core/types";

export function useChatFolderExpansion(sessions: ChatSession[], activeSessionId: string | null) {
  const activeFolderId = sessions.find(
    (session) => session.id === activeSessionId && session.status !== "archived",
  )?.folder_id ?? null;
  const [expansion, setExpansion] = useState(() => ({
    activeFolderId,
    expandedFolders: new Set(activeFolderId ? [activeFolderId] : []),
  }));

  if (expansion.activeFolderId !== activeFolderId) {
    setExpansion({
      activeFolderId,
      expandedFolders: activeFolderId
        ? new Set([...expansion.expandedFolders, activeFolderId])
        : expansion.expandedFolders,
    });
  }

  function onToggleFolder(folderId: string) {
    setExpansion((previous) => {
      const expandedFolders = new Set(previous.expandedFolders);
      if (expandedFolders.has(folderId)) expandedFolders.delete(folderId);
      else expandedFolders.add(folderId);
      return { ...previous, expandedFolders };
    });
  }

  return { expandedFolders: expansion.expandedFolders, onToggleFolder };
}

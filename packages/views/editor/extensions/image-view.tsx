"use client";

/**
 * ImageView — Tiptap NodeView for the image node.
 *
 * Thin wrapper around the unified `<Attachment>` dispatcher. All rendering
 * (figure, hover toolbar, lightbox/preview) lives there. The NodeView only
 * forwards Tiptap's editor-context hints (editable, selected, deleteNode).
 */

import { createContext, use } from "react";
import { createPortal } from "react-dom";
import { NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import { Attachment } from "../attachment";
import { removeUploadNode } from "./file-upload";

export const ComposerImagePreviewContext = createContext<{
  target: HTMLElement | null;
  onRemove: () => void;
} | null>(null);

function ImageView({ node, editor, selected, deleteNode }: NodeViewProps) {
  const composer = use(ComposerImagePreviewContext);
  const src = (node.attrs.src as string) || "";
  const alt = (node.attrs.alt as string) || "";
  const uploading = node.attrs.uploading as boolean;
  const width = (node.attrs.width as number | null) ?? undefined;
  const height = (node.attrs.height as number | null) ?? undefined;

  const deleteImage = () => {
    const uploadId = node.attrs.uploadId as string | null;
    if (composer && uploading && uploadId) {
      removeUploadNode(editor, uploadId);
    } else {
      deleteNode();
    }
  };
  const attachment = {
    kind: "url" as const,
    url: src,
    filename: alt,
    uploading,
    // Intrinsic dimensions reserve the <img> box pre-decode (no shift).
    width,
    height,
    forceKind: "image" as const,
  };

  if (composer) {
    // The inline preview is the editable node. The larger preview above
    // the text shares its upload and disappears with the same node.
    return (
      <NodeViewWrapper as="span">
        <Attachment attachment={attachment} layout="composer-inline-image" editable={editor.isEditable} selected={selected} />
        {composer.target && createPortal(
          <Attachment
            attachment={attachment}
            layout="composer-image"
            editable={editor.isEditable}
            onDelete={editor.isEditable ? () => {
              deleteImage();
              composer.onRemove();
              editor.commands.focus();
            } : undefined}
          />,
          composer.target,
        )}
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper>
      <Attachment
        attachment={attachment}
        editable={editor.isEditable}
        selected={selected}
        onDelete={deleteImage}
      />
    </NodeViewWrapper>
  );
}

export { ImageView };

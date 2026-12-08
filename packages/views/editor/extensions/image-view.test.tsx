// @vitest-environment jsdom

import { useState } from "react";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { expect, it, vi } from "vitest";
import { renderWithI18n } from "../../test/i18n";
import { InlineImageExtension } from "./index";
import { ComposerImagePreviewContext } from "./image-view";

const source = "https://example.test/screenshot.png";
const markdown = `Draft text ![Screenshot](${source}) after`;

function Composer({ capture, onRemove }: {
  capture: (editor: Editor) => void;
  onRemove: () => void;
}) {
  const [target, setTarget] = useState<HTMLDivElement | null>(null);
  const editor = useEditor({
    extensions: [StarterKit, InlineImageExtension, Markdown],
    contentType: "markdown",
    content: markdown,
    onCreate: ({ editor: instance }) => capture(instance),
  });

  return (
    <>
      <div ref={setTarget} data-testid="previews" />
      <ComposerImagePreviewContext.Provider value={{ target, onRemove }}>
        <div data-testid="text"><EditorContent editor={editor} /></div>
      </ComposerImagePreviewContext.Provider>
    </>
  );
}

it("keeps a visible image on the text line and removes both previews with Backspace", async () => {
  let editor: Editor | undefined;
  const onRemove = vi.fn(() => editor?.getMarkdown().trim());
  renderWithI18n(
    <QueryClientProvider client={new QueryClient()}>
      <Composer capture={(value) => { editor = value; }} onRemove={onRemove} />
    </QueryClientProvider>,
  );

  const rail = within(screen.getByTestId("previews"));
  const text = within(screen.getByTestId("text"));
  expect(await rail.findByRole("img", { name: "Screenshot" })).toHaveAttribute("src", source);
  const inline = text.getByRole("img", { name: "Screenshot" });
  expect(inline.closest("p")?.textContent).toBe("Draft text  after");
  expect(editor?.getMarkdown().trim()).toBe(markdown);

  act(() => {
    const instance = editor!;
    instance.state.doc.descendants((node, pos) => {
      if (node.type.name === "image") instance.commands.setTextSelection(pos + node.nodeSize);
    });
    instance.commands.keyboardShortcut("Backspace");
  });

  await waitFor(() => expect(rail.queryByRole("img")).toBeNull());
  expect(text.queryByRole("img")).toBeNull();
  expect(editor?.getMarkdown().trim()).toBe("Draft text  after");

  act(() => {
    editor?.commands.setContent(`![Standalone](${source})`, { contentType: "markdown" });
  });
  expect(await text.findByRole("img", { name: "Standalone" })).toBeInTheDocument();
  await act(async () => { fireEvent.click(rail.getByRole("button", { name: "Remove" })); });
  expect(onRemove).toHaveReturnedWith("");
  await waitFor(() => expect(text.queryByRole("img")).toBeNull());
});

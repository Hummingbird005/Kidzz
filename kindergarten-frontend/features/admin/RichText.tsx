"use client";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, Quote, Redo2, Underline, Undo2 } from "lucide-react";
import { useState } from "react";
import { cx } from "@/lib/format";

export function RichText({ value, onChange, label }: { value: string; onChange: (html: string) => void; label: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const editor = useEditor({
    extensions: [StarterKit.configure({ link: { openOnClick: false }, code: false, codeBlock: false })],
    content: value, immediatelyRender: false,
    editorProps: { attributes: { class: "prose-kg min-h-40 px-4 py-3 focus:outline-none", "aria-label": label, role: "textbox" } },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
  });
  // Re-render the toolbar when the selection changes.
  useEditorState({ editor, selector: ({ editor }) => editor?.state.selection.from });
  if (!editor) return <div className="skeleton h-52" />;

  const run = () => editor.chain().focus();
  const link = () => setUrl(url === null ? ((editor.getAttributes("link").href as string) ?? "") : null);
  const applyLink = () => {
    const href = url?.trim() ?? "";
    if (href) run().extendMarkRange("link").setLink({ href: /^(https?:|mailto:|tel:|\/)/i.test(href) ? href : `https://${href}` }).run();
    else run().extendMarkRange("link").unsetLink().run();
    setUrl(null);
  };
  const tools = [
    ["Aldin", Bold, () => run().toggleBold().run(), "bold"], ["Cursiv", Italic, () => run().toggleItalic().run(), "italic"],
    ["Subliniat", Underline, () => run().toggleUnderline().run(), "underline"],
    ["Titlu", Heading2, () => run().toggleHeading({ level: 2 }).run(), "h2"], ["Subtitlu", Heading3, () => run().toggleHeading({ level: 3 }).run(), "h3"],
    ["Listă", List, () => run().toggleBulletList().run(), "bulletList"], ["Listă numerotată", ListOrdered, () => run().toggleOrderedList().run(), "orderedList"],
    ["Citat", Quote, () => run().toggleBlockquote().run(), "blockquote"], ["Link", Link2, link, "link"],
    ["Anulează", Undo2, () => run().undo().run(), ""], ["Refă", Redo2, () => run().redo().run(), ""],
  ] as const;

  return (
    <div className="overflow-hidden rounded-lg border border-ink/25 bg-white focus-within:border-brand focus-within:ring-4 focus-within:ring-lavender/60">
      <div role="toolbar" aria-label="Formatare" className="flex flex-wrap gap-1 border-b border-ink/10 p-1.5">
        {tools.map(([name, Glyph, action, mark]) => (
          <button key={name} type="button" title={name} aria-label={name} onClick={action}
            className={cx("cursor-pointer rounded-lg p-2 hover:bg-lavender-soft",
              (mark === "h2" ? editor.isActive("heading", { level: 2 }) : mark === "h3" ? editor.isActive("heading", { level: 3 }) : mark && editor.isActive(mark)) && "bg-lavender")}>
            <Glyph className="size-4" aria-hidden />
          </button>
        ))}
      </div>
      {url !== null && (
        <div className="flex flex-wrap items-center gap-2 border-b border-ink/10 bg-[#fafbfd] p-2">
          <input className="input !w-auto min-w-40 flex-1" aria-label="Adresa linkului" placeholder="https://…" autoFocus value={url} onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyLink(); } if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setUrl(null); } }} />
          <button type="button" className="btn-secondary btn-sm" onClick={applyLink}>{url.trim() ? "Aplică" : "Scoate linkul"}</button>
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}

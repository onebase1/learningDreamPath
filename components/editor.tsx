"use client";

import { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  RemoveFormatting,
  Heading1,
  Heading2,
  Heading3,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface EditorProps {
  onChange: (value: string) => void;
  value?: string;
  initialContent?: string;
  placeholder?: string;
}

export const Editor = ({
  onChange,
  value,
  initialContent = "",
  placeholder = "Start writing...",
}: EditorProps) => {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content: value ?? initialContent,
    editorProps: {
      attributes: {
        class:
          "rich-text-content min-h-[200px] w-full px-3 py-2 text-base focus:outline-none",
      },
    },
    onUpdate: ({ editor: instance }) => {
      const html = instance.isEmpty ? "" : instance.getHTML();
      onChange(html);
    },
  });

  // Keep controlled value in sync (e.g. react-hook-form reset or external update)
  useEffect(() => {
    if (!editor || value === undefined) return;
    const currentHtml = editor.isEmpty ? "" : editor.getHTML();
    if (value !== currentHtml) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value]);

  if (!editor) {
    return (
      <div className="h-64 w-full bg-gray-100 rounded-md animate-pulse" />
    );
  }

  const toolbarBtn = (active: boolean) =>
    cn(
      "inline-flex items-center justify-center rounded p-1.5 text-slate-700 hover:bg-slate-200 transition-colors",
      active && "bg-slate-200 text-slate-900 font-semibold"
    );

  return (
    <div className="editor-container rounded-md border border-slate-300 bg-white overflow-hidden">
      <div
        role="toolbar"
        aria-label="Formatting toolbar"
        className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-2 py-1.5"
      >
        <button
          type="button"
          title="Heading 1"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={toolbarBtn(editor.isActive("heading", { level: 1 }))}
        >
          <Heading1 className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Heading 2"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={toolbarBtn(editor.isActive("heading", { level: 2 }))}
        >
          <Heading2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Heading 3"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={toolbarBtn(editor.isActive("heading", { level: 3 }))}
        >
          <Heading3 className="h-4 w-4" />
        </button>

        <span className="mx-1 h-4 w-px bg-slate-300" />

        <button
          type="button"
          title="Bold"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={toolbarBtn(editor.isActive("bold"))}
        >
          <Bold className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Italic"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={toolbarBtn(editor.isActive("italic"))}
        >
          <Italic className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Underline"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={toolbarBtn(editor.isActive("underline"))}
        >
          <Underline className="h-4 w-4" />
        </button>

        <span className="mx-1 h-4 w-px bg-slate-300" />

        <button
          type="button"
          title="Ordered List"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={toolbarBtn(editor.isActive("orderedList"))}
        >
          <ListOrdered className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Bullet List"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={toolbarBtn(editor.isActive("bulletList"))}
        >
          <List className="h-4 w-4" />
        </button>

        <span className="mx-1 h-4 w-px bg-slate-300" />

        <button
          type="button"
          title="Align Left"
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
          className={toolbarBtn(editor.isActive({ textAlign: "left" }))}
        >
          <AlignLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Align Center"
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
          className={toolbarBtn(editor.isActive({ textAlign: "center" }))}
        >
          <AlignCenter className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Align Right"
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
          className={toolbarBtn(editor.isActive({ textAlign: "right" }))}
        >
          <AlignRight className="h-4 w-4" />
        </button>

        <span className="mx-1 h-4 w-px bg-slate-300" />

        <button
          type="button"
          title="Clear Formatting"
          onClick={() =>
            editor.chain().focus().clearNodes().unsetAllMarks().run()
          }
          className={toolbarBtn(false)}
        >
          <RemoveFormatting className="h-4 w-4" />
        </button>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
};

export default Editor;

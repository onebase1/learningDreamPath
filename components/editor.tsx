"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

// Import Quill with dynamic import to avoid SSR issues
const ReactQuill = dynamic(() => import('react-quill'), { ssr: false });
import 'react-quill/dist/quill.snow.css';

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
  placeholder = "Start writing..."
}: EditorProps) => {
  const [isMounted, setIsMounted] = useState(false);
  const [content, setContent] = useState(value ?? initialContent);

  // Wait until component is mounted to render ReactQuill
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Keep controlled value in sync (e.g. react-hook-form)
  useEffect(() => {
    if (value !== undefined) {
      setContent(value);
    }
  }, [value]);

  // Handle content change
  const handleChange = (nextValue: string) => {
    setContent(nextValue);
    onChange(nextValue);
  };

  // Quill editor modules configuration
  const modules = {
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline'],
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      [{ 'align': [] }],
      ['clean']
    ],
  };

  // Quill editor formats
  const formats = [
    'header',
    'bold', 'italic', 'underline',
    'list', 'bullet',
    'align'
  ];

  if (!isMounted) {
    return (
      <div className="h-64 w-full bg-gray-100 rounded-md animate-pulse"></div>
    );
  }

  return (
    <div className="editor-container">
      <ReactQuill
        theme="snow"
        value={content}
        onChange={handleChange}
        modules={modules}
        formats={formats}
        placeholder={placeholder}
        className="min-h-[200px]"
      />
    </div>
  );
};

export default Editor;

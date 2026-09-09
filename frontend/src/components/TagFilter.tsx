import { useState, useRef, useEffect } from "react";
import { X, ChevronDown, Tag } from "lucide-react";
import type { TagCount } from "../api/recipes";

interface Props {
  tags: TagCount[];
  selected: string[];
  onChange: (tags: string[]) => void;
}

export default function TagFilter({ tags, selected, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = tags.filter(
    ({ tag }) =>
      tag.toLowerCase().includes(search.toLowerCase()) && !selected.includes(tag)
  );

  const toggle = (tag: string) => {
    onChange(selected.includes(tag) ? selected.filter((t) => t !== tag) : [...selected, tag]);
  };

  const remove = (tag: string) => onChange(selected.filter((t) => t !== tag));

  const handleOpen = () => {
    setOpen(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  if (tags.length === 0) return null;

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger / selected chips row */}
      <div
        onClick={handleOpen}
        className={`flex flex-wrap items-center gap-1.5 min-h-[42px] px-3 py-2 bg-white border rounded-xl cursor-pointer transition-colors ${
          open ? "border-cuisine-400 ring-2 ring-cuisine-100" : "border-stone-200 hover:border-stone-300"
        }`}
      >
        <Tag className="w-4 h-4 text-stone-400 shrink-0" />

        {selected.length === 0 && !open && (
          <span className="text-sm text-stone-400">Filtrer par tag…</span>
        )}

        {selected.map((tag) => (
          <span
            key={tag}
            className="flex items-center gap-1 text-xs bg-cuisine-100 text-cuisine-700 border border-cuisine-200 px-2 py-0.5 rounded-full"
          >
            {tag}
            <button
              onClick={(e) => { e.stopPropagation(); remove(tag); }}
              className="hover:text-cuisine-900"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}

        {open && (
          <input
            ref={inputRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            placeholder={selected.length ? "Ajouter un tag…" : "Rechercher un tag…"}
            className="flex-1 min-w-[140px] text-sm outline-none bg-transparent placeholder-stone-400"
          />
        )}

        <ChevronDown className={`w-4 h-4 text-stone-400 ml-auto shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </div>

      {/* Dropdown */}
      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-stone-200 rounded-xl shadow-lg overflow-hidden">
          {filtered.length === 0 ? (
            <p className="text-sm text-stone-400 px-4 py-3">
              {search ? "Aucun tag trouvé" : "Tous les tags sont sélectionnés"}
            </p>
          ) : (
            <ul className="max-h-64 overflow-y-auto py-1">
              {filtered.map(({ tag, count }) => (
                <li key={tag}>
                  <button
                    onClick={() => { toggle(tag); setSearch(""); }}
                    className="w-full flex items-center justify-between px-4 py-2 text-sm text-left hover:bg-stone-50 transition-colors"
                  >
                    <span>{tag}</span>
                    <span className="text-xs text-stone-400 ml-2">{count}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

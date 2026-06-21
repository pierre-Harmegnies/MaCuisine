interface Props {
  tags: string[];
  selected: string[];
  onChange: (tags: string[]) => void;
}

export default function TagFilter({ tags, selected, onChange }: Props) {
  if (tags.length === 0) return null;

  const toggle = (tag: string) => {
    if (selected.includes(tag)) {
      onChange(selected.filter((t) => t !== tag));
    } else {
      onChange([...selected, tag]);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      {tags.map((tag) => {
        const active = selected.includes(tag);
        return (
          <button
            key={tag}
            onClick={() => toggle(tag)}
            className={`text-sm px-3 py-1 rounded-full border transition-colors ${
              active
                ? "bg-cuisine-500 text-white border-cuisine-500"
                : "bg-white text-stone-600 border-stone-300 hover:border-cuisine-400"
            }`}
          >
            {tag}
          </button>
        );
      })}
    </div>
  );
}

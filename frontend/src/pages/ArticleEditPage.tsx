import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { fetchArticle, createArticle, updateArticle, fetchArticles } from "../api/articles";

export default function ArticleEditPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const isNew = !slug || slug === "nouveau";

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [loading, setLoading] = useState(!isNew);
  const [submitting, setSubmitting] = useState(false);

  const [allNotes, setAllNotes] = useState<{ title: string; slug: string }[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [suggestFilter, setSuggestFilter] = useState("");
  const [suggestIndex, setSuggestIndex] = useState(0);
  const [wikiStart, setWikiStart] = useState(-1);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    fetchArticles({ limit: 500 })
      .then(({ articles }) => setAllNotes(articles.map((a) => ({ title: a.title, slug: a.slug }))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isNew || !slug) return;
    fetchArticle(slug)
      .then((article) => {
        setTitle(article.title);
        setContent(article.content);
        setTagsInput(article.tags.join(", "));
      })
      .catch(() => toast.error("Note introuvable"))
      .finally(() => setLoading(false));
  }, [slug, isNew]);

  const filteredNotes = allNotes.filter((n) =>
    suggestFilter === "" || n.title.toLowerCase().includes(suggestFilter.toLowerCase())
  ).slice(0, 8);

  const checkForWikilink = (value: string, cursorPos: number) => {
    const before = value.substring(0, cursorPos);
    const lastOpen = before.lastIndexOf("[[");
    const lastClose = before.lastIndexOf("]]");

    if (lastOpen >= 0 && lastOpen > lastClose) {
      const query = before.substring(lastOpen + 2);
      if (!query.includes("\n")) {
        const pipeIndex = query.indexOf("|");
        const searchTerm = pipeIndex >= 0 ? query.substring(0, pipeIndex) : query;
        setSuggestFilter(searchTerm);
        setWikiStart(lastOpen);
        setSuggestIndex(0);
        setShowSuggest(true);
        return;
      }
    }
    setShowSuggest(false);
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setContent(val);
    setTimeout(() => {
      const ta = textareaRef.current;
      if (ta) checkForWikilink(val, ta.selectionStart);
    }, 0);
  };

  const handleClick = () => {
    const ta = textareaRef.current;
    if (ta) checkForWikilink(content, ta.selectionStart);
  };

  const insertNote = (noteTitle: string) => {
    const ta = textareaRef.current;
    if (!ta || wikiStart < 0) return;

    const cursorPos = ta.selectionStart;
    const before = content.substring(0, wikiStart);
    const after = content.substring(cursorPos);
    const newContent = `${before}[[${noteTitle}]]${after}`;

    setContent(newContent);
    setShowSuggest(false);

    const newPos = wikiStart + noteTitle.length + 4;
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(newPos, newPos);
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showSuggest || filteredNotes.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSuggestIndex((prev) => (prev + 1) % filteredNotes.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSuggestIndex((prev) => (prev - 1 + filteredNotes.length) % filteredNotes.length);
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      insertNote(filteredNotes[suggestIndex].title);
    } else if (e.key === "Escape") {
      setShowSuggest(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const tags = tagsInput.split(",").map((t) => t.trim()).filter(Boolean);
      if (isNew) {
        const article = await createArticle({ title, content, tags });
        toast.success("Note creee");
        navigate(`/pratique/${article.slug}`);
      } else if (slug) {
        const article = await updateArticle(slug, { title, content, tags });
        toast.success("Note mise a jour");
        navigate(`/pratique/${article.slug}`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p className="text-center text-stone-400 py-12">Chargement...</p>;

  const inputClass =
    "w-full border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400 focus:border-transparent";

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-stone-900 mb-6">
        {isNew ? "Nouvelle note" : `Modifier : ${title}`}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Titre</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClass}
            placeholder="Titre de la note"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-sm font-medium text-stone-700">Contenu</label>
            <span className="text-xs text-stone-400">
              Markdown + [[wikilinks]] + #tags
            </span>
          </div>
          <div className="relative">
            <textarea
              ref={textareaRef}
              value={content}
              onChange={handleContentChange}
              onClick={handleClick}
              onKeyDown={handleKeyDown}
              className={`${inputClass} min-h-[400px] font-mono text-sm leading-relaxed`}
              placeholder={"Ecris en markdown...\n\n# Titre\n## Sous-titre\n**gras** *italique*\n- liste\n\nLien vers une note : [[Nom de la note]]\nAlias : [[Nom|texte affiché]]\nTag inline : #cuisine #astuce"}
            />

            {showSuggest && filteredNotes.length > 0 && (
              <div className="absolute left-0 right-0 bottom-full mb-1 z-50 bg-white border border-stone-200 rounded-xl shadow-lg overflow-hidden max-h-[250px] overflow-y-auto">
                <div className="px-3 py-1.5 text-[10px] text-stone-400 border-b border-stone-100 bg-stone-50 flex items-center justify-between">
                  <span>Notes existantes {suggestFilter && `— "${suggestFilter}"`}</span>
                  <span>↑↓ naviguer · Entrée insérer · Esc fermer</span>
                </div>
                {filteredNotes.map((note, i) => (
                  <button
                    key={note.slug}
                    type="button"
                    onMouseDown={(e) => { e.preventDefault(); insertNote(note.title); }}
                    className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                      i === suggestIndex
                        ? "bg-cuisine-50 text-cuisine-700 font-medium"
                        : "text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    {note.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">
            Tags additionnels (les #tags du contenu sont automatiquement extraits)
          </label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            className={inputClass}
            placeholder="tag1, tag2"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !title.trim()}
          className="w-full bg-cuisine-500 hover:bg-cuisine-600 disabled:bg-stone-300 text-white font-medium py-3 rounded-lg transition-colors"
        >
          {submitting ? "Enregistrement..." : isNew ? "Creer la note" : "Enregistrer"}
        </button>
      </form>
    </div>
  );
}

import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { fetchArticle, createArticle, updateArticle } from "../api/articles";
import { ARTICLE_CATEGORIES } from "../types/article";

export default function ArticleEditPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const isNew = !slug || slug === "nouveau";

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(ARTICLE_CATEGORIES[4]);
  const [content, setContent] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [loading, setLoading] = useState(!isNew);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isNew || !slug) return;
    fetchArticle(slug)
      .then((article) => {
        setTitle(article.title);
        setCategory(article.category);
        setContent(article.content);
        setTagsInput(article.tags.join(", "));
      })
      .catch(() => toast.error("Article introuvable"))
      .finally(() => setLoading(false));
  }, [slug, isNew]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const tags = tagsInput.split(",").map((t) => t.trim()).filter(Boolean);
      if (isNew) {
        const article = await createArticle({ title, category, content, tags });
        toast.success("Article créé");
        navigate(`/pratique/${article.slug}`);
      } else if (slug) {
        const article = await updateArticle(slug, { title, category, content, tags });
        toast.success("Article mis à jour");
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
        {isNew ? "Nouvel article" : `Modifier : ${title}`}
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
            placeholder="Ex: Inventaire du congélateur - Juin 2026"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Catégorie</label>
          <div className="flex gap-2 flex-wrap">
            {ARTICLE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  category === cat
                    ? "bg-cuisine-500 text-white border-cuisine-500"
                    : "bg-white text-stone-600 border-stone-300 hover:border-cuisine-400"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Contenu</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className={`${inputClass} min-h-[400px] font-mono`}
            placeholder="Écris ton article ici...&#10;&#10;Tu peux utiliser des lignes vides pour séparer les paragraphes."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">
            Tags (séparés par des virgules)
          </label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            className={inputClass}
            placeholder="frigo, inventaire, juin 2026"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !title.trim()}
          className="w-full bg-cuisine-500 hover:bg-cuisine-600 disabled:bg-stone-300 text-white font-medium py-3 rounded-lg transition-colors"
        >
          {submitting ? "Enregistrement..." : isNew ? "Créer l'article" : "Enregistrer"}
        </button>
      </form>
    </div>
  );
}

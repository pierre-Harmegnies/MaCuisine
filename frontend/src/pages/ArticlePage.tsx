import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Pencil, Trash2, Calendar } from "lucide-react";
import toast from "react-hot-toast";
import { fetchArticle, deleteArticle } from "../api/articles";
import type { Article } from "../types/article";

export default function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    fetchArticle(slug)
      .then(setArticle)
      .catch(() => toast.error("Article introuvable"))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleDelete = async () => {
    if (!slug || !confirm("Supprimer cet article ?")) return;
    try {
      await deleteArticle(slug);
      toast.success("Article supprimé");
      navigate("/pratique");
    } catch {
      toast.error("Erreur lors de la suppression");
    }
  };

  const formatDate = (iso: string) => {
    return new Date(iso).toLocaleDateString("fr-BE", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) return <p className="text-center text-stone-400 py-12">Chargement...</p>;
  if (!article) return <p className="text-center text-stone-400 py-12">Article introuvable</p>;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link
          to="/pratique"
          className="flex items-center gap-1 text-stone-500 hover:text-stone-700 text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to={`/pratique/${article.slug}/modifier`}
            className="flex items-center gap-1 text-sm text-stone-500 hover:text-cuisine-600 border border-stone-300 rounded-lg px-3 py-1.5"
          >
            <Pencil className="w-3.5 h-3.5" />
            Modifier
          </Link>
          <button
            onClick={handleDelete}
            className="flex items-center gap-1 text-sm text-stone-500 hover:text-red-600 border border-stone-300 rounded-lg px-3 py-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Supprimer
          </button>
        </div>
      </div>

      <span className="inline-block text-xs text-stone-400 bg-stone-100 px-2.5 py-1 rounded-full mb-3">
        {article.category}
      </span>
      <h1 className="text-3xl font-bold text-stone-900 mb-3">{article.title}</h1>
      <div className="flex items-center gap-1 text-sm text-stone-400 mb-8">
        <Calendar className="w-4 h-4" />
        Mis à jour le {formatDate(article.updated_at)}
      </div>

      <div className="prose prose-stone max-w-none">
        {article.content.split("\n").map((line, i) => (
          <p key={i} className={`text-stone-700 leading-relaxed ${!line.trim() ? "h-4" : ""}`}>
            {line || " "}
          </p>
        ))}
      </div>

      {article.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-8 pt-6 border-t border-stone-200">
          {article.tags.map((tag) => (
            <span key={tag} className="bg-cuisine-50 text-cuisine-700 text-sm px-3 py-1 rounded-full">
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

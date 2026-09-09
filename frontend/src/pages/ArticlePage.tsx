import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Pencil, Trash2, Calendar, Link2 } from "lucide-react";
import Markdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import toast from "react-hot-toast";
import { fetchArticle, deleteArticle, fetchBacklinks } from "../api/articles";
import type { Article } from "../types/article";

function processWikilinksAndTags(content: string): string {
  let processed = content.replace(
    /\[\[([^\]]+)\]\]/g,
    (_, inner) => {
      const parts = inner.split("|");
      const target = parts[0].trim();
      const display = parts.length > 1 ? parts[1].trim() : target;
      const slug = target.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
      return `[${display}](/pratique/${slug})`;
    }
  );
  processed = processed.replace(
    /(?:^|\s)#([a-zA-ZÀ-ÿ0-9_-]+)/g,
    (match, tag) => {
      const prefix = match.startsWith("#") ? "" : match[0];
      return `${prefix}[#${tag}](/pratique?tag=${encodeURIComponent(tag)})`;
    }
  );
  return processed;
}

export default function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [article, setArticle] = useState<Article | null>(null);
  const [backlinks, setBacklinks] = useState<{ _id: string; title: string; slug: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    fetchArticle(slug)
      .then(setArticle)
      .catch(() => toast.error("Article introuvable"))
      .finally(() => setLoading(false));
    fetchBacklinks(slug)
      .then(setBacklinks)
      .catch(() => {});
  }, [slug]);

  const handleDelete = async () => {
    if (!slug || !confirm("Supprimer cette note ?")) return;
    try {
      await deleteArticle(slug);
      toast.success("Note supprimee");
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
  if (!article) return <p className="text-center text-stone-400 py-12">Note introuvable</p>;

  const renderedContent = processWikilinksAndTags(article.content);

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

      <h1 className="text-3xl font-bold text-stone-900 mb-3">{article.title}</h1>
      <div className="flex items-center gap-1 text-sm text-stone-400 mb-8">
        <Calendar className="w-4 h-4" />
        Mis a jour le {formatDate(article.updated_at)}
      </div>

      <div className="prose prose-stone max-w-none prose-headings:text-stone-800 prose-headings:font-bold prose-h1:text-2xl prose-h2:text-xl prose-h3:text-lg prose-h4:text-base prose-a:text-cuisine-600 prose-strong:text-stone-800 prose-table:text-sm prose-th:bg-stone-100 prose-th:p-2 prose-th:border prose-th:border-stone-300 prose-td:p-2 prose-td:border prose-td:border-stone-300">
        <Markdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>{renderedContent}</Markdown>
      </div>

      {article.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-8 pt-6 border-t border-stone-200">
          {article.tags.map((tag) => (
            <Link
              key={tag}
              to={`/pratique?tag=${encodeURIComponent(tag)}`}
              className="bg-cuisine-50 text-cuisine-700 text-sm px-3 py-1 rounded-full hover:bg-cuisine-100 transition-colors"
            >
              #{tag}
            </Link>
          ))}
        </div>
      )}

      {backlinks.length > 0 && (
        <div className="mt-6 pt-6 border-t border-stone-200">
          <h3 className="text-sm font-semibold text-stone-500 mb-3 flex items-center gap-1.5">
            <Link2 className="w-4 h-4" />
            Notes qui referent a cette page
          </h3>
          <ul className="space-y-1">
            {backlinks.map((bl) => (
              <li key={bl._id}>
                <Link
                  to={`/pratique/${bl.slug}`}
                  className="text-sm text-cuisine-600 hover:text-cuisine-700 hover:underline"
                >
                  {bl.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

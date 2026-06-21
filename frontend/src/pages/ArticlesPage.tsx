import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  FileText,
  Calendar,
  Refrigerator,
  Snowflake,
  Wrench,
  Lightbulb,
  FolderOpen,
} from "lucide-react";
import { fetchArticles, fetchArticleCategories } from "../api/articles";
import type { Article } from "../types/article";
import { ARTICLE_CATEGORIES } from "../types/article";

const CATEGORY_ICONS: Record<string, typeof FileText> = {
  "Inventaire frigo": Refrigerator,
  "Inventaire congélateur": Snowflake,
  "Électroménager": Wrench,
  Astuces: Lightbulb,
  Général: FolderOpen,
};

export default function ArticlesPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [total, setTotal] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchArticles({ category: selectedCategory || undefined })
      .then(({ articles, total }) => {
        setArticles(articles);
        setTotal(total);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [selectedCategory]);

  const formatDate = (iso: string) => {
    return new Date(iso).toLocaleDateString("fr-BE", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-stone-900">Pratique</h1>
        <Link
          to="/pratique/nouveau"
          className="flex items-center gap-1.5 bg-cuisine-500 hover:bg-cuisine-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nouvel article
        </Link>
      </div>

      <div className="flex gap-2 flex-wrap mb-6">
        {ARTICLE_CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat] ?? FileText;
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(selectedCategory === cat ? null : cat)}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                selectedCategory === cat
                  ? "bg-cuisine-500 text-white border-cuisine-500"
                  : "bg-white text-stone-600 border-stone-200 hover:border-cuisine-400"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {cat}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-7 h-7 border-3 border-cuisine-200 border-t-cuisine-500 rounded-full animate-spin" />
        </div>
      ) : articles.length === 0 ? (
        <div className="text-center py-16 text-stone-400">
          <FileText className="w-12 h-12 mx-auto mb-3 text-stone-300" />
          <p className="text-lg font-medium">Aucun article</p>
          <p className="text-sm mt-1">
            Note tes inventaires, essais d'électroménager, astuces...
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-stone-400">
            {total} article{total > 1 ? "s" : ""}
          </p>
          {articles.map((article) => {
            const Icon = CATEGORY_ICONS[article.category] ?? FileText;
            const preview = article.content.slice(0, 150).replace(/\n/g, " ");
            return (
              <Link
                key={article._id}
                to={`/pratique/${article.slug}`}
                className="block bg-white rounded-2xl border border-stone-200 hover:border-cuisine-300 hover:shadow-md transition-all p-5"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 bg-cuisine-50 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4.5 h-4.5 text-cuisine-500" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-stone-800 truncate">{article.title}</h3>
                      <span className="shrink-0 text-xs text-stone-400 bg-stone-100 px-2 py-0.5 rounded-full">
                        {article.category}
                      </span>
                    </div>
                    {preview && (
                      <p className="text-sm text-stone-500 line-clamp-2 mb-2">
                        {preview}{article.content.length > 150 ? "..." : ""}
                      </p>
                    )}
                    <div className="flex items-center gap-1 text-xs text-stone-400">
                      <Calendar className="w-3 h-3" />
                      {formatDate(article.updated_at)}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Plus, FileText, Calendar, Search, Tag } from "lucide-react";
import { fetchArticles, fetchArticleTags } from "../api/articles";
import type { Article } from "../types/article";

export default function ArticlesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [articles, setArticles] = useState<Article[]>([]);
  const [total, setTotal] = useState(0);
  const [allTags, setAllTags] = useState<string[]>([]);
  const [selectedTag, setSelectedTag] = useState<string | null>(
    searchParams.get("tag") || null
  );
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchArticleTags().then(setAllTags).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const timeout = setTimeout(() => {
      fetchArticles({
        tag: selectedTag || undefined,
        q: query || undefined,
      })
        .then(({ articles, total }) => {
          setArticles(articles);
          setTotal(total);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timeout);
  }, [selectedTag, query]);

  const handleTagChange = (tag: string) => {
    const next = selectedTag === tag ? null : tag;
    setSelectedTag(next);
    if (next) {
      setSearchParams({ tag: next });
    } else {
      setSearchParams({});
    }
  };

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
        <h1 className="text-2xl font-bold text-stone-900">Notes</h1>
        <Link
          to="/pratique/nouveau"
          className="flex items-center gap-1.5 bg-cuisine-500 hover:bg-cuisine-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nouvelle note
        </Link>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher dans les notes..."
          className="w-full border border-stone-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400 focus:border-transparent bg-white shadow-sm"
        />
      </div>

      {allTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-6">
          {allTags.map((tag) => (
            <button
              key={tag}
              onClick={() => handleTagChange(tag)}
              className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border transition-colors ${
                selectedTag === tag
                  ? "bg-cuisine-500 text-white border-cuisine-500"
                  : "bg-white text-stone-500 border-stone-200 hover:border-cuisine-400"
              }`}
            >
              <Tag className="w-3 h-3" />
              {tag}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-7 h-7 border-3 border-cuisine-200 border-t-cuisine-500 rounded-full animate-spin" />
        </div>
      ) : articles.length === 0 ? (
        <div className="text-center py-16 text-stone-400">
          <FileText className="w-12 h-12 mx-auto mb-3 text-stone-300" />
          <p className="text-lg font-medium">Aucune note</p>
          <p className="text-sm mt-1">
            Commence par creer ta premiere note
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-stone-400">
            {total} note{total > 1 ? "s" : ""}
          </p>
          {articles.map((article) => {
            const preview = article.content
              .replace(/\[\[([^\]]+)\]\]/g, "$1")
              .replace(/#[a-zA-ZÀ-ÿ0-9_-]+/g, "")
              .replace(/[#*_~`>]/g, "")
              .slice(0, 150)
              .trim();
            return (
              <Link
                key={article._id}
                to={`/pratique/${article.slug}`}
                className="block bg-white rounded-2xl border border-stone-200 hover:border-cuisine-300 hover:shadow-md transition-all p-5"
              >
                <h3 className="font-semibold text-stone-800 mb-1">{article.title}</h3>
                {preview && (
                  <p className="text-sm text-stone-500 line-clamp-2 mb-2">
                    {preview}{article.content.length > 150 ? "..." : ""}
                  </p>
                )}
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1 text-xs text-stone-400">
                    <Calendar className="w-3 h-3" />
                    {formatDate(article.updated_at)}
                  </span>
                  {article.tags.length > 0 && (
                    <div className="flex gap-1">
                      {article.tags.slice(0, 4).map((tag) => (
                        <span key={tag} className="text-xs text-cuisine-600 bg-cuisine-50 px-1.5 py-0.5 rounded">
                          #{tag}
                        </span>
                      ))}
                      {article.tags.length > 4 && (
                        <span className="text-xs text-stone-400">+{article.tags.length - 4}</span>
                      )}
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

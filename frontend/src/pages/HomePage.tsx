import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  BookOpen,
  Snowflake,
  Flame,
  UtensilsCrossed,
  CakeSlice,
  Salad,
  SoupIcon,
  ArrowRight,
} from "lucide-react";
import RecipeCard from "../components/RecipeCard";
import { fetchRecipes } from "../api/recipes";
import type { Recipe } from "../types/recipe";
import { CATEGORIES, type Category } from "../types/recipe";

const CATEGORY_ICONS: Record<string, typeof Snowflake> = {
  "Entrée froide": Snowflake,
  "Entrée chaude": Flame,
  Plat: UtensilsCrossed,
  Accompagnement: SoupIcon,
  Salade: Salad,
  Dessert: CakeSlice,
};

const CATEGORY_GRADIENTS: Record<string, string> = {
  "Entrée froide": "from-sky-400 to-sky-500",
  "Entrée chaude": "from-amber-400 to-amber-500",
  Plat: "from-rose-400 to-rose-500",
  Accompagnement: "from-teal-400 to-teal-500",
  Salade: "from-emerald-400 to-emerald-500",
  Dessert: "from-violet-400 to-violet-500",
};

const CATEGORY_BG: Record<string, string> = {
  "Entrée froide": "bg-sky-50 hover:bg-sky-100 border-sky-200/60",
  "Entrée chaude": "bg-amber-50 hover:bg-amber-100 border-amber-200/60",
  Plat: "bg-rose-50 hover:bg-rose-100 border-rose-200/60",
  Accompagnement: "bg-teal-50 hover:bg-teal-100 border-teal-200/60",
  Salade: "bg-emerald-50 hover:bg-emerald-100 border-emerald-200/60",
  Dessert: "bg-violet-50 hover:bg-violet-100 border-violet-200/60",
};

export default function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [recentRecipes, setRecentRecipes] = useState<Recipe[]>([]);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const [totalRecipes, setTotalRecipes] = useState(0);
  const [loading, setLoading] = useState(true);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/recettes?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  useEffect(() => {
    Promise.all([
      fetchRecipes({ limit: 6 }),
      ...CATEGORIES.map((cat) => fetchRecipes({ category: cat, limit: 1 })),
    ]).then(([recent, ...catResults]) => {
      setRecentRecipes(recent.recipes);
      setTotalRecipes(recent.total);
      const counts: Record<string, number> = {};
      CATEGORIES.forEach((cat, i) => {
        counts[cat] = catResults[i].total;
      });
      setCategoryCounts(counts);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-8 h-8 border-3 border-cuisine-200 border-t-cuisine-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <section className="bg-gradient-to-br from-cuisine-50 via-white to-stone-50 border-b border-stone-200/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="max-w-2xl">
            <h1 className="text-3xl sm:text-4xl font-bold text-stone-900 mb-3">
              Bienvenue dans ma cuisine
            </h1>
            <p className="text-stone-500 text-lg mb-6">
              {totalRecipes > 0
                ? `${totalRecipes} recette${totalRecipes > 1 ? "s" : ""} dans la collection`
                : "Commence par ajouter ta première recette"
              }
            </p>

            {totalRecipes > 0 && (
              <form onSubmit={handleSearch} className="mb-6 max-w-lg">
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher une recette..."
                    className="w-full border border-stone-200 rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400 focus:border-transparent bg-white shadow-sm"
                  />
                </div>
              </form>
            )}

            <div className="flex gap-3">
              <Link
                to="/nouvelle"
                className="flex items-center gap-2 bg-gradient-to-r from-cuisine-500 to-cuisine-600 hover:from-cuisine-600 hover:to-cuisine-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-all shadow-sm hover:shadow"
              >
                <Plus className="w-4 h-4" />
                Ajouter une recette
              </Link>
              {totalRecipes > 0 && (
                <Link
                  to="/recettes"
                  className="flex items-center gap-2 bg-white hover:bg-stone-50 text-stone-700 px-5 py-2.5 rounded-xl text-sm font-medium border border-stone-200 transition-colors"
                >
                  <BookOpen className="w-4 h-4" />
                  Toutes les recettes
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-12">
        <section>
          <h2 className="text-lg font-semibold text-stone-800 mb-5">Catégories</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICONS[cat];
              const gradient = CATEGORY_GRADIENTS[cat];
              const bg = CATEGORY_BG[cat];
              const count = categoryCounts[cat] ?? 0;
              return (
                <Link
                  key={cat}
                  to={`/recettes?categorie=${encodeURIComponent(cat)}`}
                  className={`flex items-center gap-3 p-4 rounded-2xl border transition-all ${bg}`}
                >
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shrink-0`}>
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-stone-800 text-sm truncate">{cat}</p>
                    <p className="text-xs text-stone-400">
                      {count} recette{count !== 1 ? "s" : ""}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {recentRecipes.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-stone-800">
                Dernières recettes
              </h2>
              {totalRecipes > 6 && (
                <Link
                  to="/recettes"
                  className="flex items-center gap-1 text-sm text-cuisine-600 hover:text-cuisine-700 font-medium"
                >
                  Tout voir
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recentRecipes.map((r) => (
                <RecipeCard key={r._id} recipe={r} />
              ))}
            </div>
          </section>
        )}

        {recentRecipes.length === 0 && (
          <section className="text-center py-12">
            <div className="w-16 h-16 bg-cuisine-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-8 h-8 text-cuisine-400" />
            </div>
            <h3 className="text-lg font-medium text-stone-700 mb-2">
              Aucune recette pour le moment
            </h3>
            <p className="text-stone-400 mb-6">
              Ajoute ta première recette manuellement, par photo ou depuis un site web
            </p>
            <Link
              to="/nouvelle"
              className="inline-flex items-center gap-2 bg-cuisine-500 hover:bg-cuisine-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              Ajouter une recette
            </Link>
          </section>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { Clock, Users, Flame } from "lucide-react";
import { fetchRecipes } from "../api/recipes";
import type { Recipe } from "../types/recipe";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default function IndexPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    fetchRecipes({ limit: 500 })
      .then(({ recipes }) => {
        const sorted = [...recipes].sort((a, b) =>
          a.title.localeCompare(b.title, "fr", { sensitivity: "base" })
        );
        setRecipes(sorted);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const grouped: Record<string, Recipe[]> = {};
  for (const r of recipes) {
    const first = r.title.charAt(0).toUpperCase();
    const letter = /[A-Z]/.test(first) ? first : "#";
    if (!grouped[letter]) grouped[letter] = [];
    grouped[letter].push(r);
  }

  const activeLetters = new Set(Object.keys(grouped));

  const scrollTo = (letter: string) => {
    sectionRefs.current[letter]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-8 h-8 border-3 border-cuisine-200 border-t-cuisine-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-stone-900 mb-6">Index des recettes</h1>

      <nav className="sticky top-16 z-20 bg-stone-50/95 backdrop-blur-sm py-3 -mx-4 px-4 sm:-mx-6 sm:px-6 border-b border-stone-200/60 mb-8">
        <div className="flex flex-wrap gap-1 justify-center">
          {ALPHABET.map((letter) => {
            const active = activeLetters.has(letter);
            return (
              <button
                key={letter}
                onClick={() => active && scrollTo(letter)}
                disabled={!active}
                className={`w-7 h-7 text-xs font-bold rounded transition-colors ${
                  active
                    ? "text-cuisine-700 hover:bg-cuisine-100 cursor-pointer"
                    : "text-stone-300 cursor-default"
                }`}
              >
                {letter}
              </button>
            );
          })}
        </div>
      </nav>

      {recipes.length === 0 ? (
        <div className="text-center py-16 text-stone-400">
          <p className="text-lg font-medium">Aucune recette</p>
          <p className="text-sm mt-1">Commence par ajouter ta première recette !</p>
        </div>
      ) : (
        <div className="space-y-10">
          {Object.entries(grouped)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([letter, items]) => (
              <div
                key={letter}
                ref={(el) => { sectionRefs.current[letter] = el; }}
                className="scroll-mt-28"
              >
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-3xl font-bold text-cuisine-500">{letter}</span>
                  <div className="flex-1 border-t border-stone-200" />
                  <span className="text-xs text-stone-400">
                    {items.length} recette{items.length > 1 ? "s" : ""}
                  </span>
                </div>

                <ul className="space-y-1">
                  {items.map((recipe) => {
                    const totalTime =
                      recipe.total_time_minutes ??
                      (((recipe.prep_time_minutes ?? 0) + (recipe.cook_time_minutes ?? 0)) || null);

                    return (
                      <li key={recipe._id}>
                        <Link
                          to={`/recette/${recipe.slug}`}
                          className="flex items-center justify-between gap-4 py-2.5 px-3 -mx-3 rounded-lg hover:bg-white hover:shadow-sm transition-all group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-medium text-stone-800 group-hover:text-cuisine-600 transition-colors truncate">
                              {recipe.title}
                            </span>
                            {recipe.category && (
                              <span className="hidden sm:inline shrink-0 text-xs text-stone-400 bg-stone-100 px-2 py-0.5 rounded-full">
                                {recipe.category}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-3 text-xs text-stone-400 shrink-0">
                            {totalTime && (
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {totalTime}'
                              </span>
                            )}
                            {recipe.portions && (
                              <span className="flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                {recipe.portions}
                              </span>
                            )}
                            {recipe.calories_per_serving && (
                              <span className="flex items-center gap-1">
                                <Flame className="w-3 h-3" />
                                {recipe.calories_per_serving}
                              </span>
                            )}
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

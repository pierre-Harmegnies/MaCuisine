import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import RecipeCard from "../components/RecipeCard";
import TagFilter from "../components/TagFilter";
import { fetchRecipes, fetchTags, type TagCount } from "../api/recipes";
import type { Recipe } from "../types/recipe";
import { CATEGORIES, type Category } from "../types/recipe";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default function RecipesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [total, setTotal] = useState(0);
  const [allTags, setAllTags] = useState<TagCount[]>([]);
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(
    (searchParams.get("categorie") as Category) || null
  );
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTags().then(setAllTags).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const timeout = setTimeout(() => {
      fetchRecipes({
        q: query || undefined,
        tags: selectedTags.length ? selectedTags : undefined,
        category: selectedCategory || undefined,
        letter: selectedLetter || undefined,
      })
        .then(({ recipes, total }) => {
          setRecipes(recipes);
          setTotal(total);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timeout);
  }, [query, selectedCategory, selectedLetter, selectedTags]);

  const updateParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    }
    setSearchParams(params);
  };

  const handleCategoryChange = (cat: Category) => {
    const next = selectedCategory === cat ? null : cat;
    setSelectedCategory(next);
    updateParams({ categorie: next });
  };

  const handleLetterChange = (letter: string) => {
    const next = selectedLetter === letter ? null : letter;
    setSelectedLetter(next);
  };

  const hasFilters = query || selectedCategory || selectedLetter || selectedTags.length > 0;

  const clearFilters = () => {
    setQuery("");
    setSelectedCategory(null);
    setSelectedLetter(null);
    setSelectedTags([]);
    setSearchParams({});
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900">Toutes les recettes</h1>
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="text-sm text-cuisine-600 hover:text-cuisine-700 font-medium"
          >
            Effacer les filtres
          </button>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher par titre ou ingrédient..."
          className="w-full border border-stone-200 rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400 focus:border-transparent bg-white shadow-sm"
        />
      </div>

      <div className="flex gap-2 flex-wrap">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => handleCategoryChange(cat)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              selectedCategory === cat
                ? "bg-cuisine-500 text-white border-cuisine-500 shadow-sm"
                : "bg-white text-stone-600 border-stone-200 hover:border-cuisine-400"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-1">
        {ALPHABET.map((letter) => (
          <button
            key={letter}
            onClick={() => handleLetterChange(letter)}
            className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors ${
              selectedLetter === letter
                ? "bg-cuisine-500 text-white shadow-sm"
                : "bg-white text-stone-500 border border-stone-200 hover:border-cuisine-400 hover:text-cuisine-600"
            }`}
          >
            {letter}
          </button>
        ))}
      </div>

      <TagFilter tags={allTags} selected={selectedTags} onChange={setSelectedTags} />

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-7 h-7 border-3 border-cuisine-200 border-t-cuisine-500 rounded-full animate-spin" />
        </div>
      ) : recipes.length === 0 ? (
        <div className="text-center py-16 text-stone-400">
          <p className="text-lg font-medium">Aucune recette</p>
          <p className="text-sm mt-1">
            {hasFilters
              ? "Essaye d'autres critères de recherche"
              : "Commence par ajouter ta première recette !"}
          </p>
        </div>
      ) : (
        <>
          <p className="text-sm text-stone-400">
            {total} recette{total > 1 ? "s" : ""}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recipes.map((r) => (
              <RecipeCard key={r._id} recipe={r} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

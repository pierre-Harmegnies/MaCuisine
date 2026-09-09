import { useState } from "react";
import {
  Plus,
  X,
  Sparkles,
  Search,
  Globe,
  Clock,
  Users,
  Flame,
  ChevronDown,
  ChevronUp,
  BookmarkPlus,
  Check,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import { suggestLocal, suggestAI } from "../api/suggest";
import { createRecipe } from "../api/recipes";
import type { Recipe, RecipeFormData } from "../types/recipe";

export default function SuggestPage() {
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [results, setResults] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"local" | "ai" | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<Set<string>>(new Set());

  const addIngredient = () => {
    const val = inputValue.trim();
    if (val && !ingredients.includes(val)) {
      setIngredients([...ingredients, val]);
    }
    setInputValue("");
  };

  const removeIngredient = (ing: string) => {
    setIngredients(ingredients.filter((i) => i !== ing));
  };

  const handleSearch = async (searchMode: "local" | "ai") => {
    if (ingredients.length === 0) {
      toast.error("Ajoute au moins un ingrédient");
      return;
    }
    setMode(searchMode);
    setLoading(true);
    setResults([]);
    setExpanded(null);
    try {
      const data = searchMode === "local"
        ? await suggestLocal(ingredients)
        : await suggestAI(ingredients);
      setResults(data);
      if (data.length === 0) {
        toast("Aucune recette trouvée", { icon: "🤷" });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (recipe: Recipe) => {
    const id = recipe._id || recipe.title;
    setSaving(id);
    try {
      const data: RecipeFormData = {
        title: recipe.title,
        category: recipe.category ?? null,
        portions: recipe.portions,
        prep_time_minutes: recipe.prep_time_minutes,
        cook_time_minutes: recipe.cook_time_minutes,
        calories_per_serving: recipe.calories_per_serving ?? null,
        ingredients: recipe.ingredients,
        steps: recipe.steps,
        tags: recipe.tags,
        notes: recipe.notes ?? "",
      };
      const created = await createRecipe(data);
      toast.success(`"${created.title}" ajoutée à ta collection`);
      setSaved((prev) => new Set(prev).add(id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur lors de l'ajout");
    } finally {
      setSaving(null);
    }
  };

  const toggleExpand = (id: string) => {
    setExpanded(expanded === id ? null : id);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-stone-900 mb-2">Suggestions de recettes</h1>
      <p className="text-stone-500 text-sm mb-6">
        Entre les ingrédients que tu as sous la main
      </p>

      <div className="bg-white rounded-2xl border border-stone-200 p-5 mb-6">
        <div className="flex gap-2 mb-3">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); addIngredient(); }
            }}
            placeholder="Ex: poulet, tomates, oignons..."
            className="flex-1 border border-stone-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
          />
          <button
            onClick={addIngredient}
            disabled={!inputValue.trim()}
            className="bg-cuisine-500 hover:bg-cuisine-600 disabled:bg-stone-300 text-white px-3 py-2.5 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {ingredients.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {ingredients.map((ing) => (
              <span
                key={ing}
                className="flex items-center gap-1 bg-cuisine-50 text-cuisine-700 text-sm px-3 py-1 rounded-full"
              >
                {ing}
                <button
                  onClick={() => removeIngredient(ing)}
                  className="text-cuisine-400 hover:text-cuisine-700"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => handleSearch("local")}
            disabled={loading || ingredients.length === 0}
            className="flex flex-col items-center justify-center gap-1.5 bg-white border border-stone-200 hover:border-cuisine-400 text-stone-700 px-3 py-3 rounded-xl text-sm font-medium transition-colors disabled:opacity-50"
          >
            <Search className="w-4 h-4" />
            Mes recettes
            <span className="text-[10px] text-stone-400 font-normal">gratuit</span>
          </button>
          <button
            onClick={() => {
              const query = encodeURIComponent(`recette ${ingredients.join(" ")} site:marmiton.org OR site:750g.com OR site:cuisineaz.com`);
              window.open(`https://www.google.com/search?q=${query}`, "_blank");
            }}
            disabled={ingredients.length === 0}
            className="flex flex-col items-center justify-center gap-1.5 bg-white border border-stone-200 hover:border-cuisine-400 text-stone-700 px-3 py-3 rounded-xl text-sm font-medium transition-colors disabled:opacity-50"
          >
            <Globe className="w-4 h-4" />
            Chercher en ligne
            <span className="text-[10px] text-stone-400 font-normal">gratuit</span>
          </button>
          <button
            onClick={() => handleSearch("ai")}
            disabled={loading || ingredients.length === 0}
            className="flex flex-col items-center justify-center gap-1.5 bg-gradient-to-r from-cuisine-500 to-cuisine-600 hover:from-cuisine-600 hover:to-cuisine-700 text-white px-3 py-3 rounded-xl text-sm font-medium transition-all disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            Inventer par IA
            <span className="text-[10px] text-white/70 font-normal">~0.03$</span>
          </button>
        </div>
      </div>

      {loading && (
        <div className="flex flex-col items-center py-12 text-stone-400">
          <Loader2 className="w-8 h-8 animate-spin text-cuisine-500 mb-3" />
          <p className="text-sm">
            {mode === "ai" ? "Claude invente des recettes..." : "Recherche en cours..."}
          </p>
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm text-stone-400">
            {results.length} recette{results.length > 1 ? "s" : ""} trouvée{results.length > 1 ? "s" : ""}
            {mode === "ai" && (
              <span className="ml-1 inline-flex items-center gap-1 text-cuisine-500">
                <Sparkles className="w-3 h-3" /> générées par IA
              </span>
            )}
          </p>

          {results.map((recipe, idx) => {
            const id = recipe._id || `ai-${idx}`;
            const isExpanded = expanded === id;
            const totalTime =
              recipe.total_time_minutes ??
              (((recipe.prep_time_minutes ?? 0) + (recipe.cook_time_minutes ?? 0)) || null);

            return (
              <div
                key={id}
                className="bg-white rounded-2xl border border-stone-200 overflow-hidden"
              >
                <div
                  className="flex items-center justify-between px-5 py-4 cursor-pointer hover:bg-stone-50/50 transition-colors"
                  onClick={() => toggleExpand(id)}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-stone-800 truncate">
                        {recipe.title}
                      </h3>
                      {recipe.category && (
                        <span className="shrink-0 text-xs bg-stone-100 text-stone-500 px-2 py-0.5 rounded-full">
                          {recipe.category}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-stone-400">
                      {totalTime && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {totalTime} min
                        </span>
                      )}
                      {recipe.portions && (
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3" /> {recipe.portions} pers.
                        </span>
                      )}
                      {recipe.calories_per_serving && (
                        <span className="flex items-center gap-1">
                          <Flame className="w-3 h-3" /> {recipe.calories_per_serving} kcal
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-3">
                    {!recipe._id && (
                      saved.has(id) ? (
                        <span className="flex items-center gap-1 text-sm text-green-600 border border-green-200 bg-green-50 rounded-lg px-3 py-1.5 font-medium">
                          <Check className="w-3.5 h-3.5" />
                          Ajoutée
                        </span>
                      ) : (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleSave(recipe); }}
                          disabled={saving === id}
                          className="flex items-center gap-1 text-sm text-cuisine-600 hover:text-cuisine-700 border border-cuisine-200 bg-cuisine-50 rounded-lg px-3 py-1.5 font-medium transition-colors disabled:opacity-50"
                        >
                          {saving === id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <BookmarkPlus className="w-3.5 h-3.5" />
                          )}
                          Ajouter
                        </button>
                      )
                    )}
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-stone-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-stone-400" />
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-5 pb-5 border-t border-stone-100 pt-4">
                    <div className="grid md:grid-cols-[1fr_2fr] gap-6">
                      <div>
                        <h4 className="text-sm font-semibold text-stone-700 mb-2">Ingrédients</h4>
                        <ul className="space-y-1">
                          {recipe.ingredients.map((ing, i) => (
                            <li key={i} className="flex items-baseline gap-2 text-sm text-stone-600">
                              <span className="w-1 h-1 bg-cuisine-400 rounded-full shrink-0 mt-1.5" />
                              <span>
                                {ing.quantity && (
                                  <strong className="font-medium">
                                    {ing.quantity}{ing.unit ? ` ${ing.unit}` : ""}{" "}
                                  </strong>
                                )}
                                {ing.name}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-stone-700 mb-2">Préparation</h4>
                        <ol className="space-y-2">
                          {recipe.steps.map((step) => (
                            <li key={step.order} className="flex gap-2 text-sm text-stone-600">
                              <span className="shrink-0 w-5 h-5 rounded-full bg-cuisine-100 text-cuisine-700 flex items-center justify-center text-xs font-medium mt-0.5">
                                {step.order}
                              </span>
                              <p className="leading-relaxed">{step.description}</p>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>

                    {recipe._id && (
                      <div className="mt-4 pt-3 border-t border-stone-100">
                        <a
                          href={`/recette/${recipe.slug}`}
                          className="text-sm text-cuisine-600 hover:text-cuisine-700 font-medium"
                        >
                          Voir la fiche complète →
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {!loading && results.length === 0 && mode !== null && (
        <div className="text-center py-12 text-stone-400">
          <p className="text-lg font-medium">Aucune suggestion</p>
          <p className="text-sm mt-1">
            {mode === "local"
              ? "Aucune recette dans la collection avec ces ingrédients. Essaie avec l'IA !"
              : "Essaie avec d'autres ingrédients"}
          </p>
        </div>
      )}
    </div>
  );
}

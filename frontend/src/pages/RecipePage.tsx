import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  Clock,
  Users,
  Pencil,
  Trash2,
  ArrowLeft,
  ChefHat,
  Flame,
  ShoppingCart,
  FileDown,
  Calculator,
  Sparkles,
  Loader2,
  X,
} from "lucide-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import toast from "react-hot-toast";
import { fetchRecipe, deleteRecipe } from "../api/recipes";
import { addRecipesToList } from "../api/shopping";
import { estimateCalories, type CaloriesResult } from "../api/calories";
import type { Recipe } from "../types/recipe";
import type { ShoppingList } from "../types/shopping";
import ImageGallery from "../components/ImageGallery";
import ListPicker from "../components/ListPicker";

export default function RecipePage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkedSteps, setCheckedSteps] = useState<Set<number>>(new Set());
  const [showListPicker, setShowListPicker] = useState(false);
  const [caloriesResult, setCaloriesResult] = useState<CaloriesResult | null>(null);
  const [caloriesLoading, setCaloriesLoading] = useState(false);

  useEffect(() => {
    if (!slug) return;
    fetchRecipe(slug)
      .then(setRecipe)
      .catch(() => toast.error("Recette introuvable"))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleAddToList = async (list: ShoppingList) => {
    if (!slug) return;
    setShowListPicker(false);
    try {
      await addRecipesToList(list._id, [slug]);
      toast.success(`Ingrédients ajoutés à "${list.name}"`);
    } catch {
      toast.error("Erreur lors de l'ajout");
    }
  };

  const handleDelete = async () => {
    if (!slug || !confirm("Supprimer cette recette ?")) return;
    try {
      await deleteRecipe(slug);
      toast.success("Recette supprimée");
      navigate("/");
    } catch {
      toast.error("Erreur lors de la suppression");
    }
  };

  const toggleStep = (order: number) => {
    setCheckedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(order)) next.delete(order);
      else next.add(order);
      return next;
    });
  };

  if (loading) return <p className="text-center text-stone-400 py-12">Chargement...</p>;
  if (!recipe) return <p className="text-center text-stone-400 py-12">Recette introuvable</p>;

  const totalTime =
    recipe.total_time_minutes ??
    (((recipe.prep_time_minutes ?? 0) + (recipe.cook_time_minutes ?? 0)) ||
    null);

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <Link
          to="/"
          className="flex items-center gap-1 text-stone-500 hover:text-stone-700 text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour
        </Link>
        <div className="flex items-center gap-2">
          <a
            href={`/api/recipes/${recipe.slug}/pdf`}
            download
            className="flex items-center gap-1 text-sm text-stone-500 hover:text-cuisine-600 border border-stone-300 rounded-lg px-3 py-1.5"
          >
            <FileDown className="w-3.5 h-3.5" />
            PDF
          </a>
          <button
            onClick={() => setShowListPicker(true)}
            className="flex items-center gap-1 text-sm text-stone-500 hover:text-green-600 border border-stone-300 rounded-lg px-3 py-1.5"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            Liste de courses
          </button>
          <Link
            to={`/modifier/${recipe.slug}`}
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

      <h1 className="text-3xl font-bold text-stone-900 mb-4">{recipe.title}</h1>

      <div className="flex flex-wrap items-center gap-4 text-stone-600 mb-6">
        {recipe.portions && (
          <span className="flex items-center gap-1.5">
            <Users className="w-5 h-5" />
            {recipe.portions} personnes
          </span>
        )}
        {recipe.prep_time_minutes && (
          <span className="flex items-center gap-1.5">
            <Clock className="w-5 h-5" />
            Prep. {recipe.prep_time_minutes} min
          </span>
        )}
        {recipe.cook_time_minutes && (
          <span className="flex items-center gap-1.5">
            <ChefHat className="w-5 h-5" />
            Cuisson {recipe.cook_time_minutes} min
          </span>
        )}
        {totalTime && (
          <span className="text-sm text-stone-400">
            Total : {totalTime} min
          </span>
        )}
        {recipe.calories_per_serving && (
          <span className="flex items-center gap-1.5 relative group cursor-help">
            <Flame className="w-5 h-5 text-orange-400" />
            {recipe.calories_per_serving} kcal/pers.
            {recipe.calories_details && (
              <span className="text-xs text-stone-400 ml-0.5">
                ({recipe.calories_details.source})
              </span>
            )}
            {recipe.calories_details && recipe.calories_details.details.length > 0 && (
              <div className="absolute left-0 top-full mt-2 w-72 bg-white border border-stone-200 rounded-xl shadow-lg p-3 z-40 hidden group-hover:block">
                <p className="text-xs font-semibold text-stone-600 mb-2">
                  Detail estimation ({recipe.calories_details.source})
                </p>
                <ul className="space-y-0.5">
                  {recipe.calories_details.details.map((d, i) => (
                    <li key={i} className="text-xs text-stone-500 flex justify-between">
                      <span className="truncate mr-2">{d.ingredient}</span>
                      <span className="text-stone-400 shrink-0">{d.kcal != null ? `${d.kcal} kcal` : "?"}</span>
                    </li>
                  ))}
                </ul>
                {recipe.calories_details.total_kcal && (
                  <p className="text-xs font-medium text-stone-700 mt-2 pt-2 border-t border-stone-100 flex justify-between">
                    <span>Total ({recipe.calories_details.portions} portions)</span>
                    <span>{recipe.calories_details.total_kcal} kcal</span>
                  </p>
                )}
                {recipe.calories_details.not_found.length > 0 && (
                  <p className="text-[10px] text-orange-500 mt-1">
                    Non trouves : {recipe.calories_details.not_found.join(", ")}
                  </p>
                )}
              </div>
            )}
          </span>
        )}
        {!recipe.calories_per_serving && !caloriesLoading && !caloriesResult && (
          <div className="flex items-center gap-1">
            <button
              onClick={async () => {
                setCaloriesLoading(true);
                try {
                  const result = await estimateCalories(recipe.slug, false);
                  setCaloriesResult(result);
                  if (result.calories_per_serving) {
                    setRecipe({ ...recipe, calories_per_serving: result.calories_per_serving });
                  }
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Erreur");
                } finally {
                  setCaloriesLoading(false);
                }
              }}
              className="flex items-center gap-1 text-sm text-cuisine-600 hover:text-cuisine-700 border border-cuisine-200 bg-cuisine-50 rounded-lg px-2.5 py-1 font-medium transition-colors"
              title="Estimation gratuite via Open Food Facts"
            >
              <Calculator className="w-3.5 h-3.5" />
              Calories (gratuit)
            </button>
            <button
              onClick={async () => {
                setCaloriesLoading(true);
                try {
                  const result = await estimateCalories(recipe.slug, true);
                  setCaloriesResult(result);
                  if (result.calories_per_serving) {
                    setRecipe({ ...recipe, calories_per_serving: result.calories_per_serving });
                  }
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Erreur");
                } finally {
                  setCaloriesLoading(false);
                }
              }}
              className="flex items-center gap-1 text-sm text-stone-500 hover:text-cuisine-600 border border-stone-200 rounded-lg px-2.5 py-1 font-medium transition-colors"
              title="Estimation via Claude AI (~0.01$)"
            >
              <Sparkles className="w-3.5 h-3.5" />
              IA (~0.01$)
            </button>
          </div>
        )}
        {caloriesLoading && (
          <span className="flex items-center gap-1.5 text-sm text-cuisine-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            Calcul en cours...
          </span>
        )}
      </div>

      {caloriesResult && (
        <div className="bg-orange-50 rounded-xl p-4 mb-6 relative">
          <button
            onClick={() => setCaloriesResult(null)}
            className="absolute top-2 right-2 text-stone-400 hover:text-stone-600"
          >
            <X className="w-4 h-4" />
          </button>
          <h3 className="text-sm font-semibold text-orange-700 mb-2 flex items-center gap-1.5">
            <Flame className="w-4 h-4" />
            Estimation : {caloriesResult.calories_per_serving ?? "?"} kcal/portion
            <span className="text-xs font-normal text-orange-500">
              ({caloriesResult.source})
            </span>
          </h3>
          {caloriesResult.details.length > 0 && (
            <ul className="space-y-0.5 mb-2">
              {caloriesResult.details.map((d, i) => (
                <li key={i} className="text-xs text-stone-600 flex items-center justify-between">
                  <span>{d.ingredient}{d.matched && d.matched !== d.ingredient ? ` → ${d.matched}` : ""}</span>
                  <span className="text-stone-400">{d.kcal != null ? `${d.kcal} kcal` : "?"}</span>
                </li>
              ))}
            </ul>
          )}
          {caloriesResult.not_found.length > 0 && (
            <p className="text-xs text-orange-600">
              Non trouvés : {caloriesResult.not_found.join(", ")}
            </p>
          )}
        </div>
      )}

      {recipe.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-8">
          {recipe.tags.map((tag) => (
            <span
              key={tag}
              className="bg-cuisine-50 text-cuisine-700 text-sm px-3 py-1 rounded-full"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="grid md:grid-cols-[1fr_2fr] gap-8">
        <div>
          <h2 className="text-lg font-semibold text-stone-800 mb-3 border-b border-stone-200 pb-2">
            Ingrédients
          </h2>
          <ul className="space-y-2">
            {recipe.ingredients.map((ing, i) => (
              <li key={i} className="flex items-baseline gap-2 text-stone-700">
                <span className="w-1.5 h-1.5 bg-cuisine-400 rounded-full shrink-0 mt-2" />
                <span>
                  {ing.quantity && (
                    <strong className="font-medium">
                      {ing.quantity}
                      {ing.unit ? ` ${ing.unit}` : ""}{" "}
                    </strong>
                  )}
                  {ing.name}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-stone-800 mb-3 border-b border-stone-200 pb-2">
            Préparation
          </h2>
          <ol className="space-y-4">
            {recipe.steps.map((step) => (
              <li
                key={step.order}
                className={`flex gap-3 cursor-pointer group ${
                  checkedSteps.has(step.order) ? "opacity-40" : ""
                }`}
                onClick={() => toggleStep(step.order)}
              >
                <span
                  className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    checkedSteps.has(step.order)
                      ? "bg-green-100 text-green-700 line-through"
                      : "bg-cuisine-100 text-cuisine-700"
                  }`}
                >
                  {step.order}
                </span>
                <p
                  className={`text-stone-700 leading-relaxed pt-1 ${
                    checkedSteps.has(step.order) ? "line-through" : ""
                  }`}
                >
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-semibold text-stone-800 mb-3 border-b border-stone-200 pb-2">
          Photos
        </h2>
        <ImageGallery
          slug={recipe.slug}
          images={recipe.images ?? []}
          onUpdate={(imgs) => setRecipe({ ...recipe, images: imgs })}
          editable
        />
      </div>

      {recipe.notes && (
        <div className="mt-8 bg-cuisine-50 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-cuisine-700 mb-2">
            Notes personnelles
          </h2>
          <div className="prose prose-stone prose-sm max-w-none prose-p:my-2 prose-ul:my-2 prose-ol:my-2 prose-li:my-0 prose-table:text-xs prose-th:bg-stone-200 prose-th:p-2 prose-td:p-2 prose-td:border prose-td:border-stone-300 prose-th:border prose-th:border-stone-300 prose-h2:mt-4 prose-h2:mb-2 prose-h2:text-base prose-h3:mt-3 prose-h3:mb-1 prose-h3:text-sm">
            <Markdown remarkPlugins={[remarkGfm]}>{recipe.notes}</Markdown>
          </div>
        </div>
      )}

      {recipe.source.url && (
        <p className="mt-4 text-xs text-stone-400">
          Source :{" "}
          <a
            href={recipe.source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-stone-600"
          >
            {recipe.source.url}
          </a>
        </p>
      )}

      {showListPicker && (
        <ListPicker
          onSelect={handleAddToList}
          onClose={() => setShowListPicker(false)}
        />
      )}
    </div>
  );
}

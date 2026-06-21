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
} from "lucide-react";
import toast from "react-hot-toast";
import { fetchRecipe, deleteRecipe } from "../api/recipes";
import { fetchShoppingLists, createShoppingList, addRecipesToList } from "../api/shopping";
import type { Recipe } from "../types/recipe";
import ImageGallery from "../components/ImageGallery";

export default function RecipePage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkedSteps, setCheckedSteps] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!slug) return;
    fetchRecipe(slug)
      .then(setRecipe)
      .catch(() => toast.error("Recette introuvable"))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleAddToList = async () => {
    if (!slug) return;
    try {
      let lists = await fetchShoppingLists();
      let list = lists[0];
      if (!list) {
        list = await createShoppingList("Liste de courses");
      }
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
          <button
            onClick={handleAddToList}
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
          <span className="flex items-center gap-1.5">
            <Flame className="w-5 h-5 text-orange-400" />
            {recipe.calories_per_serving} kcal/pers.
          </span>
        )}
      </div>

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
          <p className="text-stone-700 text-sm whitespace-pre-wrap">
            {recipe.notes}
          </p>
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
    </div>
  );
}

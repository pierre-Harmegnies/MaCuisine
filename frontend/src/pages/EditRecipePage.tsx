import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import RecipeForm from "../components/RecipeForm";
import { fetchRecipe, updateRecipe } from "../api/recipes";
import type { Recipe, RecipeFormData } from "../types/recipe";

export default function EditRecipePage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    fetchRecipe(slug)
      .then(setRecipe)
      .catch(() => toast.error("Recette introuvable"))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleSubmit = async (data: RecipeFormData) => {
    if (!slug) return;
    try {
      const updated = await updateRecipe(slug, data);
      toast.success("Recette mise à jour !");
      navigate(`/recette/${updated.slug}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  };

  if (loading) return <p className="text-center text-stone-400 py-12">Chargement...</p>;
  if (!recipe) return <p className="text-center text-stone-400 py-12">Recette introuvable</p>;

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-stone-900 mb-6">
        Modifier : {recipe.title}
      </h1>
      <RecipeForm
        initial={{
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
        }}
        onSubmit={handleSubmit}
        submitLabel="Enregistrer les modifications"
      />
    </div>
  );
}

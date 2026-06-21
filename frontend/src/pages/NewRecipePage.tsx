import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Upload, Globe } from "lucide-react";
import toast from "react-hot-toast";
import RecipeForm from "../components/RecipeForm";
import UploadZone from "../components/UploadZone";
import UrlImport from "../components/UrlImport";
import { createRecipe } from "../api/recipes";
import type { ExtractedRecipe, RecipeFormData } from "../types/recipe";

type Mode = "manual" | "upload" | "url";

export default function NewRecipePage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("manual");
  const [prefill, setPrefill] = useState<Partial<RecipeFormData> | null>(null);

  const handleSubmit = async (data: RecipeFormData) => {
    try {
      const recipe = await createRecipe(data);
      toast.success("Recette créée !");
      navigate(`/recette/${recipe.slug}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  };

  const handleExtracted = (data: ExtractedRecipe) => {
    setPrefill({
      title: data.title,
      category: data.category ?? null,
      portions: data.portions,
      prep_time_minutes: data.prep_time_minutes,
      cook_time_minutes: data.cook_time_minutes,
      calories_per_serving: data.calories_per_serving ?? null,
      ingredients: data.ingredients,
      steps: data.steps,
      tags: data.tags,
      notes: data.notes ?? "",
    });
    setMode("manual");
    toast.success("Recette extraite ! Vérifiez et ajustez avant d'enregistrer.");
  };

  const tabs: { key: Mode; label: string; icon: typeof FileText }[] = [
    { key: "manual", label: "Manuel", icon: FileText },
    { key: "upload", label: "Image / PDF", icon: Upload },
    { key: "url", label: "Lien URL", icon: Globe },
  ];

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-stone-900 mb-6">
        Nouvelle recette
      </h1>

      <div className="flex gap-1 bg-stone-100 p-1 rounded-lg mb-6">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setMode(key)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-md text-sm font-medium transition-colors ${
              mode === key
                ? "bg-white text-cuisine-600 shadow-sm"
                : "text-stone-500 hover:text-stone-700"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {mode === "upload" && <UploadZone onExtracted={handleExtracted} />}
      {mode === "url" && <UrlImport onExtracted={handleExtracted} />}
      {mode === "manual" && (
        <RecipeForm
          initial={prefill ?? undefined}
          onSubmit={handleSubmit}
          submitLabel="Créer la recette"
        />
      )}
    </div>
  );
}

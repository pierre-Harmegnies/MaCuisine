import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Upload, Globe, FileJson, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import RecipeForm from "../components/RecipeForm";
import UploadZone from "../components/UploadZone";
import UrlImport from "../components/UrlImport";
import { createRecipe, importJsonRecipe } from "../api/recipes";
import type { ExtractedRecipe, RecipeFormData } from "../types/recipe";

type Mode = "manual" | "upload" | "url" | "json";

export default function NewRecipePage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("manual");
  const [prefill, setPrefill] = useState<Partial<RecipeFormData> | null>(null);
  const [jsonLoading, setJsonLoading] = useState(false);
  const [jsonError, setJsonError] = useState<string | null>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (data: RecipeFormData) => {
    try {
      const recipe = await createRecipe(data);
      toast.success("Recette creee !");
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
    toast.success("Recette extraite ! Verifiez et ajustez avant d'enregistrer.");
  };

  const handleJsonFile = async (file: File) => {
    setJsonError(null);
    setJsonLoading(true);
    try {
      const result = await importJsonRecipe(file);
      handleExtracted(result);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : "Erreur lors de l'import");
    } finally {
      setJsonLoading(false);
    }
  };

  const tabs: { key: Mode; label: string; icon: typeof FileText }[] = [
    { key: "manual", label: "Manuel", icon: FileText },
    { key: "upload", label: "Image / PDF", icon: Upload },
    { key: "url", label: "Lien URL", icon: Globe },
    { key: "json", label: "JSON", icon: FileJson },
  ];

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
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
      {mode === "json" && (
        <div
          onClick={() => jsonInputRef.current?.click()}
          className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors border-stone-300 hover:border-cuisine-300 bg-white"
        >
          <input
            ref={jsonInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleJsonFile(file);
              e.target.value = "";
            }}
          />
          {jsonLoading ? (
            <div className="flex flex-col items-center gap-2 text-stone-500">
              <Loader2 className="w-10 h-10 animate-spin text-cuisine-500" />
              <p className="text-sm">Import en cours...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 text-stone-500">
              <FileJson className="w-10 h-10" />
              <p className="font-medium">Importer un fichier JSON</p>
              <p className="text-xs text-stone-400">
                Format Schema.org Recipe (JSON-LD) ou format Ma Cuisine
              </p>
            </div>
          )}
          {jsonError && (
            <p className="mt-3 text-sm text-red-600">{jsonError}</p>
          )}
        </div>
      )}
      {mode === "manual" && (
        <RecipeForm
          initial={prefill ?? undefined}
          onSubmit={handleSubmit}
          submitLabel="Creer la recette"
        />
      )}
    </div>
  );
}

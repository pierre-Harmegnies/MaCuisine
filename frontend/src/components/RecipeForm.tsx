import { useState } from "react";
import { Plus, Trash2, GripVertical } from "lucide-react";
import type { Ingredient, RecipeFormData, Step, Category } from "../types/recipe";
import { CATEGORIES } from "../types/recipe";

interface Props {
  initial?: Partial<RecipeFormData>;
  onSubmit: (data: RecipeFormData) => Promise<void>;
  submitLabel?: string;
}

const emptyIngredient = (): Ingredient => ({
  name: "",
  quantity: null,
  unit: null,
});

const emptyStep = (order: number): Step => ({ order, description: "" });

export default function RecipeForm({
  initial,
  onSubmit,
  submitLabel = "Enregistrer",
}: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [category, setCategory] = useState<Category | null>(initial?.category ?? null);
  const [portions, setPortions] = useState(initial?.portions ?? null);
  const [prepTime, setPrepTime] = useState(initial?.prep_time_minutes ?? null);
  const [cookTime, setCookTime] = useState(initial?.cook_time_minutes ?? null);
  const [calories, setCalories] = useState(initial?.calories_per_serving ?? null);
  const [ingredients, setIngredients] = useState<Ingredient[]>(
    initial?.ingredients?.length ? initial.ingredients : [emptyIngredient()]
  );
  const [steps, setSteps] = useState<Step[]>(
    initial?.steps?.length ? initial.steps : [emptyStep(1)]
  );
  const [tagsInput, setTagsInput] = useState(
    initial?.tags?.join(", ") ?? ""
  );
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [submitting, setSubmitting] = useState(false);

  const updateIngredient = (i: number, field: keyof Ingredient, value: string) => {
    setIngredients((prev) =>
      prev.map((ing, idx) => {
        if (idx !== i) return ing;
        if (field === "quantity") {
          const num = value === "" ? null : parseFloat(value.replace(",", "."));
          return { ...ing, quantity: num };
        }
        return { ...ing, [field]: value || null };
      })
    );
  };

  const updateStep = (i: number, value: string) => {
    setSteps((prev) =>
      prev.map((s, idx) => (idx === i ? { ...s, description: value } : s))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        title,
        category,
        portions,
        prep_time_minutes: prepTime,
        cook_time_minutes: cookTime,
        calories_per_serving: calories,
        ingredients: ingredients.filter((i) => i.name.trim()),
        steps: steps
          .filter((s) => s.description.trim())
          .map((s, idx) => ({ ...s, order: idx + 1 })),
        tags: tagsInput
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        notes,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400 focus:border-transparent";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-stone-700 mb-1">
          Titre
        </label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={inputClass}
          placeholder="Ex: Blanquette de veau"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-stone-700 mb-1">
          Catégorie
        </label>
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(category === cat ? null : cat)}
              className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                category === cat
                  ? "bg-cuisine-500 text-white border-cuisine-500"
                  : "bg-white text-stone-600 border-stone-300 hover:border-cuisine-400"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">
            Portions
          </label>
          <input
            type="number"
            min={1}
            value={portions ?? ""}
            onChange={(e) =>
              setPortions(e.target.value ? parseInt(e.target.value) : null)
            }
            className={inputClass}
            placeholder="4"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">
            Temps de prep. (min)
          </label>
          <input
            type="number"
            min={0}
            value={prepTime ?? ""}
            onChange={(e) =>
              setPrepTime(e.target.value ? parseInt(e.target.value) : null)
            }
            className={inputClass}
            placeholder="30"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">
            Temps de cuiss. (min)
          </label>
          <input
            type="number"
            min={0}
            value={cookTime ?? ""}
            onChange={(e) =>
              setCookTime(e.target.value ? parseInt(e.target.value) : null)
            }
            className={inputClass}
            placeholder="60"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">
            Calories (kcal/pers.)
          </label>
          <input
            type="number"
            min={0}
            value={calories ?? ""}
            onChange={(e) =>
              setCalories(e.target.value ? parseInt(e.target.value) : null)
            }
            className={inputClass}
            placeholder="450"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-stone-700 mb-2">
          Ingredients
        </label>
        <div className="space-y-2">
          {ingredients.map((ing, i) => (
            <div key={i} className="flex items-center gap-2">
              <GripVertical className="w-4 h-4 text-stone-400 shrink-0" />
              <input
                type="text"
                value={ing.quantity ?? ""}
                onChange={(e) => updateIngredient(i, "quantity", e.target.value)}
                className="w-20 border border-stone-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                placeholder="Qté"
              />
              <input
                type="text"
                value={ing.unit ?? ""}
                onChange={(e) => updateIngredient(i, "unit", e.target.value)}
                className="w-20 border border-stone-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                placeholder="Unité"
              />
              <input
                type="text"
                value={ing.name}
                onChange={(e) => updateIngredient(i, "name", e.target.value)}
                className="flex-1 border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                placeholder="Nom de l'ingrédient"
              />
              <button
                type="button"
                onClick={() =>
                  setIngredients((prev) => prev.filter((_, idx) => idx !== i))
                }
                className="text-stone-400 hover:text-red-500 p-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setIngredients((prev) => [...prev, emptyIngredient()])}
          className="mt-2 flex items-center gap-1 text-sm text-cuisine-600 hover:text-cuisine-700"
        >
          <Plus className="w-4 h-4" /> Ajouter un ingrédient
        </button>
      </div>

      <div>
        <label className="block text-sm font-medium text-stone-700 mb-2">
          Etapes
        </label>
        <div className="space-y-2">
          {steps.map((step, i) => (
            <div key={i} className="flex items-start gap-2">
              <span className="bg-cuisine-100 text-cuisine-700 rounded-full w-7 h-7 flex items-center justify-center text-sm font-medium shrink-0 mt-1.5">
                {i + 1}
              </span>
              <textarea
                value={step.description}
                onChange={(e) => updateStep(i, e.target.value)}
                className="flex-1 border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400 min-h-[60px]"
                placeholder={`Étape ${i + 1}...`}
              />
              <button
                type="button"
                onClick={() =>
                  setSteps((prev) => prev.filter((_, idx) => idx !== i))
                }
                className="text-stone-400 hover:text-red-500 p-1 mt-1.5"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() =>
            setSteps((prev) => [...prev, emptyStep(prev.length + 1)])
          }
          className="mt-2 flex items-center gap-1 text-sm text-cuisine-600 hover:text-cuisine-700"
        >
          <Plus className="w-4 h-4" /> Ajouter une étape
        </button>
      </div>

      <div>
        <label className="block text-sm font-medium text-stone-700 mb-1">
          Tags (séparés par des virgules)
        </label>
        <input
          type="text"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          className={inputClass}
          placeholder="plat principal, viande, français"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-stone-700 mb-1">
          Notes personnelles
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className={`${inputClass} min-h-[80px]`}
          placeholder="Astuces, variantes..."
        />
      </div>

      <button
        type="submit"
        disabled={submitting || !title.trim()}
        className="w-full bg-cuisine-500 hover:bg-cuisine-600 disabled:bg-stone-300 text-white font-medium py-3 rounded-lg transition-colors"
      >
        {submitting ? "Enregistrement..." : submitLabel}
      </button>
    </form>
  );
}

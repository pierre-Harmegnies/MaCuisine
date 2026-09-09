import { Link } from "react-router-dom";
import { Clock, Users, Flame } from "lucide-react";
import type { Recipe } from "../types/recipe";

const CATEGORY_COLORS: Record<string, string> = {
  "Entrée froide": "bg-sky-50 text-sky-700",
  "Entrée chaude": "bg-amber-50 text-amber-700",
  Plat: "bg-rose-50 text-rose-700",
  Accompagnement: "bg-teal-50 text-teal-700",
  Salade: "bg-emerald-50 text-emerald-700",
  Dessert: "bg-violet-50 text-violet-700",
};

export default function RecipeCard({ recipe }: { recipe: Recipe }) {
  const totalTime =
    recipe.total_time_minutes ??
    (((recipe.prep_time_minutes ?? 0) + (recipe.cook_time_minutes ?? 0)) ||
    null);

  const catColor = recipe.category
    ? CATEGORY_COLORS[recipe.category] ?? "bg-stone-100 text-stone-600"
    : null;

  return (
    <Link
      to={`/recette/${recipe.slug}`}
      className="group bg-white rounded-2xl border border-stone-200/80 hover:border-cuisine-300 hover:shadow-lg transition-all duration-200 block relative overflow-hidden"
    >
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cuisine-400 to-cuisine-500 opacity-0 group-hover:opacity-100 transition-opacity z-10" />

      {(recipe.images?.length > 0 || recipe.image_url) && (
        <div className="aspect-[16/9] overflow-hidden bg-stone-100">
          <img
            src={recipe.images?.[0] ?? recipe.image_url!}
            alt={recipe.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      )}

      <div className="p-5">

      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="font-semibold text-stone-900 leading-snug group-hover:text-cuisine-700 transition-colors">
          {recipe.title}
        </h3>
        {catColor && (
          <span className={`shrink-0 text-xs font-medium px-2.5 py-1 rounded-full ${catColor}`}>
            {recipe.category}
          </span>
        )}
      </div>

      <div className="flex items-center gap-4 text-sm text-stone-400 mb-3">
        {totalTime && (
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {totalTime} min
          </span>
        )}
        {recipe.portions && (
          <span className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {recipe.portions} pers.
          </span>
        )}
        {recipe.calories_per_serving && (
          <span className="flex items-center gap-1">
            <Flame className="w-3.5 h-3.5" />
            {recipe.calories_per_serving} kcal
          </span>
        )}
      </div>

      {recipe.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {recipe.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="bg-stone-50 text-stone-500 text-xs px-2 py-0.5 rounded-full"
            >
              {tag}
            </span>
          ))}
          {recipe.tags.length > 4 && (
            <span className="text-xs text-stone-300">+{recipe.tags.length - 4}</span>
          )}
        </div>
      )}
      </div>
    </Link>
  );
}

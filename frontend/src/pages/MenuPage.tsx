import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Trash2,
  X,
  ShoppingCart,
  CalendarDays,
  Search,
  FileDown,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  fetchMenus,
  createMenu,
  updateMenu,
  deleteMenu,
  generateShoppingFromMenu,
} from "../api/menu";
import { fetchRecipes } from "../api/recipes";
import type { WeeklyMenu, MenuSlot } from "../types/menu";
import type { Recipe } from "../types/recipe";
import { DAYS, MEALS } from "../types/menu";

export default function MenuPage() {
  const [menus, setMenus] = useState<WeeklyMenu[]>([]);
  const [activeMenu, setActiveMenu] = useState<WeeklyMenu | null>(null);
  const [loading, setLoading] = useState(true);

  const [picker, setPicker] = useState<{ day: string; meal: string } | null>(null);
  const [pickerQuery, setPickerQuery] = useState("");
  const [pickerResults, setPickerResults] = useState<Recipe[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [editing, setEditing] = useState<{ day: string; meal: string; text: string } | null>(null);
  const [customInput, setCustomInput] = useState("");

  useEffect(() => {
    fetchMenus()
      .then((data) => {
        setMenus(data);
        if (data.length > 0) setActiveMenu(data[0]);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!picker) return;
    setPickerLoading(true);
    const timeout = setTimeout(() => {
      fetchRecipes({ q: pickerQuery || undefined, limit: 10 })
        .then(({ recipes }) => setPickerResults(recipes))
        .catch(() => {})
        .finally(() => setPickerLoading(false));
    }, 200);
    return () => clearTimeout(timeout);
  }, [pickerQuery, picker]);

  const handleCreate = async () => {
    const name = prompt("Nom du menu :", "Menu de la semaine");
    if (!name) return;
    try {
      const menu = await createMenu(name);
      setMenus((prev) => [menu, ...prev]);
      setActiveMenu(menu);
      toast.success("Menu créé");
    } catch {
      toast.error("Erreur");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer ce menu ?")) return;
    try {
      await deleteMenu(id);
      const remaining = (lists: WeeklyMenu[]) => lists.filter((m) => m._id !== id);
      setMenus((prev) => {
        const next = remaining(prev);
        if (activeMenu?._id === id) {
          setActiveMenu(next.length > 0 ? next[0] : null);
        }
        return next;
      });
      toast.success("Menu supprimé");
    } catch {
      toast.error("Erreur");
    }
  };

  const setSlot = async (day: string, meal: string, slot: MenuSlot) => {
    if (!activeMenu) return;
    const newSlots = { ...activeMenu.slots };
    if (!newSlots[day]) newSlots[day] = {};
    newSlots[day] = { ...newSlots[day], [meal]: slot };
    try {
      const updated = await updateMenu(activeMenu._id, { slots: newSlots });
      setActiveMenu(updated);
      setMenus((prev) => prev.map((m) => (m._id === updated._id ? updated : m)));
    } catch {
      toast.error("Erreur de sauvegarde");
    }
  };

  const assignRecipe = (recipe: Recipe) => {
    if (!picker) return;
    setSlot(picker.day, picker.meal, {
      recipe_slug: recipe.slug,
      recipe_title: recipe.title,
      custom_text: null,
    });
    setPicker(null);
    setPickerQuery("");
  };

  const assignCustom = () => {
    if (!picker || !customInput.trim()) return;
    setSlot(picker.day, picker.meal, {
      recipe_slug: null,
      recipe_title: null,
      custom_text: customInput.trim(),
    });
    setPicker(null);
    setPickerQuery("");
    setCustomInput("");
  };

  const clearSlot = (day: string, meal: string) => {
    setSlot(day, meal, { recipe_slug: null, recipe_title: null, custom_text: null });
  };

  const updateCollation = async (day: string, text: string) => {
    if (!activeMenu) return;
    const collations = { ...(activeMenu.collations ?? {}), [day]: text };
    try {
      const updated = await updateMenu(activeMenu._id, { collations });
      setActiveMenu(updated);
      setMenus((prev) => prev.map((m) => (m._id === updated._id ? updated : m)));
    } catch {
      toast.error("Erreur de sauvegarde");
    }
  };

  const handleGenerateShopping = async () => {
    if (!activeMenu) return;
    try {
      const list = await generateShoppingFromMenu(activeMenu._id);
      toast.success(`Liste "${list.name}" créée avec ${list.items.length} articles`);
    } catch {
      toast.error("Erreur");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-8 h-8 border-3 border-cuisine-200 border-t-cuisine-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-stone-900">Menu de la semaine</h1>
        <div className="flex items-center gap-2">
          {activeMenu && (
            <>
              <a
                href={`/api/menus/${activeMenu._id}/pdf`}
                download
                className="flex items-center gap-1.5 text-sm text-stone-500 hover:text-cuisine-600 border border-stone-300 rounded-lg px-3 py-1.5 transition-colors"
              >
                <FileDown className="w-3.5 h-3.5" />
                PDF
              </a>
              <button
                onClick={handleGenerateShopping}
                className="flex items-center gap-1.5 text-sm text-stone-500 hover:text-green-600 border border-stone-300 rounded-lg px-3 py-1.5 transition-colors"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                Liste de courses
              </button>
              <button
                onClick={() => handleDelete(activeMenu._id)}
                className="flex items-center gap-1.5 text-sm text-stone-500 hover:text-red-600 border border-stone-300 rounded-lg px-3 py-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            onClick={handleCreate}
            className="flex items-center gap-1.5 bg-cuisine-500 hover:bg-cuisine-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nouveau menu
          </button>
        </div>
      </div>

      {menus.length > 1 && (
        <div className="flex gap-2 flex-wrap mb-6">
          {menus.map((menu) => (
            <button
              key={menu._id}
              onClick={() => setActiveMenu(menu)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                activeMenu?._id === menu._id
                  ? "bg-cuisine-500 text-white border-cuisine-500"
                  : "bg-white text-stone-600 border-stone-200 hover:border-cuisine-400"
              }`}
            >
              {menu.name}
            </button>
          ))}
        </div>
      )}

      {!activeMenu ? (
        <div className="text-center py-16 text-stone-400">
          <CalendarDays className="w-12 h-12 mx-auto mb-3 text-stone-300" />
          <p className="text-lg font-medium">Aucun menu</p>
          <p className="text-sm mt-1">Crée ton premier menu de la semaine</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="w-24" />
                {DAYS.map((day) => (
                  <th
                    key={day}
                    className="px-2 py-3 text-sm font-semibold text-stone-700 text-center border-b border-stone-200"
                  >
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MEALS.map((meal) => (
                <tr key={meal}>
                  <td className="px-3 py-4 text-sm font-semibold text-stone-500 border-b border-stone-100 whitespace-nowrap">
                    {meal}
                  </td>
                  {DAYS.map((day) => {
                    const slot = activeMenu.slots?.[day]?.[meal];
                    const hasContent = slot?.recipe_slug || slot?.custom_text;
                    return (
                      <td
                        key={`${day}-${meal}`}
                        className="px-1 py-2 border-b border-stone-100 align-top"
                      >
                        {hasContent ? (
                          <div className="group relative bg-white rounded-xl p-3 border border-stone-200 hover:border-cuisine-300 transition-colors min-h-[60px]">
                            {slot?.recipe_slug ? (
                              <Link
                                to={`/recette/${slot.recipe_slug}`}
                                className="text-sm text-stone-800 hover:text-cuisine-600 font-medium leading-snug block"
                              >
                                {slot.recipe_title}
                              </Link>
                            ) : editing?.day === day && editing?.meal === meal ? (
                              <textarea
                                autoFocus
                                value={editing.text}
                                onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                                onBlur={() => {
                                  if (editing.text.trim()) {
                                    setSlot(day, meal, { recipe_slug: null, recipe_title: null, custom_text: editing.text.trim() });
                                  } else {
                                    clearSlot(day, meal);
                                  }
                                  setEditing(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Escape") setEditing(null);
                                }}
                                rows={3}
                                className="w-full text-sm border border-cuisine-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-cuisine-400 resize-none"
                              />
                            ) : (
                              <span
                                className="text-sm text-stone-500 italic cursor-pointer hover:text-cuisine-600 transition-colors whitespace-pre-line"
                                onClick={() => setEditing({ day, meal, text: slot?.custom_text ?? "" })}
                              >
                                {slot?.custom_text}
                              </span>
                            )}
                            <button
                              onClick={() => clearSlot(day, meal)}
                              className="absolute top-1.5 right-1.5 w-5 h-5 bg-stone-100 hover:bg-red-100 text-stone-400 hover:text-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setPicker({ day, meal });
                              setPickerQuery("");
                              setCustomInput("");
                            }}
                            className="w-full min-h-[60px] rounded-xl border-2 border-dashed border-stone-200 hover:border-cuisine-300 hover:bg-cuisine-50/50 transition-colors flex items-center justify-center"
                          >
                            <Plus className="w-4 h-4 text-stone-300" />
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <td className="px-3 py-4 text-sm font-semibold text-stone-500 border-b border-stone-100 whitespace-nowrap">
                  Collations
                </td>
                {DAYS.map((day) => (
                  <td
                    key={`${day}-collation`}
                    className="px-1 py-2 border-b border-stone-100 align-top"
                  >
                    <textarea
                      value={activeMenu.collations?.[day] ?? ""}
                      onChange={(e) => {
                        const newCollations = { ...(activeMenu.collations ?? {}), [day]: e.target.value };
                        setActiveMenu({ ...activeMenu, collations: newCollations });
                      }}
                      onBlur={(e) => updateCollation(day, e.target.value)}
                      placeholder="..."
                      rows={2}
                      className="w-full bg-white rounded-xl border border-stone-200 hover:border-cuisine-300 focus:border-cuisine-400 focus:ring-2 focus:ring-cuisine-400/20 p-3 text-sm text-stone-700 resize-none min-h-[60px] transition-colors focus:outline-none placeholder:text-stone-300"
                    />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {picker && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setPicker(null)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-stone-100">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-stone-800">
                  {picker.day} — {picker.meal}
                </h3>
                <button onClick={() => setPicker(null)} className="text-stone-400 hover:text-stone-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                <input
                  type="text"
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder="Rechercher une recette..."
                  className="w-full border border-stone-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                  autoFocus
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {pickerLoading ? (
                <p className="text-center text-stone-400 py-8 text-sm">Recherche...</p>
              ) : pickerResults.length === 0 ? (
                <p className="text-center text-stone-400 py-8 text-sm">Aucune recette trouvée</p>
              ) : (
                <ul className="divide-y divide-stone-50">
                  {pickerResults.map((r) => (
                    <li key={r._id}>
                      <button
                        onClick={() => assignRecipe(r)}
                        className="w-full text-left px-5 py-3 hover:bg-cuisine-50 transition-colors"
                      >
                        <span className="text-sm font-medium text-stone-800">{r.title}</span>
                        {r.category && (
                          <span className="ml-2 text-xs text-stone-400">{r.category}</span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="px-5 py-3 border-t border-stone-100">
              <p className="text-xs text-stone-400 mb-2">Ou saisir un texte libre :</p>
              <div className="flex gap-2">
                <textarea
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      assignCustom();
                    }
                  }}
                  placeholder="Resto, restes, pizza...&#10;(Shift+Entrée pour retour à la ligne)"
                  rows={2}
                  className="flex-1 border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400 resize-none"
                />
                <button
                  onClick={assignCustom}
                  disabled={!customInput.trim()}
                  className="bg-cuisine-500 hover:bg-cuisine-600 disabled:bg-stone-300 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors self-end"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { Plus, X, Loader2, ShoppingCart } from "lucide-react";
import { fetchShoppingLists, createShoppingList } from "../api/shopping";
import type { ShoppingList } from "../types/shopping";

interface Props {
  onSelect: (list: ShoppingList) => void;
  onClose: () => void;
}

export default function ListPicker({ onSelect, onClose }: Props) {
  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    fetchShoppingLists()
      .then(setLists)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const list = await createShoppingList(newName.trim());
      onSelect(list);
    } catch {
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-cuisine-500" />
            <h3 className="font-semibold text-stone-800">Ajouter à une liste</h3>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-cuisine-500" />
          </div>
        ) : (
          <div className="max-h-[300px] overflow-y-auto">
            {lists.length > 0 && (
              <ul className="divide-y divide-stone-50">
                {lists.map((list) => (
                  <li key={list._id}>
                    <button
                      onClick={() => onSelect(list)}
                      className="w-full text-left px-5 py-3 hover:bg-cuisine-50 transition-colors"
                    >
                      <span className="text-sm font-medium text-stone-800">{list.name}</span>
                      <span className="text-xs text-stone-400 ml-2">
                        ({list.items.length} article{list.items.length !== 1 ? "s" : ""})
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {lists.length === 0 && (
              <p className="text-center text-stone-400 text-sm py-6">Aucune liste</p>
            )}
          </div>
        )}

        <div className="px-5 py-3 border-t border-stone-100">
          <p className="text-xs text-stone-400 mb-2">Ou créer une nouvelle liste :</p>
          <div className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              placeholder="Nom de la liste..."
              className="flex-1 border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
            />
            <button
              onClick={handleCreate}
              disabled={!newName.trim() || creating}
              className="bg-cuisine-500 hover:bg-cuisine-600 disabled:bg-stone-300 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  X,
  Check,
  Pencil,
  Package,
  AlertTriangle,
  Warehouse,
  Star,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  fetchLocations,
  createLocation,
  updateLocation,
  deleteLocation,
} from "../api/stock";
import type { StockLocation, StockItem } from "../types/stock";

export default function StockPage() {
  const [locations, setLocations] = useState<StockLocation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [newName, setNewName] = useState("");
  const [newQty, setNewQty] = useState("");
  const [newUnit, setNewUnit] = useState("");
  const [newExpiry, setNewExpiry] = useState("");
  const [newLocation, setNewLocation] = useState("");

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editItem, setEditItem] = useState({ name: "", qty: "", unit: "", dateAdded: "", expiry: "", location: "", notes: "", priority: 0 });

  const activeLocation = locations.find((l) => l._id === activeId) ?? null;

  const knownLocations = activeLocation
    ? [...new Set(activeLocation.items.map((i) => i.location).filter(Boolean))] as string[]
    : [];

  useEffect(() => {
    fetchLocations()
      .then((data) => {
        setLocations(data);
        if (data.length > 0) setActiveId(data[0]._id);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleCreateLocation = async () => {
    const name = prompt("Nom de l'emplacement (ex: Congélateur, Frigo, Garde-manger) :");
    if (!name) return;
    try {
      const loc = await createLocation(name);
      setLocations((prev) => [...prev, loc]);
      setActiveId(loc._id);
      toast.success(`"${name}" créé`);
    } catch {
      toast.error("Erreur");
    }
  };

  const handleDeleteLocation = async () => {
    if (!activeLocation || !confirm(`Supprimer "${activeLocation.name}" et tout son contenu ?`)) return;
    try {
      await deleteLocation(activeLocation._id);
      const remaining = locations.filter((l) => l._id !== activeLocation._id);
      setLocations(remaining);
      setActiveId(remaining.length > 0 ? remaining[0]._id : null);
      toast.success("Emplacement supprimé");
    } catch {
      toast.error("Erreur");
    }
  };

  const saveItems = async (items: StockItem[]) => {
    if (!activeLocation) return;
    try {
      const updated = await updateLocation(activeLocation._id, { items });
      setLocations((prev) => prev.map((l) => (l._id === updated._id ? updated : l)));
    } catch {
      toast.error("Erreur de sauvegarde");
    }
  };

  const togglePriority = (index: number) => {
    if (!activeLocation) return;
    const items = [...activeLocation.items];
    const current = items[index].priority ?? 0;
    items[index] = { ...items[index], priority: (current + 1) % 3 };
    saveItems(items);
  };

  const priorityColor = (p: number) => {
    if (p === 2) return "text-red-500 fill-red-500";
    if (p === 1) return "text-amber-500 fill-amber-500";
    return "text-green-400 fill-green-400";
  };

  const priorityLabel = (p: number) => {
    if (p === 2) return "À faire partir";
    if (p === 1) return "Attention";
    return "OK";
  };

  const addItem = () => {
    if (!activeLocation || !newName.trim()) return;
    const item: StockItem = {
      name: newName.trim(),
      quantity: newQty ? parseFloat(newQty.replace(",", ".")) : null,
      unit: newUnit.trim() || null,
      date_added: null,
      expiry_date: newExpiry || null,
      priority: 0,
      location: newLocation.trim() || null,
      notes: null,
    };
    saveItems([...activeLocation.items, item]);
    setNewName("");
    setNewQty("");
    setNewUnit("");
    setNewExpiry("");
    setNewLocation("");
  };

  const removeItem = (index: number) => {
    if (!activeLocation) return;
    saveItems(activeLocation.items.filter((_, i) => i !== index));
  };

  const startEdit = (index: number) => {
    if (!activeLocation) return;
    const item = activeLocation.items[index];
    setEditingIndex(index);
    setEditItem({
      name: item.name,
      qty: item.quantity != null ? String(item.quantity) : "",
      unit: item.unit ?? "",
      dateAdded: item.date_added ?? "",
      expiry: item.expiry_date ?? "",
      location: item.location ?? "",
      notes: item.notes ?? "",
      priority: item.priority ?? false,
    });
  };

  const saveEdit = () => {
    if (!activeLocation || editingIndex === null || !editItem.name.trim()) return;
    const items = [...activeLocation.items];
    items[editingIndex] = {
      ...items[editingIndex],
      name: editItem.name.trim(),
      quantity: editItem.qty ? parseFloat(editItem.qty.replace(",", ".")) : null,
      unit: editItem.unit.trim() || null,
      date_added: editItem.dateAdded || null,
      expiry_date: editItem.expiry || null,
      priority: editItem.priority,
      location: editItem.location.trim() || null,
      notes: editItem.notes.trim() || null,
    };
    saveItems(items);
    setEditingIndex(null);
  };

  const isExpiringSoon = (date: string | null): boolean => {
    if (!date) return false;
    const diff = new Date(date).getTime() - Date.now();
    return diff > 0 && diff < 7 * 24 * 60 * 60 * 1000;
  };

  const isExpired = (date: string | null): boolean => {
    if (!date) return false;
    return new Date(date).getTime() < Date.now();
  };

  const formatDate = (date: string | null) => {
    if (!date) return "";
    return new Date(date).toLocaleDateString("fr-BE", { day: "numeric", month: "short", year: "numeric" });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-8 h-8 border-3 border-cuisine-200 border-t-cuisine-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-stone-900">Mes stocks</h1>
        <button
          onClick={handleCreateLocation}
          className="flex items-center gap-1.5 bg-cuisine-500 hover:bg-cuisine-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nouvel emplacement
        </button>
      </div>

      {locations.length === 0 ? (
        <div className="text-center py-16 text-stone-400">
          <Warehouse className="w-12 h-12 mx-auto mb-3 text-stone-300" />
          <p className="text-lg font-medium">Aucun emplacement</p>
          <p className="text-sm mt-1">Crée ton premier emplacement (congélateur, frigo, garde-manger...)</p>
        </div>
      ) : (
        <>
          <div className="flex gap-2 flex-wrap mb-6">
            {locations.map((loc) => {
              const expiredCount = loc.items.filter((i) => isExpired(i.expiry_date)).length;
              const expiringCount = loc.items.filter((i) => isExpiringSoon(i.expiry_date)).length;
              const urgentCount = loc.items.filter((i) => (i.priority ?? 0) === 2).length;
              const warningCount = loc.items.filter((i) => (i.priority ?? 0) === 1).length;
              return (
                <button
                  key={loc._id}
                  onClick={() => setActiveId(loc._id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                    activeId === loc._id
                      ? "bg-cuisine-500 text-white border-cuisine-500"
                      : "bg-white text-stone-600 border-stone-200 hover:border-cuisine-400"
                  }`}
                >
                  {loc.name}
                  <span className={`text-xs ${activeId === loc._id ? "text-white/70" : "text-stone-400"}`}>
                    ({loc.items.length})
                  </span>
                  {expiredCount > 0 && (
                    <span className="w-2 h-2 bg-red-500 rounded-full" />
                  )}
                  {expiringCount > 0 && expiredCount === 0 && (
                    <span className="w-2 h-2 bg-amber-500 rounded-full" />
                  )}
                  {urgentCount > 0 && (
                    <Star className="w-3 h-3 text-red-500 fill-red-500" />
                  )}
                  {warningCount > 0 && urgentCount === 0 && expiredCount === 0 && (
                    <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                  )}
                </button>
              );
            })}
          </div>

          {activeLocation && (
            <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-stone-800">{activeLocation.name}</h2>
                  <p className="text-xs text-stone-400">
                    {activeLocation.items.length} article{activeLocation.items.length !== 1 ? "s" : ""}
                    {activeLocation.items.filter((i) => (i.priority ?? 0) === 2).length > 0 && (
                      <span className="text-red-500 ml-1">
                        · {activeLocation.items.filter((i) => (i.priority ?? 0) === 2).length} à faire partir
                      </span>
                    )}
                    {activeLocation.items.filter((i) => (i.priority ?? 0) === 1).length > 0 && (
                      <span className="text-amber-500 ml-1">
                        · {activeLocation.items.filter((i) => (i.priority ?? 0) === 1).length} attention
                      </span>
                    )}
                  </p>
                </div>
                <button
                  onClick={handleDeleteLocation}
                  className="p-2 text-stone-400 hover:text-red-500 rounded-lg hover:bg-stone-50 transition-colors"
                  title="Supprimer l'emplacement"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="text-left text-xs text-stone-500 border-b border-stone-100">
                      <th className="px-2 py-2.5 font-medium w-8" title="Priorité"></th>
                      <th className="px-3 py-2.5 font-medium">Article</th>
                      <th className="px-3 py-2.5 font-medium w-20">Qté</th>
                      <th className="px-3 py-2.5 font-medium w-20">Unité</th>
                      <th className="px-3 py-2.5 font-medium w-24">Emplacement</th>
                      <th className="px-3 py-2.5 font-medium w-28">Ajouté le</th>
                      <th className="px-3 py-2.5 font-medium w-28">Péremption</th>
                      <th className="px-3 py-2.5 font-medium w-20"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-50">
                    {[...activeLocation.items]
                      .map((item, originalIndex) => ({ item, originalIndex }))
                      .sort((a, b) => (b.item.priority ?? 0) - (a.item.priority ?? 0))
                      .map(({ item, originalIndex: i }) => {
                      const expired = isExpired(item.expiry_date);
                      const expiring = isExpiringSoon(item.expiry_date);

                      if (editingIndex === i) {
                        return (
                          <tr key={i} className="bg-cuisine-50/30">
                            <td className="px-2 py-2 text-center">
                              <button
                                onClick={() => setEditItem({ ...editItem, priority: ((editItem.priority ?? 0) + 1) % 3 })}
                                title={priorityLabel(editItem.priority ?? 0)}
                              >
                                <Star className={`w-4 h-4 ${priorityColor(editItem.priority ?? 0)}`} />
                              </button>
                            </td>
                            <td className="px-3 py-2">
                              <input
                                autoFocus
                                value={editItem.name}
                                onChange={(e) => setEditItem({ ...editItem, name: e.target.value })}
                                onKeyDown={(e) => { if (e.key === "Enter") saveEdit(); if (e.key === "Escape") setEditingIndex(null); }}
                                className="w-full border border-cuisine-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                value={editItem.qty}
                                onChange={(e) => setEditItem({ ...editItem, qty: e.target.value })}
                                className="w-full border border-cuisine-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                value={editItem.unit}
                                onChange={(e) => setEditItem({ ...editItem, unit: e.target.value })}
                                className="w-full border border-cuisine-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                list="known-locations"
                                value={editItem.location}
                                onChange={(e) => setEditItem({ ...editItem, location: e.target.value })}
                                placeholder="Tiroir 1..."
                                className="w-full border border-cuisine-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="date"
                                value={editItem.dateAdded}
                                onChange={(e) => setEditItem({ ...editItem, dateAdded: e.target.value })}
                                className="w-full border border-cuisine-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="date"
                                value={editItem.expiry}
                                onChange={(e) => setEditItem({ ...editItem, expiry: e.target.value })}
                                className="w-full border border-cuisine-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <div className="flex gap-1">
                                <button onClick={saveEdit} className="text-cuisine-500 hover:text-cuisine-700 p-1">
                                  <Check className="w-4 h-4" />
                                </button>
                                <button onClick={() => setEditingIndex(null)} className="text-stone-400 hover:text-stone-600 p-1">
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr key={i} className={`group hover:bg-stone-50/50 transition-colors ${(item.priority ?? 0) === 2 ? "bg-red-50/30" : (item.priority ?? 0) === 1 ? "bg-amber-50/30" : ""}`}>
                          <td className="px-2 py-2.5 text-center">
                            <button onClick={() => togglePriority(i)} title={priorityLabel(item.priority ?? 0)}>
                              <Star className={`w-4 h-4 transition-colors ${priorityColor(item.priority ?? 0)}`} />
                            </button>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              {expired && <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />}
                              {expiring && !expired && <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                              <span className="text-sm text-stone-800">{item.name}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-sm text-stone-600">
                            {item.quantity ?? ""}
                          </td>
                          <td className="px-3 py-2.5 text-sm text-stone-500">
                            {item.unit ?? ""}
                          </td>
                          <td className="px-3 py-2.5 text-xs text-stone-500">
                            {item.location ?? ""}
                          </td>
                          <td className="px-3 py-2.5 text-xs text-stone-400">
                            {formatDate(item.date_added)}
                          </td>
                          <td className={`px-3 py-2.5 text-xs ${expired ? "text-red-600 font-medium" : expiring ? "text-amber-600 font-medium" : "text-stone-400"}`}>
                            {formatDate(item.expiry_date)}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => startEdit(i)} className="text-stone-300 hover:text-cuisine-500 p-1">
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => removeItem(i)} className="text-stone-300 hover:text-red-500 p-1">
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="px-5 py-4 border-t border-stone-100">
                <div className="flex gap-2">
                  <input
                    value={newQty}
                    onChange={(e) => setNewQty(e.target.value)}
                    placeholder="Qté"
                    className="w-16 border border-stone-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                  />
                  <input
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    placeholder="Unité"
                    className="w-16 border border-stone-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                  />
                  <input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addItem()}
                    placeholder="Ajouter un article..."
                    className="flex-1 border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                  />
                  <input
                    list="known-locations"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    placeholder="Tiroir..."
                    className="w-24 border border-stone-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                  />
                  <input
                    type="date"
                    value={newExpiry}
                    onChange={(e) => setNewExpiry(e.target.value)}
                    className="w-36 border border-stone-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                    title="Date de péremption"
                  />
                  <button
                    onClick={addItem}
                    disabled={!newName.trim()}
                    className="bg-cuisine-500 hover:bg-cuisine-600 disabled:bg-stone-300 text-white px-3 py-2 rounded-lg transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
      <datalist id="known-locations">
        {knownLocations.map((loc) => (
          <option key={loc} value={loc} />
        ))}
      </datalist>
    </div>
  );
}

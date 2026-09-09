import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Copy,
  Check,
  ShoppingCart,
  X,
  Pencil,
  Settings,
  AlertTriangle,
  ArrowRightLeft,
  Loader2,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  fetchShoppingLists,
  createShoppingList,
  updateShoppingList,
  deleteShoppingList,
} from "../api/shopping";
import { checkStock, type StockMatch } from "../api/stock";
import { fetchBringLists, pushToBring } from "../api/bring";
import type { ShoppingItem, ShoppingList } from "../types/shopping";

function BringIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" className={className}>
      <circle cx="50" cy="50" r="50" fill="#FFCC00" />
      <text x="50" y="66" fontSize="52" fontWeight="bold" textAnchor="middle" fill="#1A1A1A">B!</text>
    </svg>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export default function ShoppingPage() {
  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [activeList, setActiveList] = useState<ShoppingList | null>(null);
  const [loading, setLoading] = useState(true);
  const [newItemName, setNewItemName] = useState("");
  const [newItemQty, setNewItemQty] = useState("");
  const [newItemUnit, setNewItemUnit] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editItem, setEditItem] = useState({ name: "", qty: "", unit: "" });
  const [whatsappNumber, setWhatsappNumber] = useState(
    () => localStorage.getItem("whatsapp_number") ?? ""
  );
  const [showSettings, setShowSettings] = useState(false);
  const [stockAlerts, setStockAlerts] = useState<Record<string, StockMatch[]>>({});
  const [movingIndex, setMovingIndex] = useState<number | null>(null);

  // Bring!
  const [bringEmail, setBringEmail] = useState(() => localStorage.getItem("bring_email") ?? "");
  const [bringPassword, setBringPassword] = useState(() => localStorage.getItem("bring_password") ?? "");
  const [bringListUuid, setBringListUuid] = useState(() => localStorage.getItem("bring_list_uuid") ?? "");
  const [bringListName, setBringListName] = useState(() => localStorage.getItem("bring_list_name") ?? "");
  const [bringLoading, setBringLoading] = useState(false);

  const refreshStockAlerts = async (items: ShoppingItem[]) => {
    const unchecked = items.filter((i) => !i.checked);
    if (unchecked.length === 0) {
      setStockAlerts({});
      return;
    }
    try {
      const matches = await checkStock(unchecked.map((i) => i.name));
      const grouped: Record<string, StockMatch[]> = {};
      for (const m of matches) {
        const key = m.search_name.toLowerCase();
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(m);
      }
      setStockAlerts(grouped);
    } catch {
      setStockAlerts({});
    }
  };

  const loadLists = async () => {
    try {
      const data = await fetchShoppingLists();
      setLists(data);
      if (data.length > 0 && !activeList) {
        setActiveList(data[0]);
      } else if (activeList) {
        const updated = data.find((l) => l._id === activeList._id);
        if (updated) setActiveList(updated);
      }
    } catch {} finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadLists(); }, []);

  useEffect(() => {
    if (activeList) refreshStockAlerts(activeList.items);
  }, [activeList?._id, activeList?.items.map((i) => i.name).join(",")]);

  const handleCreate = async () => {
    const name = prompt("Nom de la liste :", "Liste de courses");
    if (!name) return;
    try {
      const list = await createShoppingList(name);
      setLists((prev) => [list, ...prev]);
      setActiveList(list);
      toast.success("Liste créée");
    } catch {
      toast.error("Erreur");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer cette liste ?")) return;
    try {
      await deleteShoppingList(id);
      const remaining = lists.filter((l) => l._id !== id);
      setLists(remaining);
      if (activeList?._id === id) {
        setActiveList(remaining.length > 0 ? remaining[0] : null);
      }
      toast.success("Liste supprimée");
    } catch {
      toast.error("Erreur");
    }
  };

  const saveItems = async (items: ShoppingItem[]) => {
    if (!activeList) return;
    try {
      const updated = await updateShoppingList(activeList._id, { items });
      setActiveList(updated);
      setLists((prev) => prev.map((l) => (l._id === updated._id ? updated : l)));
    } catch {
      toast.error("Erreur de sauvegarde");
    }
  };

  const toggleItem = (index: number) => {
    if (!activeList) return;
    const items = [...activeList.items];
    items[index] = { ...items[index], checked: !items[index].checked };
    saveItems(items);
  };

  const removeItem = (index: number) => {
    if (!activeList) return;
    const items = activeList.items.filter((_, i) => i !== index);
    saveItems(items);
  };

  const moveItemToList = async (targetList: { _id: string; name: string; items: ShoppingItem[] }) => {
    if (!activeList || movingIndex === null) return;
    const item = activeList.items[movingIndex];
    const itemName = item.name;
    const targetName = targetList.name;

    try {
      const targetItems = [...targetList.items, item];
      await updateShoppingList(targetList._id, { items: targetItems });

      const sourceItems = activeList.items.filter((_, i) => i !== movingIndex);
      const updatedSource = await updateShoppingList(activeList._id, { items: sourceItems });

      const allLists = await fetchShoppingLists();
      setLists(allLists);
      setActiveList(allLists.find((l) => l._id === activeList._id) ?? null);

      setMovingIndex(null);
      toast.success(`"${itemName}" déplacé vers "${targetName}"`);
    } catch {
      toast.error("Erreur lors du déplacement");
      setMovingIndex(null);
    }
  };

  const addItem = () => {
    if (!activeList || !newItemName.trim()) return;
    const item: ShoppingItem = {
      name: newItemName.trim(),
      quantity: newItemQty ? parseFloat(newItemQty.replace(",", ".")) : null,
      unit: newItemUnit.trim() || null,
      checked: false,
      from_recipe: null,
    };
    saveItems([...activeList.items, item]);
    setNewItemName("");
    setNewItemQty("");
    setNewItemUnit("");
  };

  const startEdit = (index: number) => {
    if (!activeList) return;
    const item = activeList.items[index];
    setEditingIndex(index);
    setEditItem({
      name: item.name,
      qty: item.quantity != null ? String(item.quantity) : "",
      unit: item.unit ?? "",
    });
  };

  const saveEdit = () => {
    if (!activeList || editingIndex === null) return;
    if (!editItem.name.trim()) {
      setEditingIndex(null);
      return;
    }
    const items = [...activeList.items];
    items[editingIndex] = {
      ...items[editingIndex],
      name: editItem.name.trim(),
      quantity: editItem.qty ? parseFloat(editItem.qty.replace(",", ".")) : null,
      unit: editItem.unit.trim() || null,
    };
    saveItems(items);
    setEditingIndex(null);
  };

  const cancelEdit = () => {
    setEditingIndex(null);
  };

  const clearChecked = () => {
    if (!activeList) return;
    const items = activeList.items.filter((i) => !i.checked);
    saveItems(items);
  };

  const formatListText = (): string => {
    if (!activeList) return "";
    const unchecked = activeList.items.filter((i) => !i.checked);
    const lines = unchecked.map((i) => {
      let line = "";
      if (i.quantity) line += `${i.quantity}`;
      if (i.unit) line += ` ${i.unit}`;
      if (line) line += " ";
      line += i.name;
      return `• ${line.trim()}`;
    });
    return `${activeList.name}\n\n${lines.join("\n")}`;
  };

  const copyToClipboard = async () => {
    const text = formatListText();
    await navigator.clipboard.writeText(text);
    toast.success("Copié dans le presse-papier");
  };

  const saveWhatsappNumber = (num: string) => {
    const cleaned = num.replace(/[^0-9]/g, "");
    setWhatsappNumber(cleaned);
    localStorage.setItem("whatsapp_number", cleaned);
  };

  const shareWhatsApp = () => {
    if (!whatsappNumber) {
      setShowSettings(true);
      toast.error("Configure ton numéro WhatsApp d'abord");
      return;
    }
    const text = formatListText();
    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  };

  const saveBringCredentials = (email: string, password: string) => {
    setBringEmail(email);
    setBringPassword(password);
    localStorage.setItem("bring_email", email);
    localStorage.setItem("bring_password", password);
  };

  const saveBringList = (uuid: string, name: string) => {
    setBringListUuid(uuid);
    setBringListName(name);
    localStorage.setItem("bring_list_uuid", uuid);
    localStorage.setItem("bring_list_name", name);
  };

  const loadBringLists = async () => {
    if (!bringEmail || !bringPassword) {
      toast.error("Entre ton email et mot de passe Bring! d'abord");
      return;
    }
    setBringLoading(true);
    try {
      const lists = await fetchBringLists(bringEmail, bringPassword);
      if (lists.length > 0) {
        saveBringList(lists[0].listUuid, lists[0].name);
        toast.success("Bring! connecté !");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur Bring!");
    } finally {
      setBringLoading(false);
    }
  };

  const shareBring = async () => {
    if (!bringEmail || !bringPassword) {
      setShowSettings(true);
      toast.error("Configure tes identifiants Bring! d'abord");
      return;
    }
    if (!bringListUuid) {
      setShowSettings(true);
      toast.error("Sélectionne une liste Bring! dans les paramètres");
      return;
    }
    if (!activeList) return;
    const unchecked = activeList.items.filter((i) => !i.checked);
    if (unchecked.length === 0) {
      toast.error("Aucun article à envoyer");
      return;
    }
    setBringLoading(true);
    try {
      const count = await pushToBring(bringEmail, bringPassword, bringListUuid, unchecked);
      toast.success(`${count} article(s) envoyé(s) vers Bring! "${bringListName}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur Bring!");
    } finally {
      setBringLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-8 h-8 border-3 border-cuisine-200 border-t-cuisine-500 rounded-full animate-spin" />
      </div>
    );
  }

  const checkedCount = activeList?.items.filter((i) => i.checked).length ?? 0;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-stone-900">Listes de courses</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`p-2 rounded-lg transition-colors ${
              showSettings ? "bg-stone-200 text-stone-700" : "text-stone-400 hover:text-stone-600 hover:bg-stone-100"
            }`}
            title="Paramètres"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            onClick={handleCreate}
            className="flex items-center gap-1.5 bg-cuisine-500 hover:bg-cuisine-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nouvelle liste
          </button>
        </div>
      </div>

      {showSettings && (
        <div className="bg-white rounded-xl border border-stone-200 p-5 mb-6 space-y-5">
          {/* WhatsApp */}
          <div>
            <h3 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2">
              <WhatsAppIcon className="w-4 h-4 text-green-600" />
              WhatsApp
            </h3>
            <input
              type="tel"
              value={whatsappNumber}
              onChange={(e) => saveWhatsappNumber(e.target.value)}
              placeholder="32470123456 (format international sans +)"
              className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
            />
            <p className="text-xs text-stone-400 mt-1">
              Format international sans le + (ex: 32470123456 pour la Belgique)
            </p>
          </div>

          {/* Bring! */}
          <div className="border-t border-stone-100 pt-4">
            <h3 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2">
              <BringIcon className="w-4 h-4" />
              Bring! Shopping List
            </h3>
            <div className="space-y-2">
              <input
                type="email"
                value={bringEmail}
                onChange={(e) => saveBringCredentials(e.target.value, bringPassword)}
                placeholder="Email Bring!"
                className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
              />
              <input
                type="password"
                value={bringPassword}
                onChange={(e) => saveBringCredentials(bringEmail, e.target.value)}
                placeholder="Mot de passe Bring!"
                className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
              />
              <button
                onClick={loadBringLists}
                disabled={bringLoading || !bringEmail || !bringPassword}
                className="flex items-center gap-1.5 text-sm bg-yellow-400 hover:bg-yellow-500 disabled:bg-stone-200 text-stone-900 px-3 py-1.5 rounded-lg font-medium transition-colors"
              >
                {bringLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                Connecter
              </button>
              {bringListName && (
                <p className="text-xs text-yellow-700 bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2">
                  ✓ Connecté — liste : <strong>{bringListName}</strong>
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {lists.length === 0 ? (
        <div className="text-center py-16 text-stone-400">
          <ShoppingCart className="w-12 h-12 mx-auto mb-3 text-stone-300" />
          <p className="text-lg font-medium">Aucune liste de courses</p>
          <p className="text-sm mt-1">Crée ta première liste ou ajoute des recettes depuis leur fiche</p>
        </div>
      ) : (
        <div className="space-y-6">
          {lists.length > 1 && (
            <div className="flex gap-2 flex-wrap">
              {lists.map((list) => (
                <button
                  key={list._id}
                  onClick={() => setActiveList(list)}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                    activeList?._id === list._id
                      ? "bg-cuisine-500 text-white border-cuisine-500"
                      : "bg-white text-stone-600 border-stone-200 hover:border-cuisine-400"
                  }`}
                >
                  {list.name}
                </button>
              ))}
            </div>
          )}

          {activeList && (
            <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-stone-800">{activeList.name}</h2>
                  <p className="text-xs text-stone-400">
                    {activeList.items.length} article{activeList.items.length !== 1 ? "s" : ""}
                    {checkedCount > 0 && ` · ${checkedCount} coché${checkedCount > 1 ? "s" : ""}`}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {checkedCount > 0 && (
                    <button
                      onClick={clearChecked}
                      className="text-xs text-stone-400 hover:text-red-500 px-2 py-1 rounded transition-colors"
                    >
                      Retirer cochés
                    </button>
                  )}
                  <button
                    onClick={copyToClipboard}
                    className="p-2 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-50 transition-colors"
                    title="Copier la liste"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={shareWhatsApp}
                    className="p-2 text-green-600 hover:text-green-700 rounded-lg hover:bg-green-50 transition-colors"
                    title="Envoyer par WhatsApp"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                  </button>
                  <button
                    onClick={shareBring}
                    disabled={bringLoading}
                    className="p-2 hover:bg-yellow-50 rounded-lg transition-colors disabled:opacity-50"
                    title="Envoyer vers Bring!"
                  >
                    {bringLoading
                      ? <Loader2 className="w-4 h-4 animate-spin text-yellow-500" />
                      : <BringIcon className="w-4 h-4" />
                    }
                  </button>
                  <button
                    onClick={() => handleDelete(activeList._id)}
                    className="p-2 text-stone-400 hover:text-red-500 rounded-lg hover:bg-stone-50 transition-colors"
                    title="Supprimer la liste"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <ul className="divide-y divide-stone-50">
                {activeList.items.map((item, i) => (
                  <li
                    key={i}
                    className="group flex items-center gap-3 px-5 py-3 hover:bg-stone-50/50 transition-colors"
                  >
                    <button
                      onClick={() => toggleItem(i)}
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                        item.checked
                          ? "bg-cuisine-500 border-cuisine-500"
                          : "border-stone-300 hover:border-cuisine-400"
                      }`}
                    >
                      {item.checked && <Check className="w-3 h-3 text-white" />}
                    </button>

                    {editingIndex === i ? (
                      <div className="flex-1 flex gap-2">
                        <input
                          type="text"
                          value={editItem.qty}
                          onChange={(e) => setEditItem({ ...editItem, qty: e.target.value })}
                          className="w-16 border border-cuisine-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                          placeholder="Qté"
                        />
                        <input
                          type="text"
                          value={editItem.unit}
                          onChange={(e) => setEditItem({ ...editItem, unit: e.target.value })}
                          className="w-16 border border-cuisine-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                          placeholder="Unité"
                        />
                        <input
                          type="text"
                          autoFocus
                          value={editItem.name}
                          onChange={(e) => setEditItem({ ...editItem, name: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") saveEdit();
                            if (e.key === "Escape") cancelEdit();
                          }}
                          className="flex-1 border border-cuisine-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                          placeholder="Nom"
                        />
                        <button onClick={saveEdit} className="text-cuisine-500 hover:text-cuisine-700 p-1">
                          <Check className="w-4 h-4" />
                        </button>
                        <button onClick={cancelEdit} className="text-stone-400 hover:text-stone-600 p-1">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div
                          className={`flex-1 min-w-0 cursor-pointer ${item.checked ? "opacity-40 line-through" : ""}`}
                          onClick={() => !item.checked && startEdit(i)}
                        >
                          <span className="text-sm text-stone-800">
                            {item.quantity != null && (
                              <strong className="font-medium">
                                {item.quantity}{item.unit ? ` ${item.unit}` : ""}{" "}
                              </strong>
                            )}
                            {item.name}
                          </span>
                          {item.from_recipe && (
                            <span className="text-xs text-stone-400 ml-2">
                              ({item.from_recipe})
                            </span>
                          )}
                          {(() => {
                            const alerts = stockAlerts[item.name.toLowerCase()];
                            if (!alerts || alerts.length === 0 || item.checked) return null;
                            return alerts.map((a, idx) => {
                              const where = [a.location_name, a.sub_location].filter(Boolean).join(" > ");
                              return (
                                <span key={idx} className="flex items-center gap-1 text-xs text-amber-600 mt-0.5">
                                  <AlertTriangle className="w-3 h-3 shrink-0" />
                                  {a.stock_name} en stock ({where}{a.quantity ? ` · ${a.quantity}${a.unit ? ` ${a.unit}` : ""}` : ""})
                                </span>
                              );
                            });
                          })()}
                        </div>
                        <button
                          onClick={() => startEdit(i)}
                          className="text-stone-300 hover:text-cuisine-500 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Modifier"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {lists.length > 1 && (
                          <button
                            onClick={() => setMovingIndex(i)}
                            className="text-stone-300 hover:text-blue-500 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Déplacer vers une autre liste"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => removeItem(i)}
                          className="text-stone-300 hover:text-red-500 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Supprimer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </li>
                ))}
              </ul>

              <div className="px-5 py-4 border-t border-stone-100">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newItemQty}
                    onChange={(e) => setNewItemQty(e.target.value)}
                    placeholder="Qté"
                    className="w-16 border border-stone-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                  />
                  <input
                    type="text"
                    value={newItemUnit}
                    onChange={(e) => setNewItemUnit(e.target.value)}
                    placeholder="Unité"
                    className="w-16 border border-stone-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                  />
                  <input
                    type="text"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addItem()}
                    placeholder="Ajouter un article..."
                    className="flex-1 border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400"
                  />
                  <button
                    onClick={addItem}
                    disabled={!newItemName.trim()}
                    className="bg-cuisine-500 hover:bg-cuisine-600 disabled:bg-stone-300 text-white px-3 py-2 rounded-lg transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      {movingIndex !== null && activeList && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setMovingIndex(null)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-stone-800">Déplacer vers</h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  {activeList.items[movingIndex]?.name}
                </p>
              </div>
              <button onClick={() => setMovingIndex(null)} className="text-stone-400 hover:text-stone-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <ul className="divide-y divide-stone-50">
              {lists.filter((l) => l._id !== activeList._id).map((list) => (
                <li key={list._id}>
                  <button
                    onClick={() => moveItemToList(list)}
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
          </div>
        </div>
      )}
    </div>
  );
}

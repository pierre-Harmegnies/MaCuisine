import { Link, useLocation } from "react-router-dom";
import { ChefHat, Plus, Home, BookOpen, List, CalendarDays, ShoppingCart, Sparkles, Package, Notebook, Download } from "lucide-react";
import { getExportUrl } from "../api/recipes";
import type { ReactNode } from "react";

const NAV_ITEMS = [
  { to: "/", label: "Accueil", icon: Home },
  { to: "/recettes", label: "Recettes", icon: BookOpen },
  { to: "/index", label: "Index", icon: List },
  { to: "/menu", label: "Menu", icon: CalendarDays },
  { to: "/courses", label: "Courses", icon: ShoppingCart },
  { to: "/suggestions", label: "Idées", icon: Sparkles },
  { to: "/stock", label: "Stocks", icon: Package },
  { to: "/pratique", label: "Pratique", icon: Notebook },
];

export default function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-stone-50">
      <header className="bg-white/80 backdrop-blur-md border-b border-stone-200/60 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="h-16 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-gradient-to-br from-cuisine-400 to-cuisine-600 rounded-xl flex items-center justify-center">
                <ChefHat className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-lg text-stone-800 hidden sm:block">
                Ma Cuisine
              </span>
            </Link>

            <nav className="flex items-center gap-1">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
                const active = to === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(to);
                return (
                  <Link
                    key={to}
                    to={to}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? "bg-cuisine-50 text-cuisine-600"
                        : "text-stone-500 hover:text-stone-700 hover:bg-stone-100"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="hidden sm:inline">{label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <a
                href={getExportUrl()}
                download
                className="flex items-center gap-1.5 text-stone-400 hover:text-stone-600 px-2 py-2 rounded-lg transition-colors"
                title="Exporter la base de données"
              >
                <Download className="w-4 h-4" />
              </a>
              <Link
                to="/nouvelle"
                className="flex items-center gap-1.5 bg-gradient-to-r from-cuisine-500 to-cuisine-600 hover:from-cuisine-600 hover:to-cuisine-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all shadow-sm hover:shadow"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Ajouter</span>
              </Link>
            </div>
          </div>
        </div>
      </header>
      <main className="flex-1 w-full">
        {children}
      </main>
      <footer className="border-t border-stone-200/60 py-6 mt-12">
        <p className="text-center text-xs text-stone-400">
          Ma Cuisine &mdash; Gestionnaire de recettes personnel
        </p>
      </footer>
    </div>
  );
}

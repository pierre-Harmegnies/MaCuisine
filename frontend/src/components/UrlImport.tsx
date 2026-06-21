import { useState } from "react";
import { Globe, Loader2, Zap, Check } from "lucide-react";
import { checkUrl, extractFromUrl } from "../api/recipes";
import type { ExtractedRecipe } from "../types/recipe";

interface Props {
  onExtracted: (data: ExtractedRecipe) => void;
}

export default function UrlImport({ onExtracted }: Props) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [needsAi, setNeedsAi] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setError(null);
    setChecking(true);

    try {
      const result = await checkUrl(url.trim());
      if (result.needs_ai) {
        setNeedsAi(true);
        setChecking(false);
      } else {
        setNeedsAi(false);
        setChecking(false);
        await doExtract(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la vérification");
      setChecking(false);
    }
  };

  const doExtract = async (useAi: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const result = await extractFromUrl(url.trim(), useAi);
      setNeedsAi(null);
      onExtracted(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'extraction");
    } finally {
      setLoading(false);
    }
  };

  const cancel = () => {
    setNeedsAi(null);
    setError(null);
  };

  if (needsAi && !loading) {
    return (
      <div className="border-2 border-dashed border-cuisine-300 rounded-xl p-6 bg-cuisine-50/50">
        <div className="flex items-start gap-3">
          <Zap className="w-5 h-5 text-cuisine-500 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-medium text-stone-700 mb-1">
              Ce site n'a pas de données structurées
            </p>
            <p className="text-sm text-stone-500 mb-4">
              L'extraction nécessite l'IA Claude (~0.02$ de tokens).
              Sans IA, le résultat sera moins précis.
            </p>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={cancel}
                className="px-3 py-1.5 text-sm font-medium text-stone-600 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={() => doExtract(false)}
                className="px-3 py-1.5 text-sm font-medium text-stone-600 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors"
              >
                Extraire sans IA (gratuit)
              </button>
              <button
                onClick={() => doExtract(true)}
                className="px-3 py-1.5 text-sm font-medium text-white bg-cuisine-500 rounded-lg hover:bg-cuisine-600 transition-colors flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5" />
                Extraire avec Claude (~0.02$)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.marmiton.org/recettes/..."
            className="w-full border border-stone-300 rounded-lg pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cuisine-400 focus:border-transparent"
          />
        </div>
        <button
          type="submit"
          disabled={loading || checking || !url.trim()}
          className="bg-cuisine-500 hover:bg-cuisine-600 disabled:bg-stone-300 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
        >
          {checking ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Vérification...
            </>
          ) : loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Extraction...
            </>
          ) : (
            "Importer"
          )}
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}

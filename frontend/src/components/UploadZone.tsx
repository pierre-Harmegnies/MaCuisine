import { useState, useRef } from "react";
import { Upload, FileImage, Loader2, Zap } from "lucide-react";
import { extractFromFile } from "../api/recipes";
import type { ExtractedRecipe } from "../types/recipe";

interface Props {
  onExtracted: (data: ExtractedRecipe) => void;
}

export default function UploadZone({ onExtracted }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    setError(null);
    setPendingFile(file);
  };

  const confirmExtract = async () => {
    if (!pendingFile) return;
    setLoading(true);
    setError(null);
    try {
      const result = await extractFromFile(pendingFile);
      setPendingFile(null);
      onExtracted(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'extraction");
    } finally {
      setLoading(false);
    }
  };

  const cancel = () => {
    setPendingFile(null);
    setError(null);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  if (pendingFile && !loading) {
    return (
      <div className="border-2 border-dashed border-cuisine-300 rounded-xl p-8 text-center bg-cuisine-50/50">
        <Zap className="w-8 h-8 text-cuisine-500 mx-auto mb-3" />
        <p className="font-medium text-stone-700 mb-1">
          Extraction via l'IA Claude
        </p>
        <p className="text-sm text-stone-500 mb-1">
          Fichier : {pendingFile.name}
        </p>
        <p className="text-xs text-stone-400 mb-5">
          Cette extraction consomme environ 0.02$ de tokens API
        </p>
        <div className="flex justify-center gap-3">
          <button
            onClick={cancel}
            className="px-4 py-2 text-sm font-medium text-stone-600 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={confirmExtract}
            className="px-4 py-2 text-sm font-medium text-white bg-cuisine-500 rounded-lg hover:bg-cuisine-600 transition-colors flex items-center gap-1.5"
          >
            <Zap className="w-3.5 h-3.5" />
            Extraire avec Claude
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
      onClick={() => inputRef.current?.click()}
      className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
        dragOver
          ? "border-cuisine-400 bg-cuisine-50"
          : "border-stone-300 hover:border-cuisine-300 bg-white"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />

      {loading ? (
        <div className="flex flex-col items-center gap-2 text-stone-500">
          <Loader2 className="w-10 h-10 animate-spin text-cuisine-500" />
          <p className="text-sm">Extraction en cours...</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 text-stone-500">
          <div className="flex gap-2">
            <Upload className="w-8 h-8" />
            <FileImage className="w-8 h-8" />
          </div>
          <p className="font-medium">Glisser une image ou un PDF ici</p>
          <p className="text-xs">ou cliquer pour sélectionner un fichier</p>
        </div>
      )}

      {error && (
        <p className="mt-3 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
}

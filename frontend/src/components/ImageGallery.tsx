import { useState, useRef } from "react";
import { Plus, Trash2, Loader2, X, ChevronLeft, ChevronRight } from "lucide-react";
import { uploadImage, deleteImage } from "../api/recipes";
import toast from "react-hot-toast";

interface Props {
  slug: string;
  images: string[];
  onUpdate: (images: string[]) => void;
  editable?: boolean;
}

export default function ImageGallery({ slug, images, onUpdate, editable = false }: Props) {
  const [uploading, setUploading] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const { url } = await uploadImage(slug, file);
      onUpdate([...images, url]);
      toast.success("Image ajoutée");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur lors de l'upload");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (url: string) => {
    if (!confirm("Supprimer cette image ?")) return;
    try {
      await deleteImage(slug, url);
      onUpdate(images.filter((i) => i !== url));
      toast.success("Image supprimée");
    } catch {
      toast.error("Erreur lors de la suppression");
    }
  };

  const showPrev = () => {
    if (lightbox === null) return;
    setLightbox(lightbox > 0 ? lightbox - 1 : images.length - 1);
  };

  const showNext = () => {
    if (lightbox === null) return;
    setLightbox(lightbox < images.length - 1 ? lightbox + 1 : 0);
  };

  return (
    <>
      <div className="space-y-3">
        {images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {images.map((url, i) => (
              <div key={url} className="relative group aspect-[4/3] rounded-xl overflow-hidden bg-stone-100">
                <img
                  src={url}
                  alt={`Photo ${i + 1}`}
                  className="w-full h-full object-cover cursor-pointer"
                  onClick={() => setLightbox(i)}
                />
                {editable && (
                  <button
                    onClick={() => handleDelete(url)}
                    className="absolute top-2 right-2 w-7 h-7 bg-black/50 hover:bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {editable && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file);
                e.target.value = "";
              }}
            />
            <button
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="flex items-center gap-1.5 text-sm text-cuisine-600 hover:text-cuisine-700 font-medium disabled:text-stone-300"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Upload en cours...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Ajouter une photo
                </>
              )}
            </button>
          </>
        )}
      </div>

      {lightbox !== null && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center"
          onClick={() => setLightbox(null)}
        >
          <button
            onClick={(e) => { e.stopPropagation(); setLightbox(null); }}
            className="absolute top-4 right-4 text-white/70 hover:text-white"
          >
            <X className="w-8 h-8" />
          </button>

          {images.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); showPrev(); }}
                className="absolute left-4 text-white/70 hover:text-white"
              >
                <ChevronLeft className="w-10 h-10" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); showNext(); }}
                className="absolute right-4 text-white/70 hover:text-white"
              >
                <ChevronRight className="w-10 h-10" />
              </button>
            </>
          )}

          <img
            src={images[lightbox]}
            alt=""
            className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />

          <div className="absolute bottom-4 text-white/50 text-sm">
            {lightbox + 1} / {images.length}
          </div>
        </div>
      )}
    </>
  );
}

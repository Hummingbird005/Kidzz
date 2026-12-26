import { Activity, Apple, BookOpen, Heart, Leaf, Moon, Music, Palette, Scissors, Shapes, Soup, Star, Sun, Trees, Utensils } from "lucide-react";

export const icons = {
  sun: Sun, utensils: Utensils, book: BookOpen, trees: Trees, soup: Soup, moon: Moon, apple: Apple, music: Music,
  palette: Palette, heart: Heart, shapes: Shapes, leaf: Leaf, activity: Activity, scissors: Scissors, star: Star,
};

export const iconLabels: Record<keyof typeof icons, string> = {
  sun: "Soare", utensils: "Tacâmuri", book: "Carte", trees: "Copaci", soup: "Supă", moon: "Lună", apple: "Măr", music: "Muzică",
  palette: "Paletă", heart: "Inimă", shapes: "Forme", leaf: "Frunză", activity: "Mișcare", scissors: "Foarfecă", star: "Stea",
};

export const colors: Record<string, { bg: string; soft: string; label: string }> = {
  mint: { bg: "bg-mint", soft: "bg-mint-soft", label: "Mentă" },
  sky: { bg: "bg-sky", soft: "bg-sky-soft", label: "Albastru" },
  butter: { bg: "bg-butter", soft: "bg-butter-soft", label: "Galben" },
  peach: { bg: "bg-peach", soft: "bg-peach-soft", label: "Piersică" },
  lavender: { bg: "bg-lavender", soft: "bg-lavender-soft", label: "Lavandă" },
  pink: { bg: "bg-pink", soft: "bg-pink-soft", label: "Roz" },
};

export function Icon({ name, className }: { name: string; className?: string }) {
  const Component = icons[name as keyof typeof icons] ?? Star;
  return <Component className={className} aria-hidden />;
}

import { motion } from "framer-motion";
import { Category } from "@/types/database";

interface CategoryFilterProps {
  categories: Category[];
  selected: string;
  onSelect: (id: string) => void;
}

const CategoryFilter = ({ categories, selected, onSelect }: CategoryFilterProps) => {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide -mx-1 px-1">
      {categories.map((cat) => {
        const active = selected === cat.id;
        return (
          <motion.button
            key={cat.id}
            whileTap={{ scale: 0.94 }}
            onClick={() => onSelect(cat.id)}
            className={`relative flex items-center gap-2 px-4 py-2.5 rounded-2xl whitespace-nowrap text-sm font-semibold transition-all shrink-0 ${
              active
                ? "text-white shadow-glow"
                : "bg-card text-foreground border border-border/60 hover:border-primary/40"
            }`}
          >
            {active && (
              <motion.span
                layoutId="cat-pill"
                className="absolute inset-0 rounded-2xl bg-gradient-primary"
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            )}
            <span className="relative text-base">{cat.emoji}</span>
            <span className="relative">{cat.name}</span>
          </motion.button>
        );
      })}
    </div>
  );
};

export default CategoryFilter;

import { RefreshCw } from "lucide-react";
import { Button } from "./ui/button";
import { motion } from "framer-motion";

interface NewListingsBannerProps {
  count: number;
  onRefresh: () => void;
}

export const NewListingsBanner = ({ count, onRefresh }: NewListingsBannerProps) => {
  if (count === 0) return null;

  return (
    <motion.div
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -100, opacity: 0 }}
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50"
    >
      <Button
        onClick={onRefresh}
        className="shadow-lg flex items-center gap-2 animate-bounce-subtle"
        size="sm"
      >
        <RefreshCw className="w-4 h-4" />
        <span className="font-medium">
          {count} {count === 1 ? 'ny annonse' : 'nye annonser'}
        </span>
      </Button>
    </motion.div>
  );
};

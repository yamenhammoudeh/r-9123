import { Gift } from "lucide-react";

interface PointsDisplayProps {
  points: number;
}

const PointsDisplay = ({ points }: PointsDisplayProps) => {
  return (
    <div className="bg-white rounded-full px-4 py-2 shadow-lg flex items-center gap-2">
      <Gift className="text-estate-600" />
      <span className="font-medium text-estate-800">{points} Points</span>
    </div>
  );
};

export default PointsDisplay;
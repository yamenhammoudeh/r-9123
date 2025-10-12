import { Grid, Instagram } from 'lucide-react';
import { Button } from './ui/button';

interface ViewToggleProps {
  view: 'grid' | 'feed';
  onViewChange: (view: 'grid' | 'feed') => void;
}

export const ViewToggle = ({ view, onViewChange }: ViewToggleProps) => {
  return (
    <div className="flex gap-2 bg-muted p-1 rounded-lg">
      <Button
        variant={view === 'grid' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => onViewChange('grid')}
        className="gap-2"
      >
        <Grid className="h-4 w-4" />
        Grid
      </Button>
      <Button
        variant={view === 'feed' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => onViewChange('feed')}
        className="gap-2"
      >
        <Instagram className="h-4 w-4" />
        Feed
      </Button>
    </div>
  );
};

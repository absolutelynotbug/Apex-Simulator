'use client';

import type { EngineSupplier, Team } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Zap } from 'lucide-react';
import { Input } from '../ui/input';
import { cn } from '@/lib/utils';

interface EngineEditorProps {
  engineSuppliers: EngineSupplier[];
  teams: Team[];
  onEngineRatingChange: (supplierId: number, newRating: number) => void;
}

const EditableCell = ({ value, onCommit, className }: { value: number, onCommit: (newValue: string) => void, className?: string }) => {
    return (
        <Input
            type="number"
            defaultValue={value.toFixed(1)}
            onBlur={(e) => onCommit(e.target.value)}
            className={cn(
                "w-20 h-auto p-0 border-none bg-transparent text-base text-right focus-visible:ring-0 focus-visible:ring-offset-0 focus:bg-muted/50 rounded-sm",
                className
            )}
        />
    )
}

export function EngineEditor({ engineSuppliers, teams, onEngineRatingChange }: EngineEditorProps) {
  
  const handleRatingChange = (supplierId: number, value: string) => {
    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
      onEngineRatingChange(supplierId, Math.max(1, Math.min(10, numValue)));
    }
  };
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {engineSuppliers.sort((a,b) => b.rating - a.rating).map((supplier) => {
        const userTeams = teams.filter(t => t.engineSupplierId === supplier.id);
        return (
          <Card key={supplier.id} className="bg-card/80 border-border/60">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Zap className="text-yellow-400" />
                  <span>{supplier.name}</span>
                </div>
                <Badge variant="outline" className="text-base">
                   <EditableCell 
                        value={supplier.rating}
                        onCommit={(value) => handleRatingChange(supplier.id, value)}
                        className="text-base font-bold"
                    />
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <h4 className="text-sm font-medium text-muted-foreground mb-2">Teams:</h4>
              {userTeams.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {userTeams.map(team => (
                     <div key={team.id} className="flex items-center gap-2 p-2 rounded-md border bg-background/50">
                        <div className="w-2 h-4 rounded-sm" style={{ backgroundColor: team.color }} />
                        <span className="text-xs font-medium">{team.name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No teams using this engine.</p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

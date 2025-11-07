
'use client';

import type { EngineSupplier, Team } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Zap, PlusCircle, X } from 'lucide-react';
import { Input } from '../ui/input';
import { cn } from '@/lib/utils';
import { Button, buttonVariants } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Label } from '../ui/label';
import { useState } from 'react';
import { Slider } from '../ui/slider';


interface EngineEditorProps {
  engineSuppliers: EngineSupplier[];
  teams: Team[];
  onEngineRatingChange: (supplierId: number, newRating: number) => void;
  onAddEngine: (engineData: Omit<EngineSupplier, 'id'>) => void;
  onDeleteEngine: (engineId: number) => void;
}

const EditableCell = ({ value, onCommit, className }: { value: number, onCommit: (newValue: string) => void, className?: string }) => {
    return (
        <Input
            type="number"
            defaultValue={value.toFixed(1)}
            onBlur={(e) => onCommit(e.target.value)}
            className={cn(
                "w-16 h-auto p-0 border-none bg-transparent text-sm text-right focus-visible:ring-0 focus-visible:ring-offset-0 focus:bg-muted/50 rounded-sm",
                className
            )}
        />
    )
}

export function EngineEditor({ engineSuppliers, teams, onEngineRatingChange, onAddEngine, onDeleteEngine }: EngineEditorProps) {
  const [isAddEngineOpen, setIsAddEngineOpen] = useState(false);
  const [newEngineName, setNewEngineName] = useState('');
  const [newEngineRating, setNewEngineRating] = useState(5.0);

  const handleRatingChange = (supplierId: number, value: string) => {
    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
      onEngineRatingChange(supplierId, Math.max(1, Math.min(10, numValue)));
    }
  };

  const handleAddEngine = () => {
    if (newEngineName.trim()) {
        onAddEngine({
            name: newEngineName.trim(),
            rating: newEngineRating
        });
        setIsAddEngineOpen(false);
        setNewEngineName('');
        setNewEngineRating(5.0);
    }
  }
  
  return (
    <div className='space-y-6'>
       <div className="flex justify-end gap-2">
            <Dialog open={isAddEngineOpen} onOpenChange={setIsAddEngineOpen}>
                <DialogTrigger asChild>
                    <Button>
                        <PlusCircle className="mr-2" /> Add Custom Powertrain
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                    <DialogTitle>Add a New Powertrain</DialogTitle>
                    <DialogDescription>
                        Enter the details for the new engine supplier.
                    </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="name" className="text-right">Name</Label>
                            <Input id="name" value={newEngineName} onChange={(e) => setNewEngineName(e.target.value)} className="col-span-3"/>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="rating" className="text-right">Rating</Label>
                                <div className="col-span-3 flex items-center gap-2">
                                    <Slider
                                    id="rating"
                                    min={1} max={10} step={0.1}
                                    value={[newEngineRating]}
                                    onValueChange={(value) => setNewEngineRating(value[0])}
                                    />
                                    <span className='text-sm font-medium w-12 text-center'>{newEngineRating.toFixed(1)}</span>
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                    <Button onClick={handleAddEngine}>Add Powertrain</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        {engineSuppliers.sort((a,b) => b.rating - a.rating).map((supplier) => {
            const userTeams = teams.filter(t => t.engineSupplierId === supplier.id);
            return (
            <Card key={supplier.id} className="bg-card/80 border-border/60 group/card">
                <CardHeader>
                  <div className='flex justify-between items-start'>
                      <CardTitle className="flex items-center gap-3">
                          <Zap className="text-yellow-400" />
                          <span>{supplier.name}</span>
                      </CardTitle>
                      <AlertDialog>
                          <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className='h-7 w-7 opacity-0 group-hover/card:opacity-100 transition-opacity'>
                                  <X className='text-destructive/80' />
                              </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                              <AlertDialogHeader>
                              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently remove the <strong>{supplier.name}</strong> powertrain. This action cannot be undone.
                              </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => onDeleteEngine(supplier.id)} className={cn(buttonVariants({variant: 'destructive'}))}>
                                  Delete Powertrain
                              </AlertDialogAction>
                              </AlertDialogFooter>
                          </AlertDialogContent>
                      </AlertDialog>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className='flex items-center justify-between mb-4'>
                    <h4 className="text-sm font-medium text-muted-foreground">Rating:</h4>
                    <Badge variant="outline" className="text-base">
                      <EditableCell 
                              value={supplier.rating}
                              onCommit={(value) => handleRatingChange(supplier.id, value)}
                              className="font-bold text-base"
                          />
                    </Badge>
                  </div>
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
    </div>
  );
}

    
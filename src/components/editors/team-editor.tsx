
'use client';

import type { Team, EngineSupplier } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Trophy, Zap, Car, FileText, PlusCircle, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { Button, buttonVariants } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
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
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { cn } from '@/lib/utils';

interface TeamEditorProps {
  teams: Team[];
  engineSuppliers: EngineSupplier[];
  onTeamRatingChange: (teamId: number, newRating: number) => void;
  onTeamPrestigeChange: (teamId: number, newPrestige: number) => void;
  onAddTeam: (teamData: Omit<Team, 'id' | 'engineContractRemaining'>) => void;
  onDeleteTeam: (teamId: number) => void;
  isPrestigeEnabled: boolean;
  isEngineSupplierEnabled: boolean;
  isContractsEnabled: boolean;
}

export function TeamEditor({ 
    teams, 
    engineSuppliers, 
    onTeamRatingChange, 
    onTeamPrestigeChange, 
    onAddTeam,
    onDeleteTeam,
    isPrestigeEnabled,
    isEngineSupplierEnabled,
    isContractsEnabled,
}: TeamEditorProps) {

  const [isAddTeamOpen, setIsAddTeamOpen] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamColor, setNewTeamColor] = useState('#ffffff');
  const [newTeamRating, setNewTeamRating] = useState(5.0);
  const [newTeamPrestige, setNewTeamPrestige] = useState(5.0);
  const [newTeamEngineId, setNewTeamEngineId] = useState<number | undefined>(undefined);
  
  const handleAddTeam = () => {
    if (newTeamName.trim() && newTeamEngineId !== undefined) {
        onAddTeam({
            name: newTeamName,
            color: newTeamColor,
            performanceRating: newTeamRating,
            prestige: newTeamPrestige,
            engineSupplierId: newTeamEngineId,
        });
        setIsAddTeamOpen(false);
        setNewTeamName('');
        setNewTeamColor('#ffffff');
        setNewTeamRating(5.0);
        setNewTeamPrestige(5.0);
        setNewTeamEngineId(undefined);
    }
  }

  const OverallPerformanceDisplay = ({ team }: { team: Team }) => {
    const engine = engineSuppliers.find(e => e.id === team.engineSupplierId);
    if (!isEngineSupplierEnabled || !engine) return null;

    const overallRating = (team.performanceRating + engine.rating) / 2;

    return (
        <div className='mt-4 pt-4 border-t border-border/50'>
            <div className="flex justify-between items-center text-md sm:text-lg">
                <Label className='flex items-center gap-1.5 font-bold'>
                    <Car size={16} className="text-primary"/>
                    Overall Rating
                </Label>
                <Badge className="text-sm sm:text-base">{overallRating.toFixed(2)}</Badge>
            </div>
        </div>
    )
  }
  
  const PerformanceRatingDisplay = ({ team }: { team: Team }) => {
    const [localRating, setLocalRating] = useState(team.performanceRating);
    const engine = engineSuppliers.find(e => e.id === team.engineSupplierId);
    
    useEffect(() => {
        setLocalRating(team.performanceRating);
    }, [team.performanceRating]);

    return (
        <div className="space-y-3">
            <Label htmlFor={`team-${team.id}-rating`} className='flex items-center gap-1.5'>
                Chassis Rating: {localRating.toFixed(1)}
            </Label>
            <Slider
                id={`team-${team.id}-rating`}
                min={1}
                max={10}
                step={0.1}
                value={[localRating]}
                onValueChange={(value) => setLocalRating(value[0])}
                onValueCommit={(value) => onTeamRatingChange(team.id, value[0])}
            />
             {isEngineSupplierEnabled && engine && (
                <div className='text-xs text-muted-foreground flex items-center justify-between'>
                    <span className='flex items-center gap-1.5'>
                        <Zap size={12} className='text-yellow-400' />
                        Engine ({engine.name}): {engine.rating.toFixed(1)}
                    </span>
                    {isContractsEnabled && (
                        <span className='flex items-center gap-1'>
                            <FileText size={12} className='text-rose-400/70'/>
                            Contract: {team.engineContractRemaining} yr(s)
                        </span>
                    )}
                </div>
            )}
        </div>
    )
  }


  return (
    <div className='space-y-6'>
        <div className="flex justify-end gap-2">
            <Dialog open={isAddTeamOpen} onOpenChange={setIsAddTeamOpen}>
                <DialogTrigger asChild>
                    <Button>
                        <PlusCircle className="mr-2" /> Add Custom Team
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                    <DialogTitle>Add a New Team</DialogTitle>
                    <DialogDescription>
                        Enter the details for the new team.
                    </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="name" className="text-right">Name</Label>
                            <Input id="name" value={newTeamName} onChange={(e) => setNewTeamName(e.target.value)} className="col-span-3"/>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="color" className="text-right">Color</Label>
                            <Input id="color" type="color" value={newTeamColor} onChange={(e) => setNewTeamColor(e.target.value)} className="col-span-3"/>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="engine" className="text-right">Engine</Label>
                            <Select value={newTeamEngineId?.toString()} onValueChange={(val) => setNewTeamEngineId(parseInt(val))}>
                                <SelectTrigger className="col-span-3">
                                    <SelectValue placeholder="Select an engine supplier" />
                                </SelectTrigger>
                                <SelectContent>
                                    {engineSuppliers.map(engine => (
                                        <SelectItem key={engine.id} value={engine.id.toString()}>{engine.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                         <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="rating" className="text-right">Chassis</Label>
                                <div className="col-span-3 flex items-center gap-2">
                                    <Slider
                                    id="rating"
                                    min={1} max={10} step={0.1}
                                    value={[newTeamRating]}
                                    onValueChange={(value) => setNewTeamRating(value[0])}
                                    />
                                    <span className='text-sm font-medium w-12 text-center'>{newTeamRating.toFixed(1)}</span>
                            </div>
                        </div>
                         <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="prestige" className="text-right">Prestige</Label>
                                <div className="col-span-3 flex items-center gap-2">
                                    <Slider
                                    id="prestige"
                                    min={1} max={10} step={0.1}
                                    value={[newTeamPrestige]}
                                    onValueChange={(value) => setNewTeamPrestige(value[0])}
                                    />
                                    <span className='text-sm font-medium w-12 text-center'>{newTeamPrestige.toFixed(1)}</span>
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                    <Button onClick={handleAddTeam} disabled={!newTeamName.trim() || newTeamEngineId === undefined}>Add Team</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        {teams.map((team) => (
            <Card key={team.id} className="bg-card/80 border-border/60 group/card">
            <CardHeader>
                <div className='flex justify-between items-start'>
                    <CardTitle className="flex items-center gap-3">
                        <div
                            className="w-4 h-4 rounded-full"
                            style={{ backgroundColor: team.color }}
                        />
                        <span>{team.name}</span>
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
                                This will permanently remove <strong>{team.name}</strong> from the grid and make its drivers free agents.
                            </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => onDeleteTeam(team.id)} className={cn(buttonVariants({variant: 'destructive'}))}>
                                Delete Team
                            </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
                 {isPrestigeEnabled && (
                    <div className="flex items-center gap-1.5 text-sm font-medium text-amber-400 mt-2">
                        <Trophy size={14} />
                        <span>{team.prestige.toFixed(1)}</span>
                    </div>
                )}
            </CardHeader>
            <CardContent className="space-y-4">
                <PerformanceRatingDisplay team={team} />
                <OverallPerformanceDisplay team={team} />
            </CardContent>
            </Card>
        ))}
        </div>
    </div>
  );
}

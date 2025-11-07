

'use client';

import type { Driver, DriverAffiliation, Team } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '../ui/button';
import { UserPlus, Users, FileUp, FileText, UserCircle, X, Link as LinkIcon } from 'lucide-react';
import { Separator } from '../ui/separator';
import { useState, useEffect, useRef, useMemo, forwardRef, useImperativeHandle } from 'react';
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
import { cn } from '@/lib/utils';


interface DriverEditorProps {
  drivers: Driver[];
  teams: Team[];
  onDriverRatingChange: (driverId: number, newRating: number) => void;
  onDriverTeamChange: (driverId: number, newTeamId: number | null) => void;
  onDriverAffiliationChange: (driverId: number, affiliation: DriverAffiliation) => void;
  onAddDriver: (name: string, age: number, rating: number) => void;
  onBulkAddDrivers: (drivers: Omit<Driver, 'id' | 'teamId' | 'contractDuration' | 'seasonsRemaining' | 'affiliation'>[]) => void;
  onDeleteDriver: (driverId: number) => void;
  isContractsEnabled: boolean;
  isCareerModeEnabled: boolean;
  onSetPlayer: (driverId: number) => void;
  isAffiliateDriverSystemEnabled: boolean;
}

export interface DriverEditorHandles {
  triggerImport: () => void;
}

const AFFILIATIONS: Exclude<DriverAffiliation, null>[] = ['Ferrari', 'Mercedes', 'Red Bull', 'McLaren', 'Alpine'];


export const DriverEditor = forwardRef<DriverEditorHandles, DriverEditorProps>(({ 
    drivers, 
    teams, 
    onDriverRatingChange, 
    onDriverTeamChange, 
    onDriverAffiliationChange,
    onAddDriver, 
    onBulkAddDrivers,
    onDeleteDriver,
    isContractsEnabled,
    isCareerModeEnabled,
    onSetPlayer,
    isAffiliateDriverSystemEnabled
}, ref) => {
    const [newDriverName, setNewDriverName] = useState('');
    const [newDriverAge, setNewDriverAge] = useState(20);
    const [newDriverRating, setNewDriverRating] = useState(5);
    const [isAddDriverOpen, setIsAddDriverOpen] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useImperativeHandle(ref, () => ({
        triggerImport() {
            fileInputRef.current?.click();
        }
    }));

    const affiliationCounts = useMemo(() => {
        const counts: { [key in Exclude<DriverAffiliation, null>]?: number } = {};
        AFFILIATIONS.forEach(aff => counts[aff] = 0);
        drivers.forEach(d => {
            if (d.affiliation && counts[d.affiliation] !== undefined) {
                counts[d.affiliation]!++;
            }
        });
        return counts;
    }, [drivers]);

    const getTeamById = (teamId: number | null) => teamId ? teams.find(t => t.id === teamId) : null;
    
    const handleAddDriver = () => {
        if (newDriverName.trim()) {
            onAddDriver(newDriverName.trim(), newDriverAge, newDriverRating);
            setNewDriverName('');
            setNewDriverAge(20);
            setNewDriverRating(5);
            setIsAddDriverOpen(false);
        }
    };
    
    const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const text = e.target?.result as string;
            const newDrivers: Omit<Driver, 'id' | 'teamId' | 'contractDuration' | 'seasonsRemaining' | 'affiliation'>[] = [];
            const lines = text.split(/\r?\n/);
            lines.forEach(line => {
                const parts = line.split(',');
                if (parts.length === 3) {
                    const name = parts[0].trim();
                    const age = parseInt(parts[1].trim(), 10);
                    const rating = parseFloat(parts[2].trim());

                    if (name && !isNaN(age) && !isNaN(rating)) {
                        newDrivers.push({ name, age, rating: Math.max(1, Math.min(10, rating)), affiliation: null });
                    }
                }
            });
            if (newDrivers.length > 0) {
                onBulkAddDrivers(newDrivers);
            }
        };
        reader.readAsText(file);
    };

    const driversOnGrid = useMemo(() => {
        return drivers.filter(d => d.teamId !== null).sort((a,b) => a.teamId! - b.teamId!);
    }, [drivers]);

    const freeAgents = useMemo(() => {
        return drivers.filter(d => d.teamId === null).sort((a,b) => b.rating - a.rating);
    }, [drivers]);


    const DriverCard = ({ driver }: { driver: Driver }) => {
        const team = getTeamById(driver.teamId);
        const [localRating, setLocalRating] = useState(driver.rating);

        useEffect(() => {
            setLocalRating(driver.rating);
        }, [driver.rating]);

        return (
             <Card key={driver.id} className={cn("bg-card/80 border-border/60 flex flex-col group/card", driver.isPlayer && "border-blue-400 ring-2 ring-blue-400")}>
                <CardHeader className="p-3 sm:p-4">
                <div className='flex justify-between items-start'>
                    <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                    {team ? (
                    <div
                        className="w-1.5 h-5 sm:w-2 sm:h-6 rounded-sm"
                        style={{ backgroundColor: team?.color ?? '#ffffff' }}
                    />
                    ) : <div className='w-1.5 h-5 sm:w-2 sm:h-6 rounded-sm bg-muted'/> }
                    <span className="flex-grow">{driver.name}</span>
                    </CardTitle>
                    <div className='flex items-center gap-1'>
                        {isCareerModeEnabled && (
                            <Button variant={driver.isPlayer ? "secondary" : "ghost"} size="icon" className="h-6 w-6 sm:h-7 sm:w-7" onClick={() => onSetPlayer(driver.id)}>
                                <UserCircle className={cn("h-4 w-4 sm:h-5 sm:w-5", driver.isPlayer ? "text-blue-400" : "text-muted-foreground")} />
                            </Button>
                        )}
                        {!team && <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Free Agent</Badge>}
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className='h-6 w-6 sm:h-7 sm:w-7 opacity-0 group-hover/card:opacity-100 transition-opacity'>
                                    <X className='text-destructive/80 h-4 w-4 sm:h-5 sm:w-5' />
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This will permanently remove <strong>{driver.name}</strong> from the simulation.
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => onDeleteDriver(driver.id)} className={cn(buttonVariants({variant: 'destructive'}))}>
                                    Delete Driver
                                </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </div>
                <CardDescription className='space-y-1.5'>
                    <Select 
                        value={team?.id.toString() ?? 'free-agent'} 
                        onValueChange={(value) => {
                            const newTeamId = value === 'free-agent' ? null : parseInt(value);
                            onDriverTeamChange(driver.id, newTeamId);
                        }}
                    >
                        <SelectTrigger className="w-full h-7 mt-2 text-xs">
                            <SelectValue placeholder="Select team" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="free-agent">
                                <div className="flex items-center gap-2">
                                    <span>Free Agent</span>
                                </div>
                            </SelectItem>
                            {teams.map((t) => (
                            <SelectItem key={t.id} value={t.id.toString()}>
                                <div className="flex items-center gap-2">
                                <div className="w-2 h-4 rounded-sm" style={{ backgroundColor: t.color }} />
                                <span>{t.name}</span>
                                </div>
                            </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {!team && isAffiliateDriverSystemEnabled && (
                        <Select
                            value={driver.affiliation ?? 'none'}
                            onValueChange={(value) => {
                                onDriverAffiliationChange(driver.id, value === 'none' ? null : value as DriverAffiliation);
                            }}
                        >
                            <SelectTrigger className="w-full h-7 text-xs">
                                <SelectValue placeholder="Select affiliation" />
                            </SelectTrigger>
                            <SelectContent>
                                 <SelectItem value="none">
                                    <div className="flex items-center gap-2">
                                        <LinkIcon size={12} />
                                        <span>No Affiliation</span>
                                    </div>
                                </SelectItem>
                                {AFFILIATIONS.map(aff => {
                                    const isFull = (affiliationCounts[aff] ?? 0) >= 2;
                                    const isAffiliatedToThis = driver.affiliation === aff;
                                    return (
                                        <SelectItem key={aff} value={aff} disabled={isFull && !isAffiliatedToThis}>
                                            <div className="flex items-center justify-between w-full">
                                                <span>{aff} Program</span>
                                                {(isFull && !isAffiliatedToThis) && <Badge variant="secondary" className="ml-2">Full</Badge>}
                                            </div>
                                        </SelectItem>
                                    )
                                })}
                            </SelectContent>
                        </Select>
                    )}
                </CardDescription>
                </CardHeader>
                <CardContent className="flex-grow flex flex-col justify-end p-3 sm:p-4 pt-0">
                <div className="space-y-3">
                    <div className="flex justify-between items-center text-[10px] sm:text-xs text-muted-foreground mt-2">
                        <span>Age: {driver.age}</span>
                        {isContractsEnabled && driver.teamId && (
                           <span className='flex items-center gap-1'>
                                <FileText size={10} className='text-rose-400' />
                                Contract: {driver.seasonsRemaining} yr(s)
                           </span>
                        )}
                    </div>
                    <Separator/>
                    <div className="flex justify-between items-center">
                      <Label htmlFor={`driver-${driver.id}-rating`} className="text-xs sm:text-sm">Skill: {localRating.toFixed(1)}</Label>
                    </div>
                    <Slider
                    id={`driver-${driver.id}-rating`}
                    min={1}
                    max={10}
                    step={0.1}
                    value={[localRating]}
                    onValueChange={(value) => setLocalRating(value[0])}
                    onValueCommit={(value) => onDriverRatingChange(driver.id, value[0])}
                    />
                </div>
                </CardContent>
            </Card>
        );
    };

    return (
        <div className="space-y-6">
             <div className="flex justify-end gap-2">
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileImport}
                    accept=".txt,.csv"
                    className="hidden"
                />
                <Button onClick={() => fileInputRef.current?.click()} variant="outline">
                    <FileUp className="mr-2" /> Import Drivers
                </Button>
                <Dialog open={isAddDriverOpen} onOpenChange={setIsAddDriverOpen}>
                    <DialogTrigger asChild>
                        <Button>
                            <UserPlus className="mr-2" /> Add Custom Driver
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                        <DialogTitle>Add a New Driver</DialogTitle>
                        <DialogDescription>
                            Enter the details for your custom driver. They will be added to the free agent pool.
                        </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                             
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="name" className="text-right">Name</Label>
                                <Input id="name" value={newDriverName} onChange={(e) => setNewDriverName(e.target.value)} className="col-span-3"/>
                            </div>
                             <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="age" className="text-right">Age</Label>
                                <Input id="age" type="number" value={newDriverAge} onChange={(e) => setNewDriverAge(parseInt(e.target.value, 10))} className="col-span-3"/>
                            </div>
                             <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="rating" className="text-right">Rating</Label>
                                 <div className="col-span-3 flex items-center gap-2">
                                     <Slider
                                        id="rating"
                                        min={1} max={10} step={0.1}
                                        value={[newDriverRating]}
                                        onValueChange={(value) => setNewDriverRating(value[0])}
                                     />
                                     <span className='text-sm font-medium w-12 text-center'>{newDriverRating.toFixed(1)}</span>
                                </div>
                            </div>
                        </div>
                        <DialogFooter>
                        <Button onClick={handleAddDriver}>Add Driver</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4 md:gap-6">
                {driversOnGrid.map((driver) => (
                   <DriverCard key={driver.id} driver={driver} />
                ))}
            </div>

            {freeAgents.length > 0 && (
                <div>
                    <Separator className="my-6" />
                    <h3 className="text-lg font-medium text-muted-foreground mb-4 flex items-center gap-2">
                        <Users size={18} />
                        Free Agent Pool
                    </h3>
                     <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4 md:gap-6">
                        {freeAgents.map((driver) => (
                            <DriverCard key={driver.id} driver={driver} />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
});

DriverEditor.displayName = 'DriverEditor';

    
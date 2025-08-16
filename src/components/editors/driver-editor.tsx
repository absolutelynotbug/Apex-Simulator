'use client';

import type { Driver, Team } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '../ui/button';
import { UserPlus, Users } from 'lucide-react';
import { Separator } from '../ui/separator';
import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from '../ui/input';


interface DriverEditorProps {
  drivers: Driver[];
  teams: Team[];
  onDriverRatingChange: (driverId: number, newRating: number) => void;
  onDriverTeamChange: (driverId: number, newTeamId: number | null) => void;
  onAddDriver: (name: string) => void;
}

export function DriverEditor({ drivers, teams, onDriverRatingChange, onDriverTeamChange, onAddDriver }: DriverEditorProps) {
    const [newDriverName, setNewDriverName] = useState('');
    const [isAddDriverOpen, setIsAddDriverOpen] = useState(false);

    const getTeamById = (teamId: number | null) => teamId ? teams.find(t => t.id === teamId) : null;
    
    const handleAddDriver = () => {
        if (newDriverName.trim()) {
            onAddDriver(newDriverName.trim());
            setNewDriverName('');
            setIsAddDriverOpen(false);
        }
    };

    const driversOnGrid = drivers.filter(d => d.teamId !== null);
    const freeAgents = drivers.filter(d => d.teamId === null);

    const DriverCard = ({ driver }: { driver: Driver }) => {
        const team = getTeamById(driver.teamId);
        const [localRating, setLocalRating] = useState(driver.rating);

        useEffect(() => {
            setLocalRating(driver.rating);
        }, [driver.rating]);

        return (
             <Card key={driver.id} className="bg-card/80 border-border/60 flex flex-col">
                <CardHeader>
                <CardTitle className="flex items-center gap-3">
                {team ? (
                  <div
                    className="w-2 h-6 rounded-sm"
                    style={{ backgroundColor: team?.color ?? '#ffffff' }}
                  />
                ) : <div className='w-2 h-6 rounded-sm bg-muted'/> }
                  <span className="flex-grow">{driver.name}</span>
                  {!team && <Badge variant="secondary">Free Agent</Badge>}
                </CardTitle>
                <CardDescription>
                    <Select 
                        value={team?.id.toString() ?? 'free-agent'} 
                        onValueChange={(value) => {
                            const newTeamId = value === 'free-agent' ? null : parseInt(value);
                            onDriverTeamChange(driver.id, newTeamId);
                        }}
                    >
                        <SelectTrigger className="w-full h-8 mt-2 text-sm">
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
                </CardDescription>
                </CardHeader>
                <CardContent className="flex-grow flex flex-col justify-end">
                <div className="space-y-3">
                    <Label htmlFor={`driver-${driver.id}-rating`}>Skill Rating: {localRating.toFixed(1)}</Label>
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
             <Dialog open={isAddDriverOpen} onOpenChange={setIsAddDriverOpen}>
                <DialogTrigger asChild>
                    <div className="flex justify-end">
                        <Button>
                            <UserPlus className="mr-2" /> Add Custom Driver
                        </Button>
                    </div>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                    <DialogTitle>Add a New Driver</DialogTitle>
                    <DialogDescription>
                        Enter the name for your custom driver. They will be added to the free agent pool with a default rating.
                    </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="name" className="text-right">
                            Name
                            </Label>
                            <Input
                            id="name"
                            value={newDriverName}
                            onChange={(e) => setNewDriverName(e.target.value)}
                            className="col-span-3"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                    <Button onClick={handleAddDriver}>Add Driver</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {driversOnGrid.sort((a,b) => a.teamId! - b.teamId!).map((driver) => (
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
                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {freeAgents.sort((a,b) => b.rating - a.rating).map((driver) => (
                            <DriverCard key={driver.id} driver={driver} />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
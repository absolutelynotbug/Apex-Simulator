'use client';

import type { Driver, Team } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface DriverEditorProps {
  drivers: Driver[];
  teams: Team[];
  onDriverRatingChange: (driverId: number, newRating: number) => void;
  onDriverTeamChange: (driverId: number, newTeamId: number) => void;
}

export function DriverEditor({ drivers, teams, onDriverRatingChange, onDriverTeamChange }: DriverEditorProps) {
    const getTeamById = (teamId: number) => teams.find(t => t.id === teamId);

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {drivers.map((driver) => {
            const team = getTeamById(driver.teamId);
            return (
            <Card key={driver.id} className="bg-card/80 border-border/60 flex flex-col">
                <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <div
                    className="w-2 h-6 rounded-sm"
                    style={{ backgroundColor: team?.color ?? '#ffffff' }}
                  />
                  <span>{driver.name}</span>
                </CardTitle>
                 <CardDescription>
                     <Select value={team?.id.toString()} onValueChange={(value) => onDriverTeamChange(driver.id, parseInt(value))}>
                        <SelectTrigger className="w-full h-8 mt-2 text-sm">
                            <SelectValue placeholder="Select team" />
                        </SelectTrigger>
                        <SelectContent>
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
                    <Label htmlFor={`driver-${driver.id}-rating`}>Skill Rating: {driver.rating.toFixed(1)}</Label>
                    <Slider
                    id={`driver-${driver.id}-rating`}
                    min={1}
                    max={10}
                    step={0.1}
                    value={[driver.rating]}
                    onValueChange={(value) => onDriverRatingchange(driver.id, value[0])}
                    />
                </div>
                </CardContent>
            </Card>
            );
        })}
        </div>
    );
}

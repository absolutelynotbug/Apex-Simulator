'use client';

import type { Driver, Team } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';

interface DriverEditorProps {
  drivers: Driver[];
  teams: Team[];
  onDriverRatingChange: (driverId: number, newRating: number) => void;
}

export function DriverEditor({ drivers, teams, onDriverRatingChange }: DriverEditorProps) {
    const getTeamById = (teamId: number) => teams.find(t => t.id === teamId);

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {drivers.map((driver) => {
            const team = getTeamById(driver.teamId);
            return (
            <Card key={driver.id} className="bg-card/80 border-border/60">
                <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <div
                    className="w-2 h-6 rounded-sm"
                    style={{ backgroundColor: team?.color ?? '#ffffff' }}
                  />
                  <span>{driver.name}</span>
                </CardTitle>
                <CardDescription>{team?.name}</CardDescription>
                </CardHeader>
                <CardContent>
                <div className="space-y-3">
                    <Label htmlFor={`driver-${driver.id}-rating`}>Skill Rating: {driver.rating.toFixed(1)}</Label>
                    <Slider
                    id={`driver-${driver.id}-rating`}
                    min={1}
                    max={10}
                    step={0.1}
                    value={[driver.rating]}
                    onValueChange={(value) => onDriverRatingChange(driver.id, value[0])}
                    />
                </div>
                </CardContent>
            </Card>
            );
        })}
        </div>
    );
}

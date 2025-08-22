'use client';

import type { Team } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';

interface TeamEditorProps {
  teams: Team[];
  onTeamRatingChange: (teamId: number, newRating: number) => void;
  onTeamPrestigeChange: (teamId: number, newPrestige: number) => void;
}

export function TeamEditor({ teams, onTeamRatingChange, onTeamPrestigeChange }: TeamEditorProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {teams.map((team) => (
        <Card key={team.id} className="bg-card/80 border-border/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: team.color }}
              />
              <span>{team.name}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <Label htmlFor={`team-${team.id}-rating`}>Performance Rating: {team.performanceRating.toFixed(1)}</Label>
              <Slider
                id={`team-${team.id}-rating`}
                min={1}
                max={10}
                step={0.1}
                value={[team.performanceRating]}
                onValueChange={(value) => onTeamRatingChange(team.id, value[0])}
              />
            </div>
             <div className="space-y-3">
              <Label htmlFor={`team-${team.id}-prestige`}>Prestige: {team.prestige.toFixed(1)}</Label>
              <Slider
                id={`team-${team.id}-prestige`}
                min={1}
                max={10}
                step={0.1}
                value={[team.prestige]}
                onValueChange={(value) => onTeamPrestigeChange(team.id, value[0])}
              />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

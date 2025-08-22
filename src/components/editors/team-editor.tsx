'use client';

import type { Team } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Trophy } from 'lucide-react';
import { useState, useEffect } from 'react';

interface TeamEditorProps {
  teams: Team[];
  onTeamRatingChange: (teamId: number, newRating: number) => void;
  onTeamPrestigeChange: (teamId: number, newPrestige: number) => void;
  isPrestigeEnabled: boolean;
}

export function TeamEditor({ teams, onTeamRatingChange, onTeamPrestigeChange, isPrestigeEnabled }: TeamEditorProps) {
  
  const PrestigeDisplay = ({ team }: { team: Team }) => {
    const [localPrestige, setLocalPrestige] = useState(team.prestige);

    useEffect(() => {
        setLocalPrestige(team.prestige);
    }, [team.prestige]);

    if (!isPrestigeEnabled) return null;

    return (
       <div className="space-y-3">
          <div className="flex justify-between items-center">
            <Label htmlFor={`team-${team.id}-prestige`} className="flex items-center gap-1.5">
                <Trophy size={14} className="text-amber-400"/>
                Prestige: {localPrestige.toFixed(1)}
            </Label>
          </div>
          <Slider
            id={`team-${team.id}-prestige`}
            min={1}
            max={10}
            step={0.1}
            value={[localPrestige]}
            onValueChange={(value) => setLocalPrestige(value[0])}
            onValueCommit={(value) => onTeamPrestigeChange(team.id, value[0])}
          />
        </div>
    )
  }

  const PerformanceRatingDisplay = ({ team }: { team: Team }) => {
    const [localRating, setLocalRating] = useState(team.performanceRating);
    
    useEffect(() => {
        setLocalRating(team.performanceRating);
    }, [team.performanceRating]);

    return (
        <div className="space-y-3">
            <Label htmlFor={`team-${team.id}-rating`}>Performance Rating: {localRating.toFixed(1)}</Label>
            <Slider
            id={`team-${team.id}-rating`}
            min={1}
            max={10}
            step={0.1}
            value={[localRating]}
            onValueChange={(value) => setLocalRating(value[0])}
            onValueCommit={(value) => onTeamRatingChange(team.id, value[0])}
            />
        </div>
    )
  }


  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {teams.map((team) => (
        <Card key={team.id} className="bg-card/80 border-border/60">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className='flex items-center gap-3'>
                <div
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: team.color }}
                />
                <span>{team.name}</span>
              </div>
              {isPrestigeEnabled && (
                <div className="flex items-center gap-1.5 text-sm font-medium text-amber-400">
                    <Trophy size={14} />
                    <span>{team.prestige.toFixed(1)}</span>
                </div>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <PerformanceRatingDisplay team={team} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

import type { DriverStanding, Team } from '@/lib/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Trophy } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from './ui/button';
import { ChevronDown, ArrowUpDown } from 'lucide-react';
import { Input } from './ui/input';

interface DriverStandingsTableProps {
  standings: DriverStanding[];
  teams: Team[];
  onDriverTeamChange: (driverId: number, newTeamId: number | null) => void;
  onStandingsChange: (newStandings: DriverStanding[], reSort?: boolean) => void;
}

export function DriverStandingsTable({ standings, teams, onDriverTeamChange, onStandingsChange }: DriverStandingsTableProps) {
  
  const handlePositionSwap = (index1: number, index2: number) => {
    if (index1 < 0 || index1 >= standings.length || index2 < 0 || index2 >= standings.length) {
      return; // Invalid indices
    }
    const newStandings = [...standings];
    const temp = newStandings[index1];
    newStandings[index1] = newStandings[index2];
    newStandings[index2] = temp;
    
    // Update positions
    const finalStandings = newStandings.map((s, i) => ({ ...s, position: i + 1 }));
    onStandingsChange(finalStandings);
  };
  
  const handleStatChange = (driverId: number, field: keyof DriverStanding, value: string) => {
     const numValue = parseInt(value, 10);
     if (isNaN(numValue)) return;
     
     const newStandings = standings.map(s => 
        s.driverId === driverId ? { ...s, [field]: numValue } : s
     );
     onStandingsChange(newStandings, field === 'points');
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className='flex items-center gap-2'>
            <Trophy className="text-primary" />
            Driver Standings
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px] text-center">Pos</TableHead>
              <TableHead>Driver</TableHead>
              <TableHead>Team</TableHead>
              <TableHead className="text-center">Wins</TableHead>
              <TableHead className="text-center">Podiums</TableHead>
              <TableHead className="text-center">DNFs</TableHead>
              <TableHead className="text-right">Points</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {standings.map((s, index) => {
              const currentTeam = teams.find(t => t.name === s.teamName);
              return (
                <TableRow key={s.driverId}>
                  <TableCell className="font-bold text-center text-lg flex items-center justify-center gap-2">
                    {s.position}
                    <div className="flex flex-col opacity-25 hover:opacity-100 transition-opacity">
                      <button onClick={() => handlePositionSwap(index, index - 1)} disabled={index === 0} className='disabled:opacity-25'><ArrowUpDown size={12} className='-rotate-90' /></button>
                      <button onClick={() => handlePositionSwap(index, index + 1)} disabled={index === standings.length - 1} className='disabled:opacity-25'><ArrowUpDown size={12} className='rotate-90'/></button>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">{s.driverName}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 -ml-4">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-4 rounded-sm" style={{ backgroundColor: s.teamColor }} />
                            <span className="text-muted-foreground">{s.teamName}</span>
                            <ChevronDown className="h-4 w-4 text-muted-foreground/50" />
                          </div>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                         <DropdownMenuItem onSelect={() => onDriverTeamChange(s.driverId, null)}>
                            Free Agent
                         </DropdownMenuItem>
                        {teams.map((team) => (
                          <DropdownMenuItem
                            key={team.id}
                            disabled={team.id === currentTeam?.id}
                            onSelect={() => onDriverTeamChange(s.driverId, team.id)}
                          >
                            <div className="flex items-center gap-2">
                               <div className="w-2 h-4 rounded-sm" style={{ backgroundColor: team.color }} />
                               <span>{team.name}</span>
                            </div>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                  <TableCell className="text-center">
                    <Input
                        type="number"
                        defaultValue={s.wins}
                        onBlur={(e) => handleStatChange(s.driverId, 'wins', e.target.value)}
                        className="w-16 h-8 text-center mx-auto"
                    />
                  </TableCell>
                  <TableCell className="text-center">
                     <Input
                        type="number"
                        defaultValue={s.podiums}
                        onBlur={(e) => handleStatChange(s.driverId, 'podiums', e.target.value)}
                        className="w-16 h-8 text-center mx-auto"
                    />
                  </TableCell>
                  <TableCell className="text-center">
                     <Input
                        type="number"
                        defaultValue={s.dnfs}
                        onBlur={(e) => handleStatChange(s.driverId, 'dnfs', e.target.value)}
                        className="w-16 h-8 text-center mx-auto"
                    />
                  </TableCell>
                  <TableCell className="text-right font-bold text-lg">
                     <Input
                        type="number"
                        defaultValue={s.points}
                        onBlur={(e) => handleStatChange(s.driverId, 'points', e.target.value)}
                        className="w-20 h-8 text-right font-bold"
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}


import type { DriverStanding, Team, Driver } from '@/lib/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Trophy, UserCircle } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from './ui/button';
import { ChevronDown, ArrowUpDown } from 'lucide-react';
import { Input } from './ui/input';
import { cn } from '@/lib/utils';

interface DriverStandingsTableProps {
  standings: DriverStanding[];
  teams: Team[];
  drivers: Driver[];
  onDriverTeamChange: (driverId: number, newTeamId: number | null) => void;
  onStandingsChange: (newStandings: DriverStanding[], reSort?: boolean) => void;
}

export function DriverStandingsTable({ standings, teams, drivers, onDriverTeamChange, onStandingsChange }: DriverStandingsTableProps) {
  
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
  
  const EditableCell = ({ value, onCommit, className }: { value: number, onCommit: (newValue: string) => void, className?: string }) => {
    return (
        <Input
            type="number"
            defaultValue={value}
            onBlur={(e) => onCommit(e.target.value)}
            className={cn(
                "w-16 h-auto p-0 border-none bg-transparent text-sm text-center focus-visible:ring-0 focus-visible:ring-offset-0 focus:bg-muted/50 rounded-sm",
                className
            )}
        />
    )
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
              <TableHead className="text-center hidden sm:table-cell">Podiums</TableHead>
              <TableHead className="text-center hidden sm:table-cell">DNFs</TableHead>
              <TableHead className="text-right">Points</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {standings.map((s, index) => {
              const currentTeam = teams.find(t => t.name === s.teamName);
              const driver = drivers.find(d => d.id === s.driverId);
              return (
                <TableRow key={s.driverId}>
                  <TableCell className="font-bold text-center text-base sm:text-lg flex items-center justify-center gap-1 sm:gap-2">
                    {s.position}
                    <div className="flex flex-col opacity-25 hover:opacity-100 transition-opacity">
                      <button onClick={() => handlePositionSwap(index, index - 1)} disabled={index === 0} className='disabled:opacity-25'><ArrowUpDown size={12} className='-rotate-90' /></button>
                      <button onClick={() => handlePositionSwap(index, index + 1)} disabled={index === standings.length - 1} className='disabled:opacity-25'><ArrowUpDown size={12} className='rotate-90'/></button>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium flex items-center gap-2 text-sm sm:text-base">
                    {driver?.isPlayer && <UserCircle size={16} className="text-blue-400" />}
                    {s.driverName}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 -ml-2 sm:-ml-4 px-2">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-4 rounded-sm" style={{ backgroundColor: s.teamColor }} />
                            <span className="text-muted-foreground text-xs sm:text-sm">{s.teamName}</span>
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
                    <EditableCell 
                        value={s.wins}
                        onCommit={(value) => handleStatChange(s.driverId, 'wins', value)}
                    />
                  </TableCell>
                  <TableCell className="text-center hidden sm:table-cell">
                    <EditableCell 
                        value={s.podiums}
                        onCommit={(value) => handleStatChange(s.driverId, 'podiums', value)}
                    />
                  </TableCell>
                  <TableCell className="text-center hidden sm:table-cell">
                    <EditableCell 
                        value={s.dnfs}
                        onCommit={(value) => handleStatChange(s.driverId, 'dnfs', value)}
                    />
                  </TableCell>
                  <TableCell className="text-right font-bold text-base sm:text-lg">
                    <EditableCell 
                        value={s.points}
                        onCommit={(value) => handleStatChange(s.driverId, 'points', value)}
                        className="text-right font-bold text-base sm:text-lg"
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

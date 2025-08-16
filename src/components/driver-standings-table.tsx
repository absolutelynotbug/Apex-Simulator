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
import { ChevronDown } from 'lucide-react';

interface DriverStandingsTableProps {
  standings: DriverStanding[];
  teams: Team[];
  onDriverTeamChange: (driverId: number, newTeamId: number) => void;
}

export function DriverStandingsTable({ standings, teams, onDriverTeamChange }: DriverStandingsTableProps) {
  const getTeamById = (teamId: number) => teams.find(t => t.id === teamId);
  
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
            {standings.map((s) => {
              const currentTeam = teams.find(t => t.name === s.teamName);
              return (
                <TableRow key={s.driverId}>
                  <TableCell className="font-bold text-center text-lg">{s.position}</TableCell>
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
                  <TableCell className="text-center">{s.wins}</TableCell>
                  <TableCell className="text-center">{s.podiums}</TableCell>
                  <TableCell className="text-center">{s.dnfs}</TableCell>
                  <TableCell className="text-right font-bold text-lg">{s.points}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

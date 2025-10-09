
import type { DriverStanding, Team, Driver } from '@/lib/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Trophy, UserCircle, FileUp } from 'lucide-react';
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
import { useRef } from 'react';
import { useToast } from '@/hooks/use-toast';

interface DriverStandingsTableProps {
  standings: DriverStanding[];
  teams: Team[];
  drivers: Driver[];
  onDriverTeamChange: (driverId: number, newTeamId: number | null) => void;
  onStandingsChange: (newStandings: DriverStanding[], reSort?: boolean) => void;
}

export function DriverStandingsTable({ standings, teams, drivers, onDriverTeamChange, onStandingsChange }: DriverStandingsTableProps) {
  const importStandingsRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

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

  const handleStandingsImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        const text = e.target?.result as string;
        const lines = text.split(/\r?\n/);
        
        let updatedCount = 0;
        const newStandings = [...standings];

        lines.forEach(line => {
            const parts = line.split(',');
            if (parts.length !== 5) return;

            const [name, wins, podiums, dnfs, points] = parts.map(p => p.trim());
            const driverIndex = newStandings.findIndex(s => s.driverName.toLowerCase() === name.toLowerCase());

            if (driverIndex > -1) {
                const winsVal = parseInt(wins, 10);
                const podiumsVal = parseInt(podiums, 10);
                const dnfsVal = parseInt(dnfs, 10);
                const pointsVal = parseInt(points, 10);

                if (!isNaN(winsVal)) newStandings[driverIndex].wins = winsVal;
                if (!isNaN(podiumsVal)) newStandings[driverIndex].podiums = podiumsVal;
                if (!isNaN(dnfsVal)) newStandings[driverIndex].dnfs = dnfsVal;
                if (!isNaN(pointsVal)) newStandings[driverIndex].points = pointsVal;
                
                updatedCount++;
            }
        });

        if (updatedCount > 0) {
            onStandingsChange(newStandings, true);
            toast({
                title: "Standings Imported",
                description: `Successfully updated ${updatedCount} driver(s).`
            });
        } else {
             toast({
                title: "Import Failed",
                description: `No matching driver names found in the file.`,
                variant: 'destructive',
            });
        }
        
        // Reset file input
        if (importStandingsRef.current) {
            importStandingsRef.current.value = "";
        }
    };
    reader.readAsText(file);
  };
  
  const EditableCell = ({ value, onCommit, className }: { value: number, onCommit: (newValue: string) => void, className?: string }) => {
    return (
        <Input
            type="number"
            defaultValue={value}
            onBlur={(e) => onCommit(e.target.value)}
            className={cn(
                "w-12 h-auto p-0 border-none bg-transparent text-xs text-center focus-visible:ring-0 focus-visible:ring-offset-0 focus:bg-muted/50 rounded-sm sm:w-16 sm:text-sm",
                className
            )}
        />
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
            <CardTitle className='flex items-center gap-2'>
                <Trophy className="text-primary" />
                Driver Standings
            </CardTitle>
            <div>
                 <input
                    type="file"
                    ref={importStandingsRef}
                    onChange={handleStandingsImport}
                    accept=".csv,.txt"
                    className="hidden"
                 />
                <Button onClick={() => importStandingsRef.current?.click()} variant="outline" size="sm">
                    <FileUp className="mr-2" />
                    Import
                </Button>
            </div>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px] text-center px-2 sm:px-4">Pos</TableHead>
              <TableHead className='px-2 sm:px-4'>Driver</TableHead>
              <TableHead className='px-2 sm:px-4'>Team</TableHead>
              <TableHead className="text-center px-2 sm:px-4">Wins</TableHead>
              <TableHead className="text-center hidden sm:table-cell px-2 sm:px-4">Podiums</TableHead>
              <TableHead className="text-center hidden sm:table-cell px-2 sm:px-4">DNFs</TableHead>
              <TableHead className="text-right px-2 sm:px-4">Points</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {standings.map((s, index) => {
              const currentTeam = teams.find(t => t.name === s.teamName);
              const driver = drivers.find(d => d.id === s.driverId);
              return (
                <TableRow key={s.driverId}>
                  <TableCell className="font-bold text-center text-sm sm:text-lg flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-4">
                    {s.position}
                    <div className="flex flex-col opacity-25 hover:opacity-100 transition-opacity">
                      <button onClick={() => handlePositionSwap(index, index - 1)} disabled={index === 0} className='disabled:opacity-25'><ArrowUpDown size={12} className='-rotate-90' /></button>
                      <button onClick={() => handlePositionSwap(index, index + 1)} disabled={index === standings.length - 1} className='disabled:opacity-25'><ArrowUpDown size={12} className='rotate-90'/></button>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium flex items-center gap-2 text-xs sm:text-base px-2 sm:px-4">
                    {driver?.isPlayer && <UserCircle size={16} className="text-blue-400" />}
                    {s.driverName}
                  </TableCell>
                  <TableCell className="px-2 sm:px-4">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 -ml-2 px-1 sm:px-2">
                          <div className="flex items-center gap-1 sm:gap-2">
                            <div className="w-1.5 h-3 sm:w-2 sm:h-4 rounded-sm" style={{ backgroundColor: s.teamColor }} />
                            <span className="text-muted-foreground text-[10px] sm:text-sm">{s.teamName}</span>
                            <ChevronDown className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground/50" />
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
                  <TableCell className="text-center px-2 sm:px-4">
                    <EditableCell 
                        value={s.wins}
                        onCommit={(value) => handleStatChange(s.driverId, 'wins', value)}
                    />
                  </TableCell>
                  <TableCell className="text-center hidden sm:table-cell px-2 sm:px-4">
                    <EditableCell 
                        value={s.podiums}
                        onCommit={(value) => handleStatChange(s.driverId, 'podiums', value)}
                    />
                  </TableCell>
                  <TableCell className="text-center hidden sm:table-cell px-2 sm:px-4">
                    <EditableCell 
                        value={s.dnfs}
                        onCommit={(value) => handleStatChange(s.driverId, 'dnfs', value)}
                    />
                  </TableCell>
                  <TableCell className="text-right font-bold text-sm sm:text-lg px-2 sm:px-4">
                    <EditableCell 
                        value={s.points}
                        onCommit={(value) => handleStatChange(s.driverId, 'points', value)}
                        className="text-right font-bold text-sm sm:text-lg"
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

import { ApexSimulatorClient } from '@/components/apex-simulator-client';
import { getInitialData } from '@/lib/data';

export default function Home() {
  const { teams, drivers, races, regulationChanges, presets, engineSuppliers } = getInitialData();
  return (
    <main className="min-h-screen bg-background text-foreground">
      <ApexSimulatorClient
        initialTeams={teams}
        initialDrivers={drivers}
        races={races}
        regulationChanges={regulationChanges}
        presets={presets}
        initialEngineSuppliers={engineSuppliers}
      />
    </main>
  );
}

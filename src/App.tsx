import { DataScreen } from './components/DataScreen.tsx';

export function App() {
  return (
    <main style={{ maxWidth: '42rem', margin: '0 auto', padding: '1rem', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Personal Optimization Engine</h1>
      <DataScreen />
    </main>
  );
}

import type { Sport, Team } from './types.ts';

// Every club and league here is fictional.
const t = (name: string, short: string, color: string, accent: string): Team => ({ name, short, color, accent });

export const LEAGUES: { sport: Sport; name: string; teams: Team[] }[] = [
  {
    sport: 'football', name: 'Pacific Premier',
    teams: [
      t('Puerto Azul', 'PAZ', '#1769AA', '#FFFFFF'), t('Real Marea', 'RMA', '#12A89A', '#06283D'),
      t('Costa Brava SC', 'CBS', '#E4572E', '#FFE8C2'), t('Andes United', 'AND', '#5B4B8A', '#FFC94A'),
      t('Deportivo Faro', 'FAR', '#F2A900', '#14213D'), t('Isla Verde', 'ISL', '#2E8B57', '#F4FFF8'),
      t('Bahía Coral', 'BCO', '#FF6B6B', '#2B1B3D'), t('Atlético Duna', 'ADU', '#B5835A', '#1B1B1B'),
      t('Olas FC', 'OLA', '#0096C7', '#FFFFFF'), t('Sol Naciente', 'SNA', '#D00000', '#FFD166'),
      t('Punta Brisa', 'PBR', '#3A0CA3', '#BDE0FE'), t('Rocas Negras', 'RNE', '#212529', '#FFC94A'),
      t('Valle Pacífico', 'VPA', '#588157', '#FEFAE0'), t('Ancla Marina', 'ANC', '#14213D', '#E5E5E5'),
    ],
  },
  {
    sport: 'football', name: 'Coral Cup',
    teams: [
      t('Northwind FC', 'NOR', '#274690', '#E8F1F8'), t('Lagoon Rovers', 'LAG', '#00A6A6', '#FFFFFF'),
      t('Solana City', 'SOL', '#EF8A17', '#32174D'), t('Harbor Athletic', 'HAR', '#8C2F39', '#F6E7CB'),
      t('Kelp Town', 'KEL', '#386641', '#F2E8CF'), t('Breakwater', 'BRW', '#334E68', '#9FE7F5'),
      t('Tidal Wanderers', 'TID', '#005F73', '#EE9B00'), t('Sandbar United', 'SBU', '#9C6644', '#FFF1E6'),
      t('Pearl Rangers', 'PRL', '#6D597A', '#FFFFFF'), t('Redfin FC', 'RDF', '#AE2012', '#FFFFFF'),
      t('Gale Park', 'GAL', '#415A77', '#E0E1DD'), t('Coastline 1908', 'CST', '#1B4332', '#FFD60A'),
      t('Starfish Albion', 'STA', '#BC3908', '#FFE8D6'), t('Marlin Borough', 'MAR', '#023047', '#8ECAE6'),
    ],
  },
  {
    sport: 'basketball', name: 'Ocean Hoops League',
    teams: [
      t('Lima Tides', 'LTI', '#0077B6', '#CAF0F8'), t('Reef Sharks', 'RSH', '#023E8A', '#FF9F1C'),
      t('Surf City Kings', 'SCK', '#7209B7', '#FFD60A'), t('Pelican Heat', 'PEL', '#D62828', '#FCEFB4'),
      t('Cusco Condors', 'CCO', '#1D3557', '#F1FAEE'), t('Monsoon BC', 'MON', '#2A9D8F', '#E9C46A'),
      t('Harbor Hawks', 'HHK', '#6A040F', '#FFBA08'), t('Bay Comets', 'BCM', '#240046', '#FF9E00'),
      t('Arequipa Suns', 'ASU', '#E85D04', '#FFF3B0'), t('Wave Riders', 'WRD', '#0353A4', '#B9D6F2'),
      t('Island Giants', 'IGI', '#004B23', '#CCFF33'), t('Coral Panthers', 'CPA', '#10002B', '#FF8FA3'),
      t('Deep Blue BC', 'DBB', '#03045E', '#90E0EF'), t('Trujillo Storm', 'TST', '#495057', '#FFD43B'),
    ],
  },
];

import type { FactionDef, SideId } from '../sim/types';

export const FACTIONS: Readonly<Record<SideId, FactionDef>> = {
  grove: {
    id: 'grove', name: 'Сумеречная роща', desc: 'Слабые поодиночке, сильные парами.', color: 0x35b5a0, hall: 'pen', worker: 'gribnik', feeder: 'kuhnya', altar: 'altar', heroes: ['akaky', 'pedal', 'sator', 'fuks'],
    ai: { build: [['altar', 1], ['parnaya', 1], ['kuhnya', 1], ['suhostoy', 1], ['pyhun', 2], ['parnaya', 2], ['pyhun', 3], ['suhostoy', 2]], army: [['patsanoid', 5], ['svetlyak', 1], ['gromik', 3], ['polenych', 2]] },
  },
  city: {
    id: 'city', name: 'Медный Град', desc: 'Батраканы перебирают бумажки. В конце месяца отчёт: сдали, получка кукишами, не сдали, обещания.', color: 0xd9803f, hall: 'kontorka', worker: 'batrakan', feeder: 'stolovaya', altar: 'doska', heroes: ['krivin', 'medal', 'yashka', 'kadry'],
    report: { period: 120, base: 30, step: 10, max: 80, pay: 2 },
    ai: { build: [['doska', 1], ['buhg', 1], ['stolovaya', 1], ['otdel', 1], ['okno', 2], ['buhg', 2], ['okno', 3], ['otdel', 2]], army: [['klerk', 5], ['bankir', 3], ['auditor', 2], ['bitub', 2]] },
  },
  circus: {
    id: 'circus', name: 'Цирк и караваны', desc: 'Здания на колёсах, доход от караванов.', color: 0xd83a7c, hall: 'shapito', worker: 'nosil', feeder: 'bufet', altar: 'tumba', heroes: ['fantas', 'edgar', 'joe', 'pompo'],
    caravan: { period: 100, unit: 'furgon', kuk: 70, eda: 15, les: 15 },
    ai: { build: [['tumba', 1], ['manezh', 1], ['bufet', 1], ['volier', 1], ['pushka', 2], ['manezh', 2], ['pushka', 3]], army: [['jongl', 5], ['korova', 3], ['shpreh', 1], ['feodal', 2]] },
  },
  witch: {
    id: 'witch', name: 'Орден босых ведьм', desc: 'Трубы под землёй и вилки, которые сбивают врага с пути.', color: 0x9a5be0, hall: 'logovo', worker: 'poslush', feeder: 'kotel', altar: 'porog', heroes: ['rudessa', 'zhele', 'skrip', 'liki'],
    ai: { build: [['porog', 1], ['krug', 1], ['kotel', 1], ['shchek', 1], ['krug', 2], ['vilka', 2], ['shchek', 2], ['vilka', 4]], army: [['vedma', 5], ['luzha', 4], ['shchekun', 2]] },
  },
  dairy: {
    id: 'dairy', name: 'Сырный двор', desc: 'Пажи, тёрочники и колёса. Всё выдержано.', color: 0xf2c230, hall: 'dvor', worker: 'podmast', feeder: 'pogreb', altar: 'podium', heroes: ['myasochka', 'parmezanna', 'artem'],
    ai: { build: [['syrnya', 1], ['pogreb', 1], ['katalnya', 1], ['raklet', 2], ['syrnya', 2], ['raklet', 4]], army: [['syrok', 5], ['terka', 4], ['koleso', 3]] },
  },
  wild: {
    id: 'wild', name: 'Дикие', desc: '', color: 0xc9b98a, hall: '', worker: '', feeder: '', altar: '', heroes: [], ai: { build: [], army: [] },
  },
};

export const PLAYABLE: SideId[] = ['grove', 'city', 'circus', 'witch'];

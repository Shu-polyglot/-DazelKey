// The board as plain data. Positions are [longitude, latitude].

export const HOT_SPOTS = [
  { id: 'paris', name: 'Paris', model: 'ironTower', at: [1, 47.5] },
  { id: 'cairo', name: 'Cairo', model: 'pyramids', at: [28, 27.5] },
  { id: 'kilimanjaro', name: 'Kilimanjaro', model: 'snowPeak', at: [35.5, -4] },
  { id: 'agra', name: 'Agra', model: 'domePalace', at: [78, 25] },
  { id: 'kyoto', name: 'Kyoto', model: 'pagoda', at: [137, 36] },
  { id: 'sydney', name: 'Sydney', model: 'sailboat', at: [150, -33] },
  { id: 'honolulu', name: 'Honolulu', model: 'palmIsland', at: [-157, 21] },
  { id: 'sanfrancisco', name: 'San Francisco', model: 'redBridge', at: [-121, 39] },
  { id: 'newyork', name: 'New York', model: 'skyscraper', at: [-75.5, 42] },
  { id: 'rio', name: 'Rio de Janeiro', model: 'cableCar', at: [-45, -20.5] },
  { id: 'cusco', name: 'Cusco', model: 'stepTemple', at: [-72, -12] },
  { id: 'reykjavik', name: 'Reykjavík', model: 'volcano', at: [-19, 65] },
]

// Places where roads meet without a hot spot.
export const JUNCTIONS = [
  { id: 'anchorage', at: [-150, 63] },
  { id: 'panama', at: [-83, 11] },
  { id: 'dakar', at: [-13, 14] },
  { id: 'capetown', at: [21, -31] },
  { id: 'moscow', at: [40, 56] },
  { id: 'siberia', at: [102, 60] },
  { id: 'singapore', at: [103, 3] },
  { id: 'perth', at: [118, -29] },
  { id: 'auckland', at: [175, -40] },
  { id: 'tahiti', at: [-150, -18] },
]

export const ROADS = [
  ['anchorage', 'sanfrancisco'], ['sanfrancisco', 'newyork'], ['sanfrancisco', 'panama'],
  ['newyork', 'panama'], ['newyork', 'reykjavik'], ['panama', 'cusco'], ['cusco', 'rio'],
  ['rio', 'dakar'], ['dakar', 'paris'], ['dakar', 'cairo'], ['reykjavik', 'paris'],
  ['paris', 'cairo'], ['paris', 'moscow'], ['moscow', 'siberia'], ['moscow', 'agra'],
  ['cairo', 'kilimanjaro'], ['cairo', 'agra'], ['kilimanjaro', 'capetown'], ['capetown', 'rio'],
  ['agra', 'singapore'], ['siberia', 'kyoto'], ['siberia', 'anchorage'], ['singapore', 'kyoto'],
  ['singapore', 'perth'], ['capetown', 'perth'], ['perth', 'sydney'], ['sydney', 'auckland'],
  ['auckland', 'tahiti'], ['tahiti', 'honolulu'], ['honolulu', 'sanfrancisco'],
  ['honolulu', 'kyoto'], ['tahiti', 'cusco'],
]

// Kinds of space, and the order they repeat in along the roads.
export const SPACE_KINDS = {
  stroll: { color: '#fff4dc', ink: '#d9b98a' },
  coins: { color: '#ffc62e', ink: '#a8620a' },
  surprise: { color: '#8f6bd8', ink: '#ffffff' },
  tailwind: { color: '#35b8a6', ink: '#ffffff' },
  toll: { color: '#ef6a4c', ink: '#ffffff' },
  junction: { color: '#3f6fc4', ink: '#ffffff' },
}
export const SPACE_ORDER = ['stroll', 'coins', 'stroll', 'surprise', 'coins', 'stroll', 'tailwind', 'stroll', 'toll', 'coins']

// The four travellers are pieces of luggage. `on` is a road, and which space of it.
export const TRAVELLERS = [
  { id: 'rolly', name: 'Rolly', body: 'trolley', color: '#ee5a4f', dark: '#b93a38', on: ['cairo', 'agra', 1] },
  { id: 'hattie', name: 'Hattie', body: 'hatbox', color: '#f7b52c', dark: '#c27a10', on: ['dakar', 'cairo', 2] },
  { id: 'packett', name: 'Packett', body: 'backpack', color: '#3a9be0', dark: '#2168ab', on: ['paris', 'moscow', 1] },
  { id: 'duff', name: 'Duff', body: 'duffel', color: '#4fb866', dark: '#2b8044', on: ['cairo', 'kilimanjaro', 2] },
]

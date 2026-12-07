// JustStart's four rooms, in the order visitors scroll through them.
// The ids match the room ids in the JustStart app and its data-track names.

export const JUSTSTART_ROOMS = [
  { id: 'start', no: '01', name: 'Find the model', door: 'Take the quiz' },
  { id: 'setup', no: '02', name: 'Start taking bookings', door: 'Open the free setup' },
  { id: 'nextslot', no: '03', name: 'NextSlot', door: 'Enter NextSlot' },
  { id: 'funding', no: '04', name: 'Fund what is working', door: 'Explore Funding (Vula)' },
] as const

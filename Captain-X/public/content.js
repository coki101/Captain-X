// The first four milestones are chapters of the fan concept. The finale has an official event time.
export const revealAt = '2026-12-05T19:00:00Z';
export const eventUrl = 'https://www.fortnite.com/news/out-of-time-chapter-finale-event-or-december-5';

export const theories = [
  { id: 'insider', title: 'The Insider', summary: 'A familiar figure in disguise… someone already in the game.' },
  { id: 'villain', title: 'The Villain', summary: 'Not a hero, but the next big threat.' },
  { id: 'traveler', title: 'The Time Traveler', summary: 'A visitor from another time… here to change the future.' },
  { id: 'unknown', title: 'The Unknown', summary: 'None of the above. Captain X is something we haven’t seen yet.' },
];

export const milestones = [
  { date: '2025-10-10', label: 'Oct 10, 2025', name: 'Project Launch', sub: '(Fan Concept)', style: 'done', detail: 'Our fan story begins with a single mark on a banner. A name follows, but the face beneath the hood stays hidden.' },
  { date: '2025-11-15', label: 'Nov 15, 2025', name: 'First Teaser', sub: '“The Signal”', style: 'done', detail: 'In this chapter of our fan story, a gold X interrupts a transmission. Someone on the island already knows what it means.' },
  { date: '2026-03-20', label: 'Mar 20, 2026', name: 'Second Teaser', sub: '“Closer”', style: 'signal', detail: 'A familiar silhouette returns in our imagined second transmission. The clues split the investigation between an insider and a visitor from another time.' },
  { date: '2026-08-28', label: 'Aug 28, 2026', name: 'Final Build-Up', sub: '“The Last Clue?”', style: 'pending', detail: 'The last chapter of our fan concept leaves the mask intact. Which clue would convince you to change your vote?' },
  { date: revealAt, label: 'Dec 05, 2026', name: 'The Reveal', sub: '(The Mask Comes Off)', style: 'end', detail: 'Fortnite’s Out of Time event begins on December 5 at 2 PM Eastern (19:00 UTC). Captain X takes the stage for the reveal.' },
];

// Editorial prompts from the concept art. Only actual visitors generate votes and reactions.
export const prompts = [
  { id: 'prompt-rift', author: 'RiftHunter99', avatar: 'rift', body: 'I’m 90% sure Captain X is someone we already know… the clues are too obvious.' },
  { id: 'prompt-loop', author: 'LoopTheory', avatar: 'sun', body: 'What if Captain X isn’t a person, but a future version of a major character?' },
  { id: 'prompt-island', author: 'IslandDetective', avatar: 'ice', body: 'The date, the X, the time glitches… this has to be a time traveler.' },
];

/**
 * Pool of anonymous display name components.
 * Names are formed by combining an adjective + animal noun to create
 * memorable, unique identities like "ShadowFox" or "CrimsonHawk".
 */

const ADJECTIVES = [
  'Shadow', 'Crimson', 'Silent', 'Swift', 'Thunder', 'Crystal', 'Storm',
  'Phantom', 'Golden', 'Iron', 'Cosmic', 'Midnight', 'Brave', 'Noble',
  'Fierce', 'Azure', 'Frost', 'Ember', 'Neon', 'Mystic', 'Silver',
  'Velvet', 'Onyx', 'Jade', 'Rogue', 'Stealth', 'Lunar', 'Solar',
  'Obsidian', 'Sapphire', 'Scarlet', 'Cobalt', 'Amber', 'Copper',
  'Platinum', 'Ivory', 'Titan', 'Prism', 'Drift', 'Blaze',
];

const NOUNS = [
  'Fox', 'Hawk', 'Wolf', 'Eagle', 'Tiger', 'Panther', 'Bear',
  'Falcon', 'Viper', 'Dragon', 'Phoenix', 'Jaguar', 'Lynx', 'Raven',
  'Otter', 'Shark', 'Cobra', 'Osprey', 'Bison', 'Puma', 'Crane',
  'Owl', 'Mantis', 'Stallion', 'Condor', 'Badger', 'Kestrel', 'Mamba',
  'Raptor', 'Scorpion', 'Sparrow', 'Marlin', 'Gazelle', 'Mustang',
  'Gryphon', 'Pegasus', 'Sphinx', 'Hydra', 'Siren', 'Warden',
];

/**
 * Generate a unique dummy name that doesn't collide with existing names in the room.
 * The server generates this — the client never chooses their own identity.
 *
 * @param existingNames - Names already assigned in the current room
 * @returns A unique anonymous display name
 */
export function generateDummyName(existingNames: string[]): string {
  const existingSet = new Set(existingNames);

  // Try random combinations first (fast path)
  for (let attempt = 0; attempt < 100; attempt++) {
    const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
    const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
    const name = `${adj}${noun}`;
    if (!existingSet.has(name)) {
      return name;
    }
  }

  // Fallback: systematic scan (guaranteed to find if pool isn't exhausted)
  for (const adj of ADJECTIVES) {
    for (const noun of NOUNS) {
      const name = `${adj}${noun}`;
      if (!existingSet.has(name)) {
        return name;
      }
    }
  }

  // Ultimate fallback: add a numeric suffix (pool exhausted for very large rooms)
  const suffix = Math.floor(Math.random() * 10000);
  return `Anonymous${suffix}`;
}

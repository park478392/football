const restoredActions = new Set<number>([221173731, 221179813, 221183277, 221183898, 221229558, 221230658, 221231443, 242222492, 260229558, 260235212, 260253306, 280235243, 280237679, 280241637, 280252371, 280256903, 810237086, 810237679, 810252371, 810256903, 834229391, 834241084, 834247635, 834247827, 856241084])
const reconstructedDestinations = new Set<string>(['arthur-barcelona', 'buffon-parma', 'coutinho-liverpool', 'de-ligt-ajax', 'koopmeiners-atalanta', 'lukaku-united', 'osimhen-lille', 'ronaldo-united', 'vlahovic-fiorentina'])
const reconstructedPrevious = new Set<string>([
  'bale-tottenham', 'buffon-parma', 'cavani-napoli', 'coutinho-liverpool',
  'de-ligt-ajax', 'de-ligt-juventus', 'dembele-dortmund', 'di-maria-united',
  'hakimi-inter', 'hazard-chelsea', 'kim-napoli', 'koopmeiners-atalanta',
  'kvaratskhelia-napoli', 'lukaku-united', 'olise-palace', 'osimhen-lille',
  'palhinha-fulham', 'ronaldo-united', 'sane-city', 'tchouameni-monaco',
  'vlahovic-fiorentina',
])

export function restoredActionPhoto(id: number) {
  if (id === 810253306) return '/players/transfer-records/action-810253306-v2-hd.webp'
  return restoredActions.has(id) ? `/players/transfer-records/action-${id}-hd.webp` : undefined
}

export function reconstructedDestinationPhoto(id: string) {
  return reconstructedDestinations.has(id) ? `/players/transfer-records/destination-${id}-hd.webp` : undefined
}
export function reconstructedPreviousPhoto(id: string) {
  return reconstructedPrevious.has(id) ? `/players/transfer-records/previous-${id}-hd.webp` : undefined
}

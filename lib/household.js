// Who lives here: the people the Ramadan fasting tracker and khatm progress
// are kept for. `id`s are stored in the database, so don't rename them.
export const HOUSEHOLD = [
  { id: "sharjeel", name: "Sharjeel", photo: "/sharjeel.jpg", pos: "50% 20%" },
  { id: "hifza", name: "Hifza", photo: "/hifza.jpg", pos: "50% 20%" },
  { id: "zohaib", name: "Zohaib", photo: "/zohaib_2.jpg", pos: "50% 12%" },
  { id: "zainab", name: "Zainab", photo: "/zainab_2.jpg", pos: "50% 20%" },
];

export const isHouseholdId = (id) => HOUSEHOLD.some((p) => p.id === id);

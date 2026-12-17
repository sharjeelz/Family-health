// The time split into the digits the flip clock shows. 12-hour, no leading zero
// on the hour: 7:24 is three tiles, 12:05 is four.
export function clockDigits(date) {
  const h = date.getHours();
  const m = date.getMinutes();
  const hour12 = ((h + 11) % 12) + 1;
  return {
    hour: String(hour12).split(""),
    minute: String(m).padStart(2, "0").split(""),
    ampm: h < 12 ? "AM" : "PM",
  };
}

// "7:24 AM", for the small clock in each section's header.
export function shortClock(date) {
  const { hour, minute, ampm } = clockDigits(date);
  return `${hour.join("")}:${minute.join("")} ${ampm}`;
}

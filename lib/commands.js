// Commands the parents can send to the family group.
//
// Everything here answers back into the group rather than onto the tablet: the
// person asking is usually out of the house, which is the whole point.

import { usage } from "./daily";
import { sendMessage } from "./telegram";
import { grocery, reminders } from "./lists";
import { parseCommand, matchItems, describeReminder } from "./listCommands";

// Replies go out as HTML, and the items are whatever someone typed.
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const toBuy = (n) => (n === 0 ? "Nothing left to buy." : `${n} to buy.`);

// /buy, /list, /got and /remind: the fridge's lists from the family group.
async function handleList(c, m) {
  if (c.error) return sendMessage(esc(c.error));

  if (c.cmd === "buy") {
    const { added, skipped } = await grocery.add(c.items, { source: "telegram", addedBy: m.name });
    const open = (await grocery.list()).filter((i) => !i.done).length;
    const lines = [];
    if (added.length) lines.push(`Added ${added.map((i) => esc(i.text)).join(", ")}.`);
    if (skipped.length) lines.push(`Already on the list: ${skipped.map(esc).join(", ")}.`);
    lines.push(toBuy(open));
    return sendMessage(lines.join("\n"));
  }

  if (c.cmd === "list") {
    const open = (await grocery.list()).filter((i) => !i.done);
    if (!open.length) return sendMessage("Nothing to buy.");
    return sendMessage(["<b>To buy</b>", ...open.map((i, n) => `${n + 1}. ${esc(i.text)}`)].join("\n"));
  }

  if (c.cmd === "got") {
    const items = await grocery.list();
    const hits = matchItems(items, c.query);
    if (!hits.length) return sendMessage(`No "${esc(c.query)}" on the list.`);
    if (hits.length > 1) {
      // Never guess between "Milk" and "Milk powder".
      return sendMessage(
        [`Which one?`, ...hits.map((i) => `/got ${esc(i.text)}`)].join("\n")
      );
    }
    await grocery.setDone(hits[0].id, true);
    const left = items.filter((i) => !i.done && i.id !== hits[0].id).length;
    return sendMessage(`Ticked ${esc(hits[0].text)}. ${toBuy(left)}`);
  }

  if (c.cmd === "remind") {
    const r = await reminders.add({ ...c.reminder, sound: "chime" }, { source: "telegram", addedBy: m.name });
    return sendMessage(`Reminder: ${esc(r.text)} — ${describeReminder(r)}`);
  }
}

export async function handleCommands(messages) {
  for (const m of messages) {
    const c = parseCommand(m.text);
    if (c) {
      try {
        await handleList(c, m);
      } catch (err) {
        // Say so rather than leaving them staring at a group that never answers.
        await sendMessage(`Could not reach the fridge list — ${esc(err.message)}`).catch(() => {});
      }
      continue;
    }
    if (!/^\/meeting\b/i.test((m.text || "").trim())) continue;

    try {
      const u = await usage();
      const left = u.allowance - u.month;
      await sendMessage(
        [
          "<b>Video calls this month</b>",
          `Used: ${u.month.toFixed(1)} of ${u.allowance} minutes`,
          `Left: ${left.toFixed(1)}`,
          `Calls: ${u.sessions}`,
          "",
          left > 0 ? "Nothing to pay." : "Over the allowance — $0.004 per extra minute.",
        ].join("\n"),
      );
    } catch (err) {
      // Say so rather than leaving them staring at a group that never answers.
      await sendMessage(`Could not read the usage — ${err.message}`).catch(() => {});
    }
  }
}

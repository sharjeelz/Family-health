import { test } from "node:test";
import assert from "node:assert/strict";
import { takeAlerts, isNight, isGateEvent, shouldAlert, COOLDOWN_MS } from "../lib/gateEvents.js";

// Shaped like the recorder's alert stream. The heartbeat is what this NVR
// actually sent while idle (17 Dec 2026); the motion part follows Hikvision's
// EventNotificationAlert format for an AcuSense channel.
const heartbeat = `--boundary\r\nContent-Type: application/xml; charset="UTF-8"\r\nContent-Length: 478\r\n\r\n<EventNotificationAlert version="2.0" xmlns="http://www.isapi.org/ver20/XMLSchema">
<ipAddress>192.168.8.89</ipAddress><channelID>0</channelID><dateTime>2026-12-17T13:30:06+03:00</dateTime>
<activePostCount>0</activePostCount><eventType>videoloss</eventType><eventState>inactive</eventState>
<eventDescription>videoloss alarm</eventDescription></EventNotificationAlert>\r\n`;
const motion = (target, channel = 3, state = "active", type = "VMD") => `--boundary\r\nContent-Type: application/xml\r\n\r\n<EventNotificationAlert version="2.0">
<ipAddress>192.168.8.89</ipAddress><channelID>${channel}</channelID><dateTime>2026-12-17T23:41:10+03:00</dateTime>
<eventType>${type}</eventType><eventState>${state}</eventState><eventDescription>Motion alarm</eventDescription>
${target ? `<DetectionRegionList><DetectionRegionEntry><regionID>1</regionID><targetType>${target}</targetType></DetectionRegionEntry></DetectionRegionList>` : ""}
</EventNotificationAlert>\r\n`;

test("reads complete alerts out of the stream and keeps the unfinished tail", () => {
  const half = motion("human").slice(0, 120);
  const { alerts, rest } = takeAlerts(heartbeat + motion("human") + half);
  assert.equal(alerts.length, 2);
  assert.deepEqual(alerts[0], { channel: 0, type: "videoloss", state: "inactive", targets: [], time: "2026-12-17T13:30:06+03:00" });
  assert.deepEqual(alerts[1].targets, ["human"]);
  assert.equal(alerts[1].channel, 3);
  assert.equal(alerts[1].type, "vmd");
  assert.ok(rest.includes("--boundary") && !rest.includes("</EventNotificationAlert>"));
});

test("only a person, on the gate camera, while active", () => {
  const one = (x) => takeAlerts(x).alerts[0];
  assert.equal(isGateEvent(one(motion("human")), 3), true);
  assert.equal(isGateEvent(one(motion("vehicle")), 3), false);
  assert.equal(isGateEvent(one(motion("human,vehicle")), 3), true); // a person beside a car
  assert.equal(isGateEvent(one(motion(null)), 3), true); // no target type reported
  assert.equal(isGateEvent(one(motion("human", 1)), 3), false); // another camera
  assert.equal(isGateEvent(one(motion("human", 3, "inactive")), 3), false);
  assert.equal(isGateEvent(one(motion("human", 3, "active", "fielddetection")), 3), true);
  assert.equal(isGateEvent(one(heartbeat), 3), false);
});

test("night runs from Isha to the next Fajr", () => {
  const at = (h, m = 0) => new Date(2026, 11, 17, h, m);
  assert.equal(isNight(at(18, 37), "18:38", "05:07"), false);
  assert.equal(isNight(at(18, 38), "18:38", "05:07"), true);
  assert.equal(isNight(at(23, 59), "18:38", "05:07"), true);
  assert.equal(isNight(at(3, 0), "18:38", "05:07"), true);
  assert.equal(isNight(at(5, 7), "18:38", "05:07"), false);
  assert.equal(isNight(at(12, 0), "18:38", "05:07"), false);
  // No prayer times: 19:00–05:00.
  assert.equal(isNight(at(18, 59), null, null), false);
  assert.equal(isNight(at(19, 0), null, null), true);
  assert.equal(isNight(at(4, 59), null, null), true);
});

test("one alert per two minutes, at night only, unless forced for a test", () => {
  const alert = takeAlerts(motion("human")).alerts[0];
  const night = new Date(2026, 11, 17, 23, 41);
  const day = new Date(2026, 11, 17, 14, 0);
  const base = { alert, camera: 3, isha: "18:38", fajr: "05:07" };
  assert.equal(shouldAlert({ ...base, now: night, lastAlertAt: null }), true);
  assert.equal(shouldAlert({ ...base, now: day, lastAlertAt: null }), false);
  assert.equal(shouldAlert({ ...base, now: night, lastAlertAt: night.getTime() - COOLDOWN_MS + 1000 }), false);
  assert.equal(shouldAlert({ ...base, now: night, lastAlertAt: night.getTime() - COOLDOWN_MS }), true);
  assert.equal(shouldAlert({ ...base, now: day, lastAlertAt: day.getTime(), force: true }), true);
  const car = takeAlerts(motion("vehicle")).alerts[0];
  assert.equal(shouldAlert({ ...base, alert: car, now: night, lastAlertAt: null, force: true }), false);
});

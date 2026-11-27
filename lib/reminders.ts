import "server-only";

import { appUrl, sendMeetingReminderEmail, sendTeamReminderEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { formatMeetingWhen } from "@/lib/time";

const LEAD_MS = 2 * 60 * 1000;
const TEAM_LEAD_MS = 10 * 60 * 1000;
const RETRY_MS = 15 * 60 * 1000;

function nameList(names: string[]) {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

export async function sendDueReminders(now = new Date()) {
  const earliest = new Date(now.getTime() - RETRY_MS);
  const latest = new Date(now.getTime() + LEAD_MS);

  const meetings = await prisma.meeting.findMany({
    where: {
      status: "SCHEDULED",
      reminderSentAt: null,
      startAt: { gt: earliest, lte: latest },
    },
    include: { host: true, participant: true },
  });

  for (const meeting of meetings) {
    const when = formatMeetingWhen(meeting.startAt);
    const callUrl = `${appUrl()}/meetings/${meeting.id}/call`;
    const people = [
      { to: meeting.host, withName: meeting.participant.name },
      { to: meeting.participant, withName: meeting.host.name },
    ];
    for (const person of people) {
      await sendOne("meeting", meeting.id, person.to, () =>
        sendMeetingReminderEmail({ to: person.to, withName: person.withName, when, callUrl }),
      );
    }
    await finishWhenEveryoneSent(
      "meeting",
      meeting.id,
      people.map((person) => person.to.id),
      () => prisma.meeting.update({ where: { id: meeting.id }, data: { reminderSentAt: new Date() } }),
    );
  }

  const links = await prisma.meetingLink.findMany({
    where: {
      status: "SCHEDULED",
      reminderSentAt: null,
      startAt: { gt: earliest, lte: latest },
    },
    include: {
      host: true,
      guests: { include: { participant: true } },
    },
  });

  for (const link of links) {
    const when = formatMeetingWhen(link.startAt, link.endAt);
    const callUrl = `${appUrl()}/m/${link.code}/call`;
    const guestNames = link.guests.map((guest) => guest.participant.name);
    const people = [
      { to: link.host, withName: guestNames.length > 0 ? nameList(guestNames) : link.title },
      ...link.guests.map((guest) => ({ to: guest.participant, withName: link.host.name })),
    ];
    for (const person of people) {
      await sendOne("link", link.id, person.to, () =>
        sendMeetingReminderEmail({ to: person.to, withName: person.withName, when, callUrl }),
      );
    }
    await finishWhenEveryoneSent(
      "link",
      link.id,
      people.map((person) => person.to.id),
      () => prisma.meetingLink.update({ where: { id: link.id }, data: { reminderSentAt: new Date() } }),
    );
  }

  const teamLatest = new Date(now.getTime() + TEAM_LEAD_MS);
  const teamMeetings = await prisma.teamMeeting.findMany({
    where: {
      status: "SCHEDULED",
      reminderSentAt: null,
      startAt: { gt: earliest, lte: teamLatest },
    },
    include: {
      team: {
        include: {
          owner: true,
          members: { where: { status: "ACTIVE" }, include: { user: true } },
        },
      },
    },
  });

  for (const meeting of teamMeetings) {
    const when = formatMeetingWhen(meeting.startAt, meeting.endAt);
    const joinUrl = `${appUrl()}/teams/meetings/${meeting.id}`;
    const people = uniquePeople([
      meeting.team.owner,
      ...meeting.team.members.flatMap((member) => (member.user ? [member.user] : [])),
    ]);
    for (const person of people) {
      await sendOne("team", meeting.id, person, () =>
        sendTeamReminderEmail({ to: person, teamName: meeting.team.name, when, joinUrl }),
      );
    }
    await finishWhenEveryoneSent(
      "team",
      meeting.id,
      people.map((person) => person.id),
      () => prisma.teamMeeting.update({ where: { id: meeting.id }, data: { reminderSentAt: new Date() } }),
    );
  }
}

function uniquePeople(people: { id: string; name: string; email: string }[]) {
  const seen = new Set<string>();
  return people.filter((person) => {
    if (seen.has(person.id)) return false;
    seen.add(person.id);
    return true;
  });
}

async function sendOne(
  kind: string,
  targetId: string,
  person: { id: string; name: string; email: string },
  send: () => Promise<unknown>,
) {
  try {
    await prisma.reminderDelivery.create({ data: { kind, targetId, userId: person.id } });
  } catch {
    return;
  }
  try {
    await send();
  } catch (error) {
    console.error("Reminder email failed", error);
    await prisma.reminderDelivery.deleteMany({ where: { kind, targetId, userId: person.id } });
  }
}

async function finishWhenEveryoneSent(kind: string, targetId: string, userIds: string[], mark: () => Promise<unknown>) {
  const ids = [...new Set(userIds)];
  if (ids.length === 0) {
    await mark();
    return;
  }
  const sent = await prisma.reminderDelivery.count({ where: { kind, targetId, userId: { in: ids } } });
  if (sent >= ids.length) await mark();
}

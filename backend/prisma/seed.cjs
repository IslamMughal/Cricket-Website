/**
 * Development seed data for the Cricket Tournament Management Platform.
 *
 * Idempotent: fixed UUIDs + upserts prevent duplicate records on repeated runs.
 * Demo password for all seeded accounts: ChangeMe123!
 * Never use these demo credentials in production.
 */
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

const ids = {
  admin: "10000000-0000-4000-8000-000000000001",
  org1: "20000000-0000-4000-8000-000000000001",
  org2: "20000000-0000-4000-8000-000000000002",
  orgAdmin1: "10000000-0000-4000-8000-000000000002",
  orgAdmin2: "10000000-0000-4000-8000-000000000003",
  teamManager1: "10000000-0000-4000-8000-000000000004",
  roleSuper: "30000000-0000-4000-8000-000000000001",
  roleOrg: "30000000-0000-4000-8000-000000000002",
  roleTeamManager: "30000000-0000-4000-8000-000000000003",
  tournament1: "40000000-0000-4000-8000-000000000001",
  tournament2: "40000000-0000-4000-8000-000000000002",
  venue1: "50000000-0000-4000-8000-000000000001",
  venue2: "50000000-0000-4000-8000-000000000002",
  stage1: "60000000-0000-4000-8000-000000000001",
  stage2: "60000000-0000-4000-8000-000000000002",
  group1: "61000000-0000-4000-8000-000000000001",
  group2: "61000000-0000-4000-8000-000000000002",
  match1: "70000000-0000-4000-8000-000000000001",
  match2: "70000000-0000-4000-8000-000000000002",
};

const teamRows = [
  { id: "80000000-0000-4000-8000-000000000001", org: ids.org1, name: "Lahore Lions", short: "LL", city: "Lahore" },
  { id: "80000000-0000-4000-8000-000000000002", org: ids.org1, name: "Karachi Kingsmen", short: "KK", city: "Karachi" },
  { id: "80000000-0000-4000-8000-000000000003", org: ids.org1, name: "Islamabad Strikers", short: "IS", city: "Islamabad" },
  { id: "80000000-0000-4000-8000-000000000004", org: ids.org1, name: "Peshawar Panthers", short: "PP", city: "Peshawar" },
  { id: "80000000-0000-4000-8000-000000000005", org: ids.org2, name: "Multan Mavericks", short: "MM", city: "Multan" },
  { id: "80000000-0000-4000-8000-000000000006", org: ids.org2, name: "Quetta Chargers", short: "QC", city: "Quetta" },
];

const tournamentTeamIds = [
  "81000000-0000-4000-8000-000000000001",
  "81000000-0000-4000-8000-000000000002",
  "81000000-0000-4000-8000-000000000003",
  "81000000-0000-4000-8000-000000000004",
  "81000000-0000-4000-8000-000000000005",
  "81000000-0000-4000-8000-000000000006",
];

async function main() {
  const passwordHash = await bcrypt.hash("ChangeMe123!", 12);

  // Global roles
  const superRole = await prisma.role.upsert({
    where: { name: "SUPER_ADMIN" },
    update: { description: "Platform-wide administrator", isSystem: true },
    create: { id: ids.roleSuper, name: "SUPER_ADMIN", description: "Platform-wide administrator", isSystem: true },
  });
  const orgRole = await prisma.role.upsert({
    where: { name: "ORGANIZATION_ADMIN" },
    update: { description: "Manages one organization", isSystem: true },
    create: { id: ids.roleOrg, name: "ORGANIZATION_ADMIN", description: "Manages one organization", isSystem: true },
  });
  const teamManagerRole = await prisma.role.upsert({
    where: { name: "TEAM_MANAGER" },
    update: { description: "Manages assigned team squad and fixtures", isSystem: true },
    create: { id: ids.roleTeamManager, name: "TEAM_MANAGER", description: "Manages assigned team squad and fixtures", isSystem: true },
  });

  const users = [
    { id: ids.admin, fullName: "Platform Super Admin", email: "superadmin@cricket.test", phone: "+923001000001" },
    { id: ids.orgAdmin1, fullName: "Lahore Tournament Admin", email: "lahore.admin@cricket.test", phone: "+923001000002" },
    { id: ids.orgAdmin2, fullName: "Pakistan Cricket Events Admin", email: "events.admin@cricket.test", phone: "+923001000003" },
    { id: ids.teamManager1, fullName: "Lahore Lions Team Manager", email: "manager.lions@cricket.test", phone: "+923001000004" },
  ];
  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { fullName: u.fullName, passwordHash, status: "active", emailVerifiedAt: new Date() },
      create: { ...u, passwordHash, status: "active", emailVerifiedAt: new Date() },
    });
  }
  const admin = await prisma.user.findUniqueOrThrow({ where: { email: "superadmin@cricket.test" } });
  const orgAdmin1 = await prisma.user.findUniqueOrThrow({ where: { email: "lahore.admin@cricket.test" } });
  const orgAdmin2 = await prisma.user.findUniqueOrThrow({ where: { email: "events.admin@cricket.test" } });
  const teamManager1 = await prisma.user.findUniqueOrThrow({ where: { email: "manager.lions@cricket.test" } });

  for (const [userId, roleId] of [
    [admin.id, superRole.id],
    [orgAdmin1.id, orgRole.id],
    [orgAdmin2.id, orgRole.id],
    [teamManager1.id, teamManagerRole.id],
  ]) {
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      update: {},
      create: { userId, roleId },
    });
  }

  const organizations = [
    { id: ids.org1, name: "Lahore Cricket Association", slug: "lahore-cricket-association", contactEmail: "info@lahorecricket.test", createdBy: admin.id },
    { id: ids.org2, name: "Pakistan Cricket Events", slug: "pakistan-cricket-events", contactEmail: "hello@pce.test", createdBy: admin.id },
  ];
  for (const org of organizations) {
    await prisma.organization.upsert({
      where: { slug: org.slug },
      update: { name: org.name, contactEmail: org.contactEmail, status: "active" },
      create: { ...org, status: "active", description: "Demo organization for development and testing." },
    });
  }

  for (const [organizationId, userId] of [[ids.org1, orgAdmin1.id], [ids.org2, orgAdmin2.id]]) {
    await prisma.organizationMember.upsert({
      where: { organizationId_userId: { organizationId, userId } },
      update: { roleId: orgRole.id, status: "active" },
      create: { organizationId, userId, roleId: orgRole.id, status: "active", joinedAt: new Date() },
    });
    await prisma.organizationSetting.upsert({
      where: { organizationId },
      update: { timezone: "Asia/Karachi", defaultMatchFormat: "T20" },
      create: { organizationId, timezone: "Asia/Karachi", defaultMatchFormat: "T20", settings: { locale: "en-PK" } },
    });
  }

  const tournaments = [
    { id: ids.tournament1, organizationId: ids.org1, name: "Lahore Summer T20 Cup 2027", slug: "lahore-summer-t20-cup-2027", format: "T20", createdBy: orgAdmin1.id, startDate: new Date("2027-03-01T00:00:00Z"), endDate: new Date("2027-03-20T00:00:00Z") },
    { id: ids.tournament2, organizationId: ids.org2, name: "Pakistan Emerging Teams Cup 2027", slug: "pakistan-emerging-teams-cup-2027", format: "T20", createdBy: orgAdmin2.id, startDate: new Date("2027-04-05T00:00:00Z"), endDate: new Date("2027-04-25T00:00:00Z") },
  ];
  for (const t of tournaments) {
    await prisma.tournament.upsert({
      where: { organizationId_slug: { organizationId: t.organizationId, slug: t.slug } },
      update: { name: t.name, status: "published", format: t.format },
      create: { ...t, status: "published", visibility: "public", ballType: "leather", genderCategory: "men", ageCategory: "open", description: "Seeded demo tournament. Fixtures and teams are sample data." },
    });
    await prisma.tournamentSetting.upsert({
      where: { tournamentId: t.id },
      update: { oversPerInnings: 20, playersPerSide: 11 },
      create: { tournamentId: t.id, oversPerInnings: 20, playersPerSide: 11, rules: { powerplayOvers: 6, pointsWin: 2, pointsTie: 1 } },
    });
  }

  const venues = [
    { id: ids.venue1, organizationId: ids.org1, name: "Lahore Sports Ground", address: "Ferozepur Road", city: "Lahore", country: "Pakistan", pitchType: "turf", capacity: 8000 },
    { id: ids.venue2, organizationId: ids.org2, name: "National Cricket Arena", address: "Stadium Road", city: "Karachi", country: "Pakistan", pitchType: "turf", capacity: 15000 },
  ];
  for (const v of venues) {
    await prisma.venue.upsert({ where: { id: v.id }, update: v, create: v });
  }

  // Link Team Manager to Lahore Cricket Association organization membership
  await prisma.organizationMember.upsert({
    where: { organizationId_userId: { organizationId: ids.org1, userId: teamManager1.id } },
    update: { roleId: teamManagerRole.id, status: "active" },
    create: { organizationId: ids.org1, userId: teamManager1.id, roleId: teamManagerRole.id, status: "active", joinedAt: new Date() },
  });

  // Six clubs and six tournament registrations (four in Tournament 1, two in Tournament 2).
  for (const t of teamRows) {
    await prisma.team.upsert({
      where: { id: t.id },
      update: { name: t.name, shortName: t.short, homeCity: t.city, organizationId: t.org },
      create: { id: t.id, organizationId: t.org, name: t.name, shortName: t.short, homeCity: t.city, createdBy: t.org === ids.org1 ? orgAdmin1.id : orgAdmin2.id, status: "active" },
    });
  }

  // Assign demo Team Manager to Lahore Lions
  await prisma.teamManager.upsert({
    where: { teamId_userId: { teamId: teamRows[0].id, userId: teamManager1.id } },
    update: { roleTitle: "Team Manager" },
    create: { teamId: teamRows[0].id, userId: teamManager1.id, roleTitle: "Team Manager" },
  });

  const playersByTeam = [];
  const firstNames = ["Ayaan", "Hamza", "Usman", "Bilal", "Zain", "Haris", "Saad", "Daniyal", "Rayan", "Fahad", "Ibrahim"];
  const lastNames = ["Khan", "Ahmed", "Malik", "Sheikh", "Qureshi", "Butt", "Raza", "Siddiqui", "Shah", "Mir"];
  let playerCounter = 1;
  for (const team of teamRows) {
    const teamPlayers = [];
    for (let i = 0; i < 11; i++) {
      const playerId = `90000000-0000-4000-8000-${String(playerCounter).padStart(12, "0")}`;
      const fullName = `${firstNames[(playerCounter - 1) % firstNames.length]} ${lastNames[(playerCounter - 1) % lastNames.length]}`;
      await prisma.player.upsert({
        where: { id: playerId },
        update: { fullName },
        create: {
          id: playerId, fullName, nationality: "Pakistani", gender: "male",
          dateOfBirth: new Date(`199${playerCounter % 10}-0${(playerCounter % 8) + 1}-15T00:00:00Z`),
          battingStyle: i % 2 === 0 ? "right_hand" : "left_hand",
          bowlingStyle: i % 3 === 0 ? "right_arm_fast" : (i % 3 === 1 ? "right_arm_offbreak" : "none"),
          playingRole: i === 0 ? "batter" : (i === 1 ? "bowler" : (i === 2 ? "all_rounder" : "wicketkeeper")),
        },
      });
      await prisma.teamPlayer.upsert({
        where: { id: `91000000-0000-4000-8000-${String(playerCounter).padStart(12, "0")}` },
        update: { teamId: team.id, playerId, jerseyNumber: i + 1, status: "active" },
        create: {
          id: `91000000-0000-4000-8000-${String(playerCounter).padStart(12, "0")}`,
          teamId: team.id, playerId, jerseyNumber: i + 1, joinedOn: new Date("2026-01-01T00:00:00Z"), status: "active",
        },
      });
      teamPlayers.push(playerId);
      playerCounter++;
    }
    playersByTeam.push(teamPlayers);
  }

  const memberships = [
    { tournamentId: ids.tournament1, teamId: teamRows[0].id, id: tournamentTeamIds[0] },
    { tournamentId: ids.tournament1, teamId: teamRows[1].id, id: tournamentTeamIds[1] },
    { tournamentId: ids.tournament1, teamId: teamRows[2].id, id: tournamentTeamIds[2] },
    { tournamentId: ids.tournament1, teamId: teamRows[3].id, id: tournamentTeamIds[3] },
    { tournamentId: ids.tournament2, teamId: teamRows[4].id, id: tournamentTeamIds[4] },
    { tournamentId: ids.tournament2, teamId: teamRows[5].id, id: tournamentTeamIds[5] },
  ];
  for (let i = 0; i < memberships.length; i++) {
    const m = memberships[i];
    await prisma.tournamentTeam.upsert({
      where: { tournamentId_teamId: { tournamentId: m.tournamentId, teamId: m.teamId } },
      update: { status: "active", seed: (i % 4) + 1 },
      create: { id: m.id, tournamentId: m.tournamentId, teamId: m.teamId, status: "active", seed: (i % 4) + 1, displayName: teamRows[i].name },
    });
  }

  const stageRows = [
    { id: ids.stage1, tournamentId: ids.tournament1, name: "Group Stage", stageType: "group", sequenceNo: 1, status: "active" },
    { id: ids.stage2, tournamentId: ids.tournament2, name: "League Stage", stageType: "league", sequenceNo: 1, status: "active" },
  ];
  for (const s of stageRows) {
    await prisma.tournamentStage.upsert({
      where: { tournamentId_sequenceNo: { tournamentId: s.tournamentId, sequenceNo: s.sequenceNo } },
      update: { name: s.name, stageType: s.stageType, status: s.status },
      create: s,
    });
  }
  const groupRows = [
    { id: ids.group1, tournamentId: ids.tournament1, name: "Group A", sortOrder: 1 },
    { id: ids.group2, tournamentId: ids.tournament2, name: "Group A", sortOrder: 1 },
  ];
  for (const g of groupRows) {
    await prisma.tournamentGroup.upsert({
      where: { tournamentId_name: { tournamentId: g.tournamentId, name: g.name } },
      update: { sortOrder: g.sortOrder },
      create: g,
    });
  }

  await prisma.tournamentVenue.upsert({
    where: { tournamentId_venueId: { tournamentId: ids.tournament1, venueId: ids.venue1 } },
    update: {}, create: { tournamentId: ids.tournament1, venueId: ids.venue1 },
  });
  await prisma.tournamentVenue.upsert({
    where: { tournamentId_venueId: { tournamentId: ids.tournament2, venueId: ids.venue2 } },
    update: {}, create: { tournamentId: ids.tournament2, venueId: ids.venue2 },
  });

  // Sample fixtures. Matches are scheduled and intentionally have no score/result yet.
  const fixtureRows = [
    { id: ids.match1, tournamentId: ids.tournament1, stageId: ids.stage1, groupId: ids.group1, matchNumber: 1, title: "Lahore Lions vs Karachi Kingsmen", teamAId: tournamentTeamIds[0], teamBId: tournamentTeamIds[1], venueId: ids.venue1, scheduledStart: new Date("2027-03-02T13:00:00Z"), matchFormat: "T20", oversPerInnings: 20, createdBy: orgAdmin1.id },
    { id: ids.match2, tournamentId: ids.tournament2, stageId: ids.stage2, groupId: ids.group2, matchNumber: 1, title: "Multan Mavericks vs Quetta Chargers", teamAId: tournamentTeamIds[4], teamBId: tournamentTeamIds[5], venueId: ids.venue2, scheduledStart: new Date("2027-04-06T13:00:00Z"), matchFormat: "T20", oversPerInnings: 20, createdBy: orgAdmin2.id },
  ];
  for (const m of fixtureRows) {
    await prisma.match.upsert({
      where: { id: m.id },
      update: { title: m.title, status: "scheduled", scheduledStart: m.scheduledStart },
      create: { ...m, status: "scheduled" },
    });
  }

  // Playing squads for the two fixtures: first 11 players of each participating team.
  const squads = [
    { matchId: ids.match1, tournamentTeamId: tournamentTeamIds[0], players: playersByTeam[0] },
    { matchId: ids.match1, tournamentTeamId: tournamentTeamIds[1], players: playersByTeam[1] },
    { matchId: ids.match2, tournamentTeamId: tournamentTeamIds[4], players: playersByTeam[4] },
    { matchId: ids.match2, tournamentTeamId: tournamentTeamIds[5], players: playersByTeam[5] },
  ];
  for (const s of squads) {
    for (let i = 0; i < s.players.length; i++) {
      await prisma.matchSquad.upsert({
        where: { matchId_teamId_playerId: { matchId: s.matchId, teamId: s.tournamentTeamId, playerId: s.players[i] } },
        update: { isPlayingXi: i < 11, isCaptain: i === 0, isWicketkeeper: i === 3 },
        create: { matchId: s.matchId, teamId: s.tournamentTeamId, playerId: s.players[i], isPlayingXi: i < 11, isCaptain: i === 0, isWicketkeeper: i === 3 },
      });
    }
  }

  console.log("Seed completed.");
  console.log("Super Admin: superadmin@cricket.test (dev password configured in seed)");
  console.log("Organization Admins: lahore.admin@cricket.test, events.admin@cricket.test");
  console.log("Team Manager (Lahore Lions): manager.lions@cricket.test");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

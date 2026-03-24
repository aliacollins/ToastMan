import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/toastman" });
const prisma = new PrismaClient({ adapter });

async function main() {
  // Find or create test user
  let user = await prisma.user.findUnique({ where: { email: "test@example.com" } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        email: "test@example.com",
        name: "Test User",
        passwordHash: await bcrypt.hash("password123", 12),
      },
    });
    console.log("Created user:", user.email);
  } else {
    console.log("Using existing user:", user.email);
  }

  // Create monitors pointing at real public APIs
  const monitors = [
    {
      name: "JSONPlaceholder - Posts",
      url: "https://jsonplaceholder.typicode.com/posts/1",
      method: "GET" as const,
      interval: 300,
      timeout: 15,
      expectedStatus: 200,
    },
    {
      name: "HTTPBin - GET",
      url: "https://httpbin.org/get",
      method: "GET" as const,
      interval: 300,
      timeout: 15,
      expectedStatus: 200,
    },
    {
      name: "HTTPBin - Status 200",
      url: "https://httpbin.org/status/200",
      method: "GET" as const,
      interval: 600,
      timeout: 10,
      expectedStatus: 200,
    },
    {
      name: "GitHub API - Zen",
      url: "https://api.github.com/zen",
      method: "GET" as const,
      interval: 600,
      timeout: 10,
      expectedStatus: 200,
    },
    {
      name: "Cat Facts API",
      url: "https://catfact.ninja/fact",
      method: "GET" as const,
      interval: 300,
      timeout: 10,
      expectedStatus: 200,
    },
    {
      name: "Fake Down Monitor",
      url: "https://httpbin.org/status/500",
      method: "GET" as const,
      interval: 300,
      timeout: 10,
      expectedStatus: 200, // Will report DOWN since it returns 500
    },
  ];

  for (const m of monitors) {
    const existing = await prisma.monitor.findFirst({
      where: { userId: user.id, name: m.name },
    });
    if (existing) {
      console.log("  Monitor exists:", m.name);
      continue;
    }
    await prisma.monitor.create({
      data: { userId: user.id, ...m, isActive: true },
    });
    console.log("  Created monitor:", m.name);
  }

  // Seed some fake check history for each monitor
  const allMonitors = await prisma.monitor.findMany({ where: { userId: user.id } });
  const now = Date.now();

  for (const monitor of allMonitors) {
    const existingChecks = await prisma.monitorCheck.count({ where: { monitorId: monitor.id } });
    if (existingChecks > 0) {
      console.log("  Checks exist for:", monitor.name);
      continue;
    }

    const isFakeDown = monitor.name.includes("Fake Down");
    const checks = [];

    // Generate 48 hours of checks at ~5min intervals
    for (let i = 0; i < 576; i++) {
      const timeOffset = i * 5 * 60 * 1000; // 5 min intervals
      const createdAt = new Date(now - timeOffset);

      // Most checks are UP, some random DOWN for realism
      const isDown = isFakeDown
        ? Math.random() > 0.3 // Fake down: 70% down
        : Math.random() > 0.97; // Normal: 3% down

      checks.push({
        monitorId: monitor.id,
        status: isDown ? "DOWN" as const : "UP" as const,
        responseTime: isDown
          ? Math.floor(Math.random() * 5000) + 5000
          : Math.floor(Math.random() * 300) + 50,
        statusCode: isDown ? (isFakeDown ? 500 : 0) : 200,
        error: isDown ? (isFakeDown ? "Expected 200, got 500" : "Connection timeout") : null,
        createdAt,
      });
    }

    await prisma.monitorCheck.createMany({ data: checks });

    // Update monitor status based on latest check
    const latest = checks[0];
    await prisma.monitor.update({
      where: { id: monitor.id },
      data: {
        lastStatus: latest.status,
        lastCheckedAt: latest.createdAt,
      },
    });

    console.log(`  Seeded ${checks.length} checks for:`, monitor.name);
  }

  // Create alert channels
  const channels = [
    { name: "Email Alerts", type: "EMAIL" as const, config: { email: "test@example.com" } },
    { name: "Slack #alerts", type: "SLACK" as const, config: { webhookUrl: "https://hooks.slack.com/services/T00/B00/xxx" } },
    { name: "Discord Alerts", type: "DISCORD" as const, config: { webhookUrl: "https://discord.com/api/webhooks/123/abc" } },
  ];

  for (const ch of channels) {
    const existing = await prisma.alertChannel.findFirst({
      where: { userId: user.id, name: ch.name },
    });
    if (!existing) {
      await prisma.alertChannel.create({
        data: { userId: user.id, ...ch },
      });
      console.log("  Created alert channel:", ch.name);
    }
  }

  // Create collections with sample requests
  const collections = [
    {
      name: "HTTPBin Tests",
      description: "Test various HTTP methods and responses",
      requests: [
        { name: "GET Request", url: "https://httpbin.org/get", method: "GET" as const, sortOrder: 0 },
        { name: "POST JSON", url: "https://httpbin.org/post", method: "POST" as const, sortOrder: 1, body: { message: "hello", count: 42 } },
        { name: "PUT Update", url: "https://httpbin.org/put", method: "PUT" as const, sortOrder: 2, body: { updated: true } },
        { name: "DELETE Item", url: "https://httpbin.org/delete", method: "DELETE" as const, sortOrder: 3 },
        { name: "Custom Headers", url: "https://httpbin.org/headers", method: "GET" as const, sortOrder: 4, headers: { "X-Custom": "toastman", "Accept": "application/json" } },
        { name: "Delayed Response (2s)", url: "https://httpbin.org/delay/2", method: "GET" as const, sortOrder: 5 },
      ],
    },
    {
      name: "JSONPlaceholder CRUD",
      description: "Full CRUD against JSONPlaceholder fake REST API",
      requests: [
        { name: "List Posts", url: "https://jsonplaceholder.typicode.com/posts", method: "GET" as const, sortOrder: 0 },
        { name: "Get Post #1", url: "https://jsonplaceholder.typicode.com/posts/1", method: "GET" as const, sortOrder: 1 },
        { name: "Create Post", url: "https://jsonplaceholder.typicode.com/posts", method: "POST" as const, sortOrder: 2, body: { title: "New Post", body: "Hello from Toastman", userId: 1 } },
        { name: "Update Post #1", url: "https://jsonplaceholder.typicode.com/posts/1", method: "PUT" as const, sortOrder: 3, body: { title: "Updated", body: "Modified", userId: 1 } },
        { name: "Delete Post #1", url: "https://jsonplaceholder.typicode.com/posts/1", method: "DELETE" as const, sortOrder: 4 },
        { name: "List Comments", url: "https://jsonplaceholder.typicode.com/posts/1/comments", method: "GET" as const, sortOrder: 5 },
        { name: "List Users", url: "https://jsonplaceholder.typicode.com/users", method: "GET" as const, sortOrder: 6 },
      ],
    },
    {
      name: "Public APIs",
      description: "Various free public APIs to explore",
      requests: [
        { name: "Cat Fact", url: "https://catfact.ninja/fact", method: "GET" as const, sortOrder: 0 },
        { name: "Random Dog", url: "https://dog.ceo/api/breeds/image/random", method: "GET" as const, sortOrder: 1 },
        { name: "Dad Joke", url: "https://icanhazdadjoke.com/", method: "GET" as const, sortOrder: 2, headers: { Accept: "application/json" } },
        { name: "IP Info", url: "https://ipapi.co/json/", method: "GET" as const, sortOrder: 3 },
        { name: "GitHub Zen", url: "https://api.github.com/zen", method: "GET" as const, sortOrder: 4 },
        { name: "Bitcoin Price", url: "https://api.coindesk.com/v1/bpi/currentprice.json", method: "GET" as const, sortOrder: 5 },
      ],
    },
  ];

  for (const col of collections) {
    const existing = await prisma.collection.findFirst({
      where: { userId: user.id, name: col.name },
    });
    if (existing) {
      console.log("  Collection exists:", col.name);
      continue;
    }
    const collection = await prisma.collection.create({
      data: {
        userId: user.id,
        name: col.name,
        description: col.description,
      },
    });
    for (const req of col.requests) {
      await prisma.request.create({
        data: {
          collectionId: collection.id,
          name: req.name,
          url: req.url,
          method: req.method,
          sortOrder: req.sortOrder,
          headers: "headers" in req ? req.headers : undefined,
          body: "body" in req ? req.body : undefined,
        },
      });
    }
    console.log(`  Created collection: ${col.name} (${col.requests.length} requests)`);
  }

  // Create environments
  const envs = [
    {
      name: "Development",
      variables: {
        base_url: "https://httpbin.org",
        api_key: "dev-key-12345",
        timeout: "5000",
      },
    },
    {
      name: "Staging",
      variables: {
        base_url: "https://jsonplaceholder.typicode.com",
        api_key: "staging-key-67890",
        timeout: "10000",
      },
    },
  ];

  for (const env of envs) {
    const existing = await prisma.environment.findFirst({
      where: { userId: user.id, name: env.name },
    });
    if (!existing) {
      await prisma.environment.create({
        data: { userId: user.id, name: env.name, variables: env.variables },
      });
      console.log("  Created environment:", env.name);
    }
  }

  console.log("\nSeed complete!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

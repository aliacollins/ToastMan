import Link from "next/link";
import { Activity, Send, Bell, Globe, Check, Server, Github } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950">
      {/* Navigation */}
      <nav className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Toastman
          </span>
          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
            >
              Sign up
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-6 py-24 text-center">
        <h1 className="mx-auto max-w-3xl text-5xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-6xl">
          Open-source API monitoring & testing
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          Monitor your APIs, test endpoints, and get instant alerts when things go down.
          100% open source, self-hostable, and free forever.
        </p>
        <div className="mt-10 flex items-center justify-center gap-4">
          <Link
            href="/signup"
            className="rounded-lg bg-zinc-900 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
          >
            Get Started
          </Link>
          <a
            href="#self-host"
            className="rounded-lg border border-zinc-300 px-6 py-3 text-sm font-semibold text-zinc-700 shadow-sm hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            Self-Host
          </a>
        </div>
      </section>

      {/* Features Grid */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-center text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Everything you need to keep your APIs healthy
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-zinc-600 dark:text-zinc-400">
          A complete toolkit for monitoring, testing, and managing your API infrastructure.
        </p>
        <div className="mt-16 grid gap-8 sm:grid-cols-2">
          <FeatureCard
            icon={<Activity className="h-6 w-6" />}
            title="API Monitoring"
            description="Monitor endpoints with customizable intervals and get alerts when they go down. Track response times, status codes, and uptime history."
          />
          <FeatureCard
            icon={<Send className="h-6 w-6" />}
            title="API Testing"
            description="Postman-like request builder with environments, collections, and history. Test your endpoints without leaving the browser."
          />
          <FeatureCard
            icon={<Bell className="h-6 w-6" />}
            title="Instant Alerts"
            description="Email, Slack, Discord, and webhook notifications for downtime. Get notified the moment something goes wrong."
          />
          <FeatureCard
            icon={<Globe className="h-6 w-6" />}
            title="Status Pages"
            description="Beautiful public status pages for your users. Keep your customers informed with real-time uptime data."
          />
        </div>
      </section>

      {/* Open Source Section */}
      <section className="border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="text-center text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Free and open source
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-zinc-600 dark:text-zinc-400">
            No limits, no tiers, no hidden fees. Every feature is available to everyone.
          </p>
          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:mx-auto lg:max-w-4xl">
            <div className="flex flex-col rounded-2xl border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex items-center gap-3">
                <Server className="h-6 w-6 text-zinc-900 dark:text-white" />
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Self-Host</h3>
              </div>
              <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
                Run on your own infrastructure. Full control over your data.
              </p>
              <ul className="mt-6 flex flex-col gap-3 text-sm text-zinc-600 dark:text-zinc-400">
                <FeatureItem>Unlimited monitors</FeatureItem>
                <FeatureItem>All alert channels (Email, Slack, Discord, Webhook)</FeatureItem>
                <FeatureItem>10-second minimum intervals</FeatureItem>
                <FeatureItem>365 days check history</FeatureItem>
                <FeatureItem>Unlimited collections & status pages</FeatureItem>
                <FeatureItem>Docker one-command deploy</FeatureItem>
              </ul>
            </div>
            <div className="flex flex-col rounded-2xl border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex items-center gap-3">
                <Github className="h-6 w-6 text-zinc-900 dark:text-white" />
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Open Source</h3>
              </div>
              <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
                MIT licensed. Fork it, modify it, make it yours.
              </p>
              <ul className="mt-6 flex flex-col gap-3 text-sm text-zinc-600 dark:text-zinc-400">
                <FeatureItem>Full source code access</FeatureItem>
                <FeatureItem>No vendor lock-in</FeatureItem>
                <FeatureItem>Community-driven development</FeatureItem>
                <FeatureItem>Extend and customize freely</FeatureItem>
                <FeatureItem>PostgreSQL + Redis stack</FeatureItem>
                <FeatureItem>Built with Next.js, Prisma, Tailwind</FeatureItem>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Self-Host Section */}
      <section
        id="self-host"
        className="border-t border-zinc-200 dark:border-zinc-800"
      >
        <div className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="text-center text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Self-host in seconds
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-zinc-600 dark:text-zinc-400">
            Run Toastman on your own infrastructure with a single command.
            Full control over your data, no vendor lock-in.
          </p>
          <div className="mx-auto mt-12 max-w-2xl">
            <div className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-950 dark:border-zinc-800">
              <div className="flex items-center gap-2 border-b border-zinc-800 px-4 py-3">
                <div className="h-3 w-3 rounded-full bg-red-500" />
                <div className="h-3 w-3 rounded-full bg-yellow-500" />
                <div className="h-3 w-3 rounded-full bg-green-500" />
                <span className="ml-2 text-xs text-zinc-500">terminal</span>
              </div>
              <div className="p-6 space-y-2">
                <code className="block text-sm text-green-400">
                  <span className="text-zinc-500">$</span> git clone https://github.com/your-org/toastman.git
                </code>
                <code className="block text-sm text-green-400">
                  <span className="text-zinc-500">$</span> cd toastman && cp .env.example .env
                </code>
                <code className="block text-sm text-green-400">
                  <span className="text-zinc-500">$</span> docker-compose up
                </code>
              </div>
            </div>
            <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
              That&apos;s it. PostgreSQL, Redis, the web app, and the background worker --
              all configured and ready to go.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <span className="text-sm font-semibold text-zinc-900 dark:text-white">
              Toastman
            </span>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Open-source API monitoring & testing platform.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-white">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-semibold text-zinc-900 dark:text-white">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">{description}</p>
    </div>
  );
}

function FeatureItem({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3">
      <Check className="h-4 w-4 flex-shrink-0 text-zinc-900 dark:text-white" />
      <span>{children}</span>
    </li>
  );
}

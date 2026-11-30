# AI Usage

I used AI heavily on this assignment, and most of the code was written by an AI coding agent. This file says what I used, what I did myself, and where the AI got things wrong.

## Tools

* **Claude (chat):** I used it to break down the assignment, plan the phases, write the prompts I gave to the coding agent, review each phase's output, and help me debug deployment.
* **Antigravity (AI coding agent):** It wrote the Django API, the React UI, the tests and the first drafts of the docs, and ran the verification commands.

## How I worked

I split the work into phases: API foundation, auth and endpoints, backend tests and hardening, UI scaffold, load/unload/dashboard/users, Playwright tests, deployment, then docs. For each phase I gave the agent a prompt, then read its output and checked it before moving on. I did not commit anything until I had looked at the result.

## What I did myself

* Set up Python, Node and Git on my machine, created the two repos, and connected them to GitHub.
* Ran the API and the UI locally in separate terminals, logged in as all three roles, and clicked through the load, unload, dashboard and user pages.
* Created the Render database, API web service and static site, entered the environment variables, chose the hosted demo passwords, and set the rewrite rule.
* Tested the live site in the browser for all three roles.

## Things the AI got wrong, or that I caught

1. **Python version.** The installer gave me Python 3.15. Django and its packages are better tested on 3.13, so I installed 3.13 and used it for the project.
2. **Seed data (review of phase 1).** Re-running `seed\_demo` could bring back a pallet someone had unloaded, an in-stock pallet could exist without a location, and a fake system user was being created. All three were fixed in phase 2.
3. **Login rate limit (review of phase 2).** 20 logins a minute was too low for a test suite that logs in many times from one IP. It is now configurable and defaults to 120.
4. **Stale chart on the hosted demo.** The seeded history would have gone out of date with no cron job on a free host. The API now fills missing days from the pallet load and unload times.
5. **Last-admin check.** The agent tested it as if it worked, but the self-protection rules always fire first, so the API cannot reach it. I kept it as a safety net and said so in `DESIGN.md`.
6. **Two servers on port 8000.** Logins failed locally even though seeding had worked. `netstat` showed two processes listening on port 8000, so I stopped both and started one server with an absolute database path.
7. **Render ran the wrong commands.** My first deploy failed with `No module named 'app'`, because the build and start commands I meant to set had not been saved and Render used its defaults. I fixed them in the service settings. Free web services have no pre-deploy step, so migrations and `seed\_demo` run in the start command.
8. **Deep links returned 404.** The agent added a `\_redirects` file, but Render does not use it. I added a `/\*` to `/index.html` rewrite rule in the Render dashboard and checked that `/dashboard` returns 200.
9. **Bugs the tests exposed in the UI.** The browser's built-in validation blocked the form before our own validation ran (fixed with `noValidate`). Background polling cleared the error message in the load dialog. Some tests read the map counts before they had loaded.
10. **Overclaiming in the first docs.** The agent's first draft of the docs described a shuttle dispatch feature and a clean-clone check that did not exist or had not been done. I removed those claims.

## Known limits

* The free Render API sleeps after 15 minutes and can take about a minute to wake up.
* The free Render database expires 30 days after creation.
* The Playwright tests run on Chromium only, and I have not load-tested the system.

## Responsibility

I am responsible for everything in these repos. I used AI to build it quickly, and I can explain how the main parts work: the database rules, the role checks, the history chart and the polling. If I am asked about a part I am less sure of, I will say so.

Name: Mahesh Rajendra Patil
Date: 30/11/2026


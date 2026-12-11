# Linkly

Linkly shortens URLs and records clicks. You can make a guest link from the home page without creating an account. Create an account if you want a private list of links and access to their analytics.

The app is a Java 21 / Spring Boot service. PostgreSQL stores accounts, links, and click events; Flyway applies database changes when the app starts. Redirect lookups use Caffeine by default, or Redis when configured. Click events are recorded asynchronously.

## Run it locally

The easiest way is Docker Compose. Install Docker Desktop, then from the project folder run:

```powershell
Copy-Item .env.example .env
```

Open `.env` and replace both placeholder values with local secrets. `JWT_SECRET` must be at least 32 characters. Then start the app and its database and cache:

```powershell
docker compose up --build
```

Open [http://localhost:8080](http://localhost:8080). The API reference is at [http://localhost:8080/swagger-ui/index.html](http://localhost:8080/swagger-ui/index.html). Stop the services with `Ctrl+C`; run `docker compose down` to remove the containers. The named database and Redis volumes keep their data.

To run Spring Boot directly, use Java 21 and Maven, and point the app at a local PostgreSQL database. Set `DATABASE_URL`, `DATABASE_USER`, `DATABASE_PASSWORD`, and a `JWT_SECRET` before running:

```powershell
$env:DATABASE_URL = 'jdbc:postgresql://localhost:5432/linkly'
$env:DATABASE_USER = 'linkly'
$env:DATABASE_PASSWORD = 'your-local-password'
$env:JWT_SECRET = 'replace-with-a-random-secret-of-at-least-32-bytes'
mvn spring-boot:run
```

The direct Maven setup uses Caffeine unless `CACHE_TYPE=redis` is set. Flyway creates or updates the schema at startup.

## Using the app

Paste an HTTP or HTTPS URL into the home page and choose **Create short link**. An alias and expiration time are optional. Guest links are limited to 20 creations per minute per IP address and are not attached to an account, so they won’t appear in a personal link list.

For links you want to manage, choose **Sign in** and create an account. The workspace lets you make links, copy them, page through your list, and view click totals and recent daily counts. Account link creation is limited to 20 per user per minute. Link statistics are private to the owner.

The main API routes are:

| Method | Route | Use |
| --- | --- | --- |
| `POST` | `/api/links/guest` | Create a link without an account |
| `POST` | `/api/auth/register` | Create an account and receive a JWT |
| `POST` | `/api/auth/login` | Sign in and receive a JWT |
| `POST` | `/api/links` | Create an account-owned link |
| `GET` | `/api/links` | List your links |
| `GET` | `/api/links/{code}/stats` | Read clicks, unique visitors, and daily counts |
| `GET` | `/api/links/{code}/browsers` | Read browser counts |
| `GET` | `/api/links/{code}/devices` | Read device counts |
| `GET` | `/api/links/{code}/referrers` | Read referrer counts |
| `GET` | `/{code}` | Redirect to the destination |

Active links return `302`. An unknown code returns `404`; an expired link returns `410`. The browser stores the login token in local storage and removes it when you sign out.

## Configuration

The app reads its database, JWT, public URL, port, rate limit, and cache settings from environment variables. Render uses its external service URL to build short links and its PostgreSQL connection string for storage. Flyway applies new migrations, including the migration that allows anonymous links. Set production secrets in the hosting provider rather than committing them to this repository.

# Linkly

Linkly is a Spring Boot URL-shortening API with a small browser frontend. The public home page at `/` lets visitors create anonymous short links without an account and links directly to the API docs. Sign in or create an account to keep links in a personal workspace and view private analytics. Swagger UI is available at `/swagger-ui/index.html`.

## Run locally

Start the services with Docker Compose after configuring `.env`, or run the Spring Boot app with Java 21 and Maven against PostgreSQL. The application listens on port `8080` by default. The frontend is served by Spring Boot from `src/main/resources/static` and uses the existing JSON API; no separate Node build step is required.

Authenticated requests use the JWT returned by registration or login. The frontend stores that token in the browser's local storage and removes it when you sign out. Guest links are not attached to an account; creation is limited per IP. Avoid using a shared browser profile on an untrusted computer.


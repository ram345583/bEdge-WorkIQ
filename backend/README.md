# bEdge WorkIQ — Spring Boot + MySQL Backend

Production REST API for **bEdge WorkIQ** built with Java 21, Spring Boot 3.4, Spring Data JPA, Spring Security (JWT + BCrypt), and MySQL 8.

## Prerequisites
- Java 21+
- Maven 3.9+
- MySQL 8.0+

## Database Setup
```sql
CREATE DATABASE bedge_workiq CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## Environment Variables
Configure the following environment variables before running:
- `DB_URL` (default: `jdbc:mysql://localhost:3306/bedge_workiq?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata`)
- `DB_USERNAME`
- `DB_PASSWORD`
- `JWT_SECRET` (minimum 32 characters)
- `ADMIN_PASSCODE` (initial admin password for `vinod.mishra@bedgetechinc.com`, optional if claiming via `/api/auth/setup`)
- `CORS_ALLOWED_ORIGINS` (default: `http://localhost:3000`)

## Run Locally
```bash
cd backend
mvn spring-boot:run
```

Then set `SPRING_API_URL=http://localhost:8080` in the root `.env` to proxy `/api/*` requests from the React frontend directly to Spring Boot.

# MediChannel

## Project Overview

MediChannel is a web-based healthcare appointment and consultation
management system designed to connect patients, doctors, managers
and administrators through a secure digital platform.

## Main Features

- Patient registration and authentication
- Role-based dashboards and access control
- Doctor and specialisation management
- Physical and online appointment booking
- Session and room management
- Queue management
- Online consultations
- Notifications and feedback
- Medical records
- Administrative audit logs

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | Next.js, TypeScript, Tailwind CSS |
| Backend | Java 21, Spring Boot |
| Database | PostgreSQL |
| ORM | Spring Data JPA, Hibernate |
| Authentication | JWT, Spring Security |
| Encryption | AES-256-GCM |
| Lookup Hashing | HMAC-SHA256 |
| Password Hashing | BCrypt |
| Real-time Communication | WebSocket |
| Version Control | Git and GitHub |

## System Architecture

Browser → Next.js Frontend → Spring Boot REST API → PostgreSQL

## User Roles

- Admin
- Manager
- Doctor
- Patient (Customer)

## Local Setup

### Prerequisites

- Java 21
- Node.js and npm
- PostgreSQL
- Git
- Maven or Maven Wrapper

### Clone Repository

```bash
git clone https://github.com/sis24b205-png/MediChannel.git
cd MediChannel
```

### Database Setup

Follow the instructions in database/README.md to configure
the PostgreSQL database and execute the required SQL scripts.

### Backend Configuration

Configure the following environment variables securely:

- DB_PASSWORD
- MEDICHANNEL_AES_KEY
- MEDICHANNEL_HMAC_KEY
- MEDICHANNEL_JWT_KEY

Each security key must be a Base64-encoded 32-byte key.

### Run Backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Local backend: http://localhost:8080

### Run Frontend

From the project root, configure BACKEND_API_URL in .env.local
to point to the backend URL.

```bash
npm install
npm run dev
```

Local frontend: http://localhost:3000

## Cloud Deployment

- Frontend: Netlify
- Backend: Railway
- Database: Neon PostgreSQL

Live application:
https://medichannel-frontend.netlify.app/

## Security

The system implements JWT authentication, role-based access
control, AES-256-GCM data encryption, HMAC-SHA256 lookup hashing,
BCrypt password hashing, input validation and audit logging.

Passwords, database credentials and encryption keys must never
be committed to the repository.

## Team Contributions

- Kalaiarasi: Group Leader, Backend Development and System Integration
- Hana: Frontend Development
- Harini: Database Design and Development

## Academic Project

University of Vocational Technology, Sri Lanka.
B.Tech in Software Systems and Intelligence.
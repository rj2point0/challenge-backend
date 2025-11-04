# Event Management System

This is a Node.js Fastify project for an event management system.

## Getting Started

### Prerequisites

* Node.js

### Installation

```
npm i
```

## Usage

```
npm start
```

## API Endpoints

* `GET /getUsers`: Get all users.
* `GET /getEvents`: Get all events.
* `GET /getEventsByUserId/:id`: Get all events for a specific user.
* `POST /addEvent`: Add a new event.
  * Payload: 
    ```json
    {
      "name": "My Event",
      "userId": "1"
    }
    ```

## Tech Stack & Configuration

* **Node.js**: JavaScript runtime environment.
* **Fastify**: Fast and low overhead web framework.
* **ESLint**: Pluggable and configurable linter tool for identifying and reporting on patterns in JavaScript.
* **Prettier**: Opinionated code formatter.
* **.env**: Loads environment variables from a `.env` file.

---

## Solution Design Choices

This section documents the key decisions made to fulfill the challenge requirements.

### Task 1: Project Configuration

The repository was configured to be production-ready:

* **ESLint & Prettier**: Added to enforce a consistent code style (Prettier) and automatically find syntax errors or bad practices (ESLint). This is crucial for team collaboration and code maintainability.
* **dotenv (.env)**: Used to manage environment variables. This follows security best practices by separating configuration (like API URLs) from the source code, preventing secrets from being leaked into Git.
* **.gitignore**: A standard Node.js `.gitignore` was added to ensure dependencies (`node_modules`), logs, and environment files (`.env`) are not committed to the repository.

### Task 2: Performance (/getEventsByUserId)

* **Problem Identified**: The route was suffering from a classic **N+1 query problem**. It was fetching a list of event IDs and then `await`ing a `fetch` for each individual event inside a `for` loop. This meant 10 events with a 1-second delay would take 10 seconds.
* **Solution**: The code was refactored to use `Promise.all()`. This executes all the event-detail `fetch` calls in **parallel**. The total wait time is now only as long as the single slowest request (e.g., 1 second), not the sum of all requests.

### Task 3: Resilience (/addEvent)

* **Problem Identified**: The external `/addEvent` API was unreliable and failed under load. This would cause our service to fail as well.
* **Solution**: The **Circuit Breaker** design pattern was implemented from scratch (as required by the challenge).
    * A custom `circuitBreaker.js` module was created to track failures.
    * If 3 failures occur in a 30-second window, the circuit "trips" (moves to an `OPEN` state).
    * In the `OPEN` state, all new requests are immediately rejected for 30 seconds. This gives the external service time to recover and protects our application from waiting on a known-failing service.
    * After 30 seconds, the circuit moves to `HALF_OPEN`, allowing one "test" request. If it succeeds, the circuit `CLOSES`. If it fails, it re-opens.
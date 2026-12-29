# Parkline · Parking Slot Booking System

**React.js · Java 17 · Spring Boot · REST APIs · Spring Data JPA · MySQL**

Choose a space on a garage map, see the fee before reserving and cancel a future booking from the same browser. The server checks availability again when you book, so two drivers can’t reserve the same space for overlapping times.

[**Run locally**](#run-locally) · [Mobile preview](docs/mobile.png) · [Booking service](backend/src/main/java/dev/parkline/BookingService.java) · [Test results](https://github.com/dhakshiii/parking-slot-booking-system/actions/workflows/checks.yml)

![Parkline shows nine free spaces. A03 is selected for a two-hour stay at ₹40 an hour.](docs/desktop.png)

## Try a booking

1. Leave the arrival at the next half hour. Select **A06**, an EV space, and choose **1 hr 30 min**.
2. Check the **₹120** estimate. EV spaces cost ₹60 per started hour. Standard spaces cost ₹40.
3. Enter the fictional plate `TN 00 AB 1234` and select **Reserve A06**.
4. Reload and open **My bookings**. Cancel the reservation, confirm and check that A06 is available again.

This portfolio version uses a sample garage with twelve spaces. The default demo starts with three short reservations. Times use India Standard Time. The app accepts common state registration and BH plate formats for demonstration, with arrivals up to 30 days ahead and stays of up to 12 hours.

## How double bookings are handled

A free space on the screen can become occupied before the driver clicks **Reserve**. The [service](backend/src/main/java/dev/parkline/BookingService.java) locks that space’s row inside a transaction. It then checks for other reservations where `existing.start < requested.end` and `existing.end > requested.start`.

A reservation ending at 11 am leaves the space open for an 11 am arrival. An overlapping request gets **HTTP 409** and the React app refreshes the map. The [two-writer test](backend/src/test/java/dev/parkline/BookingTest.java) starts two requests together and checks for exactly one success.

## Run locally

Install JDK 17, Maven 3.9 and Node.js 22.12 or newer. From the repository root, use two terminals.

**API** · The default profile uses an in-memory H2 database. Restarting the server resets the demo.

```sh
cd backend
mvn spring-boot:run
```

**React client** · Vite forwards `/api` to port 8080.

```sh
cd frontend
npm install
npm run dev
```

Open [localhost:5173](http://localhost:5173). Use one browser session throughout. A session cookie gives access to its reservations. When that session expires, the browser loses access to them.

<details>
<summary><b>Use MySQL for persistent bookings</b></summary>

Create an empty `parkline` database on MySQL 8.4 and a local user with rights to that database. Set `DB_USER` and `DB_PASSWORD` in your shell or development environment. Override `DB_URL` if your database is elsewhere. The [MySQL profile](backend/src/main/resources/application-mysql.properties) defaults to `jdbc:mysql://localhost:3306/parkline`.

```sh
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=mysql
```

The app creates tables for local development and seeds the spaces on first start. It skips the sample bookings in this profile. Use a separate disposable database when running tests.

</details>

## REST API

| Method and route | Behaviour |
| --- | --- |
| `GET /api/slots?start=…&end=…` | Returns each space, category, hourly rate and availability for the requested interval. |
| `POST /api/bookings` | Accepts JSON with `slot`, `vehicle`, `start` and `end`. Returns a ticket and the server-calculated fee. |
| `GET /api/bookings` | Lists reservations belonging to the current session. |
| `DELETE /api/bookings/{id}` | Cancels a future reservation for its owner and keeps the cancelled ticket in the history. |

Use local ISO date and time strings such as `YYYY-MM-DDTHH:mm`. Send the same session cookie on subsequent requests. The server validates dates and plates, calculates fees in whole rupees and rejects an attempt to cancel another session’s booking.

## Tests

| Check | Command | Coverage |
| --- | --- | --- |
| [Spring Boot](backend/src/test/java/dev/parkline/BookingTest.java) | `mvn test` in `backend` | Time boundaries, fee rounding, ownership, overlapping requests and cancellation. CI runs these on H2 and MySQL. |
| [Jest and React Testing Library](frontend/test/booking.test.jsx) | `npm test` in `frontend` | Plate validation, midnight rollover, conflict recovery and booking history. |
| [Chrome](frontend/test/reserve.mjs) | `npm run test:browser` in `frontend` | Desktop and mobile layouts, booking, reload and cancellation against the running API. |

For the browser test, start a fresh default API, install Chrome and run `npm run build` followed by `npx vite preview --host 127.0.0.1 --port 4173` in the frontend directory. Run the test in another terminal. The [workflow](.github/workflows/checks.yml) also captures both previews.

**Demo scope** · Use fictional plates. This is a session-based prototype with sample rates. It does not process payments, verify ownership of a vehicle or control a physical garage.

---

[GitHub profile](https://github.com/dhakshiii) · [InvoiceFlow](https://github.com/dhakshiii/InvoiceFlow#readme) · [Document Management Dashboard](https://github.com/dhakshiii/sws-ai#readme)

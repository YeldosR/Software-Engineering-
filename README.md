# Smart Campus — Room Availability Checker

**Software Engineering — Practice Work #11**

**Topic:** AI-driven Software Engineering

## About the Project

Smart Campus Room Availability Checker is a React and TypeScript application that helps students check whether a campus room is available for a selected date and time.

The application checks room availability using room information and existing booking data. It also provides an explanation of the result to help users understand why a room is available or unavailable.

## Main Features

- Select a campus room.
- Select a date and time interval.
- Check room availability.
- Detect overlapping bookings.
- Validate time intervals.
- Reject booking requests longer than 120 minutes.
- Display clear validation messages.
- Explain availability results in simple language.
- Handle explanation errors using a safe fallback message.

## AI-driven Features

- Generate explanations for availability results.
- Identify common reasons why a room is unavailable.
- Validate explanation input and output.
- Handle adapter errors and timeouts.
- Use a fallback explanation when the AI explanation process fails.

## Technologies

- React
- TypeScript
- Vite
- Tailwind CSS
- Vitest
- React Testing Library

## Testing

The project includes unit tests and component tests.

**Latest test results:**
- 4 test files passed.
- 131 tests passed.

Run the tests:

```bash
npm test
```

## Run the Project

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

---

**Course:** Software Engineering  
**Practice Work:** #11
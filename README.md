# Campus Navigator (ready-to-run starter)

This version connects a frontend to a Node.js + Express backend. It stores data in `backend/data/campus.json` so it persists after the server restarts. It includes faculty cabin/building/floor, timetable periods, current timetable-based availability, faculty/subject/classroom search, and campus locations.

## Requirements
- Node.js installed
- VS Code

## Run on Windows PowerShell
1. Open this extracted `Campus-Navigator-Ready` folder in VS Code.
2. Open Terminal > New Terminal.
3. Run:
   ```powershell
   cd backend
   npm.cmd install
   npm.cmd start
   ```
4. Open this address in your browser:
   http://localhost:5000

Do not open `frontend/index.html` directly. Open the localhost address above so the frontend can call the backend.

## Demo data
The names, rooms, cabin numbers and timetable entries in `backend/data/campus.json` are fictional sample data. Replace them with verified information from your own college. The sample timetable only includes Monday and Tuesday entries.

## Features
- Search faculty by name, department, designation, cabin, building, floor, subject, classroom or day.
- Faculty profile with cabin number, building, floor and weekly timetable.
- Current class status based on the timetable and the server's current local time.
- Admin forms to add faculty, timetable periods and campus locations.
- JSON file persistence.

## Important
This is a student-project prototype. The Admin page has no login or role protection. Do not expose it publicly with real faculty data until authentication and authorization are implemented. The availability feature is timetable-based, not live GPS or attendance tracking.


## BMSCE CSE faculty directory
The sample faculty list has been replaced with faculty information transcribed from the official BMSCE CSE faculty webpage:
https://bmsce.ac.in/home/Computer-Science-and-Engineering-Faculty

The public page lists names, designations, qualifications, official email addresses and some research interests. Individual cabin numbers, floors and a current faculty-wise timetable were not published on that page, so the dataset labels those fields as requiring confirmation. No live availability is claimed until a verified timetable is entered by an authorized admin. The public contact page lists department office extensions; these are not personal cabin numbers.

Please verify the directory against the college website before presenting or publishing it, as staff details can change.

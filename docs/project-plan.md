# Doctor website (NHN simulator): plan and API contract (v0.3, 25 Dec 2026)

Shared reference for the doctor website and the MedTrack app. If the format changes, change it here first. Status (28 Dec 2026): phases 1 to 6 are built; phase 7 (final test and deployment) is in progress.

## Decided
- We have no NHN API details, so a doctor website acts as a dummy NHN server for the presentation.
- Supervisor (25 Dec): we do not need to follow NHN's system strictly. Matching it is good where it fits.
- Two separate git repos: doctor website and patient app. The doctor website comes first; the app is changed later.
- Three fixed doctor accounts: `doc-001`, `doc-002`, `doc-003`, with made-up profiles.
- After login, the doctor has one feature: write a new prescription.
- A patient is identified by phone number or email. Either one alone is enough.
- Prescription ID, patient ID and issuing date are filled in automatically.
- A prescription holds patient name, gender, age, phone/email, medicines (dose pattern such as 0+1+1), advice and a follow-up date for the next visit (added 25 Dec).
- Database: Supabase (25 Dec). The website is used on both phone and PC.
- Stack (confirmed 25 Dec): Next.js with TypeScript, Tailwind CSS, Supabase, hosted on Vercel.
- Not included: complaints, drug history, allergies, tests.
- In the app, the patient enters their phone or email and gets all their prescriptions from every doctor.

## Figma design (25 Dec 2026, first draft)
https://www.figma.com/design/CL0RfJn9RZACtJx98LOjSe
Pages: "Screens" (log in, write prescription, saved prescription, plus error and new-patient states; PC on top, phone below) and "Components".
On a phone (upright), each medicine is a stacked card; only strength/days, morning/noon/night and before/after stay side by side. No sideways scrolling.

Design values: font IBM Plex Sans. Colours: background `#ECF0F5`, surface `#FFFFFF`, ink `#17233A`, muted `#51607A`, line `#CFD7E2`, border `#76849A`, accent `#1F4FA3`, tint `#E5EDFA`, danger `#B3261E`, danger-tint `#FCECEA`, success `#17623F`, success-tint `#E4F3EB`. Inputs and buttons are 48px high with 6px corners. Input text is 16px.

## Build phases
Each phase is built, tested by the owner and pushed before the next one starts.

1. **Setup:** Next.js project, Tailwind with the design values, project files, placeholder home page.
2. **Database:** Supabase tables, security, the three doctors.
3. **Login:** log in, log out, protected pages.
4. **Find patient:** search by phone or email, new patient, mismatch error.
5. **Write and save a prescription:** medicines, advice, follow-up date, saved view.
6. **API:** get prescriptions by phone or email, with a key.
7. **Finish:** phone layout check, full test, deploy to Vercel.

## Proposed details
- Made-up doctors: Dr. Farhana Kabir (Medicine), Dr. Tanvir Hasan (Cardiology), Dr. Nusrat Alam (Orthopaedics).
- Screens: log in; write prescription; read-only view of the saved prescription with "Write another".
- Passwords are stored hashed.
- Phones are stored as `01XXXXXXXXX`, emails in lowercase. If the phone and email belong to two different patients, show an error and do not save.
- Doctor login uses our own `doctors` table and a signed, httpOnly session cookie, because Supabase's built-in login needs an email or phone. The three doctors and their demo passwords are hardcoded in `docs/schema.sql` (changed 28 Dec); the database stores only the password hashes.
- Only the Next.js server talks to Supabase, using the secret key. The browser never gets it. Row Level Security is on for every table, with no public policies.
- IDs look like `P-0001` (patient) and `RX-1001` (prescription). The prescription ID is reserved when the form opens; skipped numbers are fine. The patient ID is created on saving.
- A saved prescription cannot be edited or deleted from the website.
- Use made-up patients only.
- The follow-up date is optional and must be after the issue date.
- Gender is `Male`, `Female` or `Other`. A medicine's strength may be empty. Doses go in half-tablet steps (added 28 Dec).

## Database
| Table | Columns |
|---|---|
| doctors | id (PK), username (unique), password_hash, name, speciality, degrees, workplace (made up, e.g. "Demo General Hospital, Room 204") |
| patients | id (PK), phone (unique, may be empty), email (unique, may be empty), name, gender; at least one of phone/email required |
| prescriptions | id (PK), doctor_id (FK), patient_id (FK), issue_date, patient_age, follow_up_date (may be empty), created_at (sorts prescriptions from the same day) |
| prescription_medicines | id (PK), prescription_id (FK), position (order typed), name, strength (may be empty), morning, noon, night, meal_timing (may be empty), days |
| prescription_advices | id (PK), prescription_id (FK), position (order typed), text |

One doctor has many prescriptions; one patient has many prescriptions; doctors and patients are many-to-many through prescriptions.

## API (proposed)
- `GET /api/prescriptions?phone=01XXXXXXXXX`
- `GET /api/prescriptions?email=patient@example.com`

Both return all of that patient's prescriptions, newest first. The app side fetches; the website does not push. The app side must confirm the phone or email with a one-time code before showing anything. The API needs a key, kept on the MedTrack backend and never inside the Android app.

```json
{
  "patient": {"id": "P-0001", "name": "Test Patient", "gender": "Female", "phone": "01XXXXXXXXX", "email": null},
  "prescriptions": [{
    "id": "RX-1001",
    "issue_date": "2026-12-25",
    "patient_age": 60,
    "follow_up_date": "2027-01-10",
    "doctor": {"id": "doc-001", "name": "Dr. Farhana Kabir", "speciality": "Medicine"},
    "medicines": [{
      "name": "Demo Medicine", "strength": "200 mg",
      "morning": 0, "noon": 1, "night": 1,
      "meal_timing": "after", "days": 7
    }],
    "advice": ["Drink plenty of water"]
  }]
}
```

`meal_timing` is `before`, `after` or null (not stated). `follow_up_date` is a date or null. Missing values are null and never guessed (NFR-06).

## Effects on the app and SRS (later)
- FR-01: add email + one-time code login beside mobile.
- FR-07, FR-18: no complaints, allergies or other history is available, so patient history means earlier prescriptions only.
- FR-12: advice is plain text with no target amount.
- FR-07: show the follow-up date with the prescription. A reminder for it would be a new requirement.

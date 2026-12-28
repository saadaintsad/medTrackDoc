# MedTrack prescription API

For the person building the MedTrack app. The doctor website has one API address. It gives all
prescriptions of one patient, from every doctor. It only reads and never changes anything.

## Two rules first
1. **The key belongs on the MedTrack backend, never inside the Android app.** Anyone can open an app
   file and read a key in it. With the key, a person can read every patient's prescriptions.
2. **Confirm the phone or email with a one-time code before calling this API.** The API trusts the
   backend: it does not know who is asking. Without the code, anyone could type another person's
   phone number and read their prescriptions.

The right order:

1. The patient types a phone or email in the app.
2. The MedTrack backend sends a one-time code to it, and the patient types the code in the app.
3. The backend checks the code. Only if it is right, the backend calls this API with the key.
4. The backend sends the prescriptions to the app.

## Request
```
GET http://localhost:3000/api/prescriptions?phone=01000000000
GET http://localhost:3000/api/prescriptions?email=patient@example.com
Authorization: Bearer <key>
```

- `http://localhost:3000` works only on the PC that runs the doctor website. The real address will be
  added here after the website is hosted (Phase 7).
- The key is the value of `PRESCRIPTION_API_KEY` on the doctor website's server. Ask the website's
  owner for it, and do not put it in git.
- Send exactly one phone or one email.
- A phone may also have `+88`, `88`, spaces or dashes. Capital letters in an email do not matter.
- URL-encode the value, because signs like `+` have another meaning in an address. The PowerShell
  example shows how.
- Wait at least 25 seconds for an answer before giving up. It is normally much faster.

## Answer: patient found (200)
```json
{
  "patient": {
    "id": "P-0001",
    "name": "Test Patient",
    "gender": "Female",
    "phone": "01000000000",
    "email": null
  },
  "prescriptions": [
    {
      "id": "RX-1001",
      "issue_date": "2026-12-25",
      "patient_age": 60,
      "follow_up_date": "2027-01-10",
      "doctor": { "id": "doc-001", "name": "Dr. Farhana Kabir", "speciality": "Medicine" },
      "medicines": [
        {
          "name": "Demo Medicine",
          "strength": "200 mg",
          "morning": 0,
          "noon": 1,
          "night": 0.5,
          "meal_timing": "after",
          "days": 7
        }
      ],
      "advice": ["Drink plenty of water"]
    }
  ]
}
```

- Prescriptions are sorted newest first. Medicines and advice are in the order the doctor typed them.
- Dates are `YYYY-MM-DD`.
- `gender` is `Male`, `Female` or `Other`.
- `morning`, `noon` and `night` are numbers and can be halves, like `0.5`.
- `meal_timing` is `before`, `after` or `null` (the doctor did not say).
- `phone`, `email`, `strength`, `meal_timing` and `follow_up_date` can be `null`. Show `null` as "not
  given" and never guess a value.
- `advice` can be an empty list.

## Answer: unknown patient (200)
This is not an error. No doctor has written a prescription for this phone or email yet.

```json
{ "patient": null, "prescriptions": [] }
```

## Errors
Every error in this table looks like this. Use `code` in your program. `message` is for people and
may change.

```json
{
  "error": {
    "code": "invalid_phone",
    "message": "Give a phone number like 01XXXXXXXXX (11 digits)."
  }
}
```

| Status | `code` | Meaning | What to do |
|---|---|---|---|
| 400 | `phone_or_email_required` | Both, neither, or more than one was sent | Send exactly one |
| 400 | `invalid_phone` | Not a phone number like 01XXXXXXXXX | Ask the patient to correct it |
| 400 | `invalid_email` | Not an email like name@example.com | Ask the patient to correct it |
| 401 | `invalid_key` | The key is missing or wrong | Check the header and the key on the backend |
| 500 | `api_key_not_set` | The doctor website has no key set | Tell the website's owner |
| 503 | `database_unavailable` | The database can't be reached | Try again later |

The key is checked first, so with a wrong key you always get 401, even if the phone is wrong too.

Only `GET` is for reading prescriptions. `POST`, `PUT`, `PATCH` and `DELETE` get status 405 with an
empty body.

## Good to know
- Answers must not be cached. The API sends `Cache-Control: private, no-store`.
- Other websites can't call this API from a browser. Call it from the backend.
- The phone or email is part of the address, so it can appear in server logs. Use made-up patients only.
- There is no limit on the number of requests yet.
- One answer has at most 1000 prescriptions (the usual Supabase limit): the newest ones.

## Try it in PowerShell
Start the doctor website with `npm run dev`. Put the real key in place of `PUT-THE-KEY-HERE`, only in
your own window. Do not save it in a file that goes to git.

```powershell
$key = "PUT-THE-KEY-HERE"
$phone = [uri]::EscapeDataString("01000000000")

try {
  Invoke-RestMethod "http://localhost:3000/api/prescriptions?phone=$phone" `
    -Headers @{ Authorization = "Bearer $key" } | ConvertTo-Json -Depth 10
} catch {
  $_.Exception.Message        # for example: (401) Unauthorized
  if ($_.ErrorDetails) {
    $_.ErrorDetails.Message   # our JSON error (PowerShell 7)
  } elseif ($_.Exception.Response) {
    # our JSON error (Windows PowerShell 5.1)
    $stream = $_.Exception.Response.GetResponseStream()
    $stream.Position = 0
    (New-Object System.IO.StreamReader($stream)).ReadToEnd()
  }
}
```

For an email, change two parts: `$email = [uri]::EscapeDataString("patient@example.com")` and
`?email=$email`.

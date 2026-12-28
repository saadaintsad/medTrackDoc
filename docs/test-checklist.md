# Test checklist

Do it once on a PC and once on a real phone, on the Vercel address. (On your PC you can also use
http://localhost:3000.) Use made-up patients only, for example phone `01000000001` and email
`test1@example.com`.

## On the PC and on the phone
| # | Do this | You should see | PC | Phone |
|---|---|---|---|---|
| 1 | Open the website | Log in page. Blue M icon on the browser tab | ☐ | ☐ |
| 2 | Log in with a wrong password | "Username or password is wrong. Try again." | ☐ | ☐ |
| 3 | Log in as `doc-001` / `d0001` | "Write a prescription", the doctor's details, a new ID and today's date | ☐ | ☐ |
| 4 | Type `123` as the phone and press Find patient | A red message under the phone box | ☐ | ☐ |
| 5 | Search a phone number nobody has | "New patient." Boxes for name, gender and age | ☐ | ☐ |
| 6 | Press Save prescription with empty boxes | "Not saved. Correct the boxes marked in red." | ☐ | ☐ |
| 7 | Fill in everything: 2 medicines, one with `0.5`, 2 advice lines and a follow-up date | Every box can be used, and nothing is cut off | ☐ | ☐ |
| 8 | Remove the second advice line | Only that line is gone | ☐ | ☐ |
| 9 | Press Log out before saving | A question first. Press Cancel: everything is still there | ☐ | ☐ |
| 10 | Press Save prescription | "Prescription saved" with exactly what you typed | ☐ | ☐ |
| 11 | Press Write another | An empty form with a new ID | ☐ | ☐ |
| 12 | Search the same phone number | "Patient found." Name and gender can't be changed, the age is filled in | ☐ | ☐ |
| 13 | Add a medicine and save again | "Prescription saved" with the same patient ID | ☐ | ☐ |
| 14 | Log out, then press Back | No prescription is shown, only the log in page | ☐ | ☐ |

For the second round, use another phone number, so step 5 works again.

## Only on the phone
| Do this | You should see | OK |
|---|---|---|
| Scroll through every page | It never moves sideways | ☐ |
| Tap a box | The page does not zoom in, and the keyboard does not hide the box | ☐ |
| Tap the phone, age, days and dose boxes | A number keyboard. The dose box also has a dot for `0.5` | ☐ |
| Tap the follow-up date | The phone's own date picker | ☐ |
| Turn the phone sideways | Everything still fits | ☐ |

## Different patients and doctors (PC)
| Do this | You should see | OK |
|---|---|---|
| Save a second patient with only an email. Then search the first patient's phone together with this email | "This phone number and email belong to two different patients." | ☐ |
| Copy the address of a saved prescription. Log in as `doc-002` / `d0002` and open it | "Prescription not found" | ☐ |
| As `doc-002`, write a prescription for the first patient | It is saved with the same patient ID | ☐ |

## The API (PC)
Use the PowerShell example in [api.md](api.md) with your key and the right address.

| Do this | You should see | OK |
|---|---|---|
| Ask for the first patient's phone | All prescriptions from both doctors, newest first | ☐ |
| Change one letter of the key | 401 and `invalid_key` | ☐ |
| Ask for a phone number nobody has | An empty patient and an empty list, no error | ☐ |

## Clear all test data before the presentation

> ### ⚠ Warning: this deletes everything and can't be undone
> - It deletes **ALL patients, ALL prescriptions, ALL medicines and ALL advice**, not only the test ones.
> - Your PC and the Vercel site use the **same database**, so both become empty.
> - The next patient will be `P-0001` and the next prescription `RX-1001`.
> - The three doctors and their logins stay.
> - If the MedTrack app has already saved some of these prescriptions, their IDs will be used again.

1. **Close every open prescription form**, on every PC and phone. An old open form still holds an old
   number, which could be the same as a new one.
2. Finish all tests first, also `npm run check:db`. It uses up numbers.
3. In Supabase, open the SQL Editor of the right project, paste this and press Run. Supabase may warn that
   the query is destructive. That is right.

```sql
begin;

truncate table
  public.prescription_medicines,
  public.prescription_advices,
  public.prescriptions,
  public.patients
restart identity;

alter sequence public.patient_number_seq restart with 1;
alter sequence public.prescription_number_seq restart with 1001;

commit;

-- Expect 1 row: patients = 0, prescriptions = 0, doctors = 3.
select
  (select count(*) from public.patients) as patients,
  (select count(*) from public.prescriptions) as prescriptions,
  (select count(*) from public.doctors) as doctors;
```

4. The result must be: patients 0, prescriptions 0, doctors 3.
5. Opening or reloading the form uses up a number. If you want to show `RX-1001`, open the form for the
   first time in the presentation.

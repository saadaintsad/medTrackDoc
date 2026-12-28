// Proves that the database works and is locked. Run it with: npm run check:db
// It never prints keys, and it deletes the test data it makes.
import { createClient } from "@supabase/supabase-js";
import { getSupabase } from "../lib/supabase.ts";

// PostgreSQL error codes
const RULE_BROKEN = "23514";
const DUPLICATE = "23505";
const PERMISSION_DENIED = "42501";

const TEST_NAME = "Database Check Patient";
const doctors = [
  { username: "doc-001", password: "d0001", name: "Dr. Farhana Kabir" },
  { username: "doc-002", password: "d0002", name: "Dr. Tanvir Hasan" },
  { username: "doc-003", password: "d0003", name: "Dr. Nusrat Alam" },
];

let failures = 0;
const patientIds = []; // every test patient, so clean-up can find them

function report(label, passed, detail) {
  if (!passed) failures += 1;
  console.log(`${passed ? "PASS" : "FAIL"}  ${label}${passed || !detail ? "" : ` (${detail})`}`);
}

// Stops the script if a step that the next checks depend on goes wrong.
function mustWork({ data, error }, step) {
  if (error) throw new Error(`${step}: ${error.code ?? ""} ${error.message}`);
  return data;
}

// Passes only if the database refused the data because of the expected rule.
function reportRefused(label, error, code, rule) {
  const passed = error?.code === code && error.message.includes(rule);
  report(`Refused: ${label}`, passed, error ? `${error.code} ${error.message}` : "it was saved");
}

function checkMissingSetting() {
  const savedUrl = process.env.SUPABASE_URL;
  delete process.env.SUPABASE_URL;
  let message = "";
  try {
    getSupabase();
  } catch (error) {
    message = error.message;
  }
  if (savedUrl !== undefined) process.env.SUPABASE_URL = savedUrl;
  report("A missing setting gives a clear message", message.includes("Missing setting SUPABASE_URL"));
}

async function checkDoctors(db) {
  const rows = mustWork(
    await db.from("doctors").select("username, name, password_hash").order("username"),
    "Read doctors",
  );
  report("Connection works", true);
  report(
    "The 3 doctors exist",
    rows.length === 3 &&
      doctors.every((doctor, i) => rows[i].username === doctor.username && rows[i].name === doctor.name),
  );
  report("Only password hashes are stored", rows.every((row) => /^\$2.{58}$/.test(row.password_hash)));
}

async function checkLogin(db) {
  const login = async (username, password) =>
    mustWork(
      await db.rpc("check_doctor_login", { p_username: username, p_password: password }),
      "Check login",
    );

  for (const { username, password, name } of doctors) {
    const rows = await login(username, password);
    report(`Right password for ${username}`, rows.length === 1 && rows[0].name === name);
    report(`No hash is returned for ${username}`, rows.length === 1 && !("password_hash" in rows[0]));
  }
  report("Wrong password is refused", (await login("doc-001", "wrong")).length === 0);
  report("Another doctor's password is refused", (await login("doc-001", "d0002")).length === 0);
  report("Unknown username is refused", (await login("doc-999", "d0001")).length === 0);
}

// Tries to add a patient and remembers the ID for clean-up.
async function addPatient(db, values) {
  const result = await db
    .from("patients")
    .insert({ name: TEST_NAME, gender: "Other", ...values })
    .select()
    .single();
  if (result.data) patientIds.push(result.data.id);
  return result;
}

async function checkPatients(db, phone, email) {
  const byPhone = mustWork(await addPatient(db, { phone }), "Add patient with phone only");
  report("Patient with only a phone is saved, ID like P-0001", /^P-\d{4,}$/.test(byPhone.id));
  const byEmail = mustWork(await addPatient(db, { email }), "Add patient with email only");
  report("Patient with only an email is saved", byEmail.phone === null);

  const refused = async (label, values, code, rule) =>
    reportRefused(label, (await addPatient(db, values)).error, code, rule);

  await refused("no phone or email", {}, RULE_BROKEN, "patients_phone_or_email");
  await refused("duplicate phone", { phone }, DUPLICATE, "patients_phone_key");
  await refused("duplicate email", { email }, DUPLICATE, "patients_email_key");
  await refused("phone with 10 digits", { phone: "0100000000" }, RULE_BROKEN, "patients_phone_format");
  await refused("email with capitals", { email: `X${email}` }, RULE_BROKEN, "patients_email_format");
  return byPhone.id;
}

async function checkPrescriptions(db, patientId) {
  const firstId = mustWork(await db.rpc("reserve_prescription_id"), "Reserve an ID");
  const secondId = mustWork(await db.rpc("reserve_prescription_id"), "Reserve an ID");
  report(
    "Reserved IDs look like RX-1001 and are never the same",
    /^RX-\d{4,}$/.test(firstId) && /^RX-\d{4,}$/.test(secondId) && firstId !== secondId,
  );

  const prescription = { doctor_id: "doc-001", patient_id: patientId, patient_age: 40 };
  const saved = mustWork(
    await db.from("prescriptions").insert({ id: firstId, ...prescription }).select().single(),
    "Add prescription",
  );
  // en-CA writes dates as YYYY-MM-DD, the same as the database.
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());
  report("Issue date is today in Dhaka", saved.issue_date === today, saved.issue_date);
  report("Follow-up date can be empty", saved.follow_up_date === null);

  for (const [label, followUp] of [
    ["follow-up on the issue date", "2026-01-10"],
    ["follow-up before the issue date", "2026-01-09"],
  ]) {
    const { error } = await db
      .from("prescriptions")
      .insert({ id: secondId, ...prescription, issue_date: "2026-01-10", follow_up_date: followUp });
    reportRefused(label, error, RULE_BROKEN, "prescriptions_follow_up_after_issue");
  }
  return firstId;
}

async function checkMedicinesAndAdvice(db, prescriptionId) {
  const medicine = {
    prescription_id: prescriptionId, position: 1, name: "Demo Medicine A",
    morning: 0.5, noon: 0, night: 1, days: 7,
  };
  // Saved in the wrong order on purpose. "position" must put them right.
  mustWork(
    await db.from("prescription_medicines")
      .insert([{ ...medicine, position: 2, name: "Demo Medicine B", meal_timing: "after" }, medicine]),
    "Add medicines",
  );
  mustWork(
    await db.from("prescription_advices").insert([
      { prescription_id: prescriptionId, position: 2, text: "Second" },
      { prescription_id: prescriptionId, position: 1, text: "First" },
    ]),
    "Add advice",
  );

  const medicines = mustWork(
    await db.from("prescription_medicines").select()
      .eq("prescription_id", prescriptionId).order("position"),
    "Read medicines",
  );
  const advices = mustWork(
    await db.from("prescription_advices").select()
      .eq("prescription_id", prescriptionId).order("position"),
    "Read advice",
  );
  report("Half tablet is saved as 0.5", medicines[0].morning === 0.5);
  report("Meal timing and strength can be empty",
    medicines[0].meal_timing === null && medicines[0].strength === null);
  report("Medicines keep their order",
    medicines.map((row) => row.name).join() === "Demo Medicine A,Demo Medicine B");
  report("Advice keeps its order", advices.map((row) => row.text).join() === "First,Second");

  for (const [label, wrongValues, rule] of [
    ["negative dose", { morning: -1 }, "medicines_dose_not_negative"],
    ["all doses 0", { morning: 0, night: 0 }, "medicines_dose_above_zero"],
    ["quarter tablet", { morning: 0.25 }, "medicines_dose_half_steps"],
    ["0 days", { days: 0 }, "medicines_days_valid"],
    ["unknown meal timing", { meal_timing: "during" }, "medicines_meal_timing_valid"],
  ]) {
    const { error } = await db
      .from("prescription_medicines")
      .insert({ ...medicine, position: 3, ...wrongValues });
    reportRefused(label, error, RULE_BROKEN, rule);
  }
}

// Phase 5: save_prescription saves everything, or nothing.
async function checkSaving(db, phone) {
  const id = mustWork(await db.rpc("reserve_prescription_id"), "Reserve an ID");
  const medicine = {
    name: "Demo Medicine A", strength: null, morning: 0.5, noon: 0, night: 1,
    meal_timing: "after", days: 7,
  };
  const prescription = {
    p_id: id, p_doctor_id: "doc-001",
    p_issue_date: new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date()),
    p_patient_id: null, p_phone: phone, p_email: null, p_name: TEST_NAME, p_gender: "Other",
    p_patient_age: 40, p_follow_up_date: null,
    p_medicines: [medicine, { ...medicine, name: "Demo Medicine B" }], p_advices: ["First", "Second"],
  };
  const findPatients = async () =>
    mustWork(await db.from("patients").select("id").eq("phone", phone), "Read patients");

  // The second medicine is wrong, after the patient and the first medicine were added.
  const { error } = await db.rpc("save_prescription", {
    ...prescription, p_medicines: [medicine, { ...medicine, days: 0 }],
  });
  reportRefused("whole prescription with one wrong medicine", error, RULE_BROKEN, "medicines_days_valid");
  report("After that failure no patient is left", (await findPatients()).length === 0);

  // Two calls at the same moment, like pressing Save twice.
  const answers = await Promise.all([
    db.rpc("save_prescription", prescription),
    db.rpc("save_prescription", prescription),
  ]);
  const patients = await findPatients();
  patientIds.push(...patients.map((patient) => patient.id));
  report("Saving twice: one is saved, one is already saved",
    answers.map((answer) => answer.data).sort().join() === "already-saved,saved",
    answers.map((answer) => answer.error?.message ?? answer.data).join());
  report("Saving twice makes one patient", patients.length === 1);
  const medicines = mustWork(
    await db.from("prescription_medicines").select("name").eq("prescription_id", id).order("position"),
    "Read medicines",
  );
  report("Saved medicines keep their order",
    medicines.map((row) => row.name).join() === "Demo Medicine A,Demo Medicine B");
}

async function checkPublicIsLockedOut() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!key) {
    report("Public is locked out", false, "not tested: add SUPABASE_PUBLISHABLE_KEY to .env.local");
    return;
  }
  const visitor = createClient(url, key, { auth: { persistSession: false } });
  // Only "permission denied" counts. A wrong key or no internet gives another error.
  const reportDenied = (label, error) =>
    report(label, error?.code === PERMISSION_DENIED,
      error ? `${error.code ?? ""} ${error.message}` : "it was allowed");

  for (const table of [
    "doctors", "patients", "prescriptions", "prescription_medicines", "prescription_advices",
  ]) {
    reportDenied(`Public cannot read ${table}`, (await visitor.from(table).select().limit(1)).error);
    // An empty row can never be saved, so this test leaves nothing behind.
    reportDenied(`Public cannot add to ${table}`, (await visitor.from(table).insert({})).error);
  }
  for (const [name, values] of [
    ["next_patient_id", {}],
    ["reserve_prescription_id", {}],
    ["check_doctor_login", { p_username: "doc-001", p_password: "d0001" }],
    ["save_prescription", {
      p_id: "RX-0000", p_doctor_id: "none", p_issue_date: "2026-01-01", p_patient_id: null,
      p_phone: null, p_email: null, p_name: "", p_gender: "", p_patient_age: 0,
      p_follow_up_date: null, p_medicines: [], p_advices: [],
    }],
  ]) {
    reportDenied(`Public cannot call ${name}`, (await visitor.rpc(name, values)).error);
  }
}

async function cleanUp(db) {
  if (patientIds.length === 0) return;
  // Deleting a prescription also deletes its medicines and advice.
  mustWork(await db.from("prescriptions").delete().in("patient_id", patientIds), "Delete prescriptions");
  mustWork(await db.from("patients").delete().in("id", patientIds), "Delete patients");
  const left = mustWork(await db.from("patients").select("id").in("id", patientIds), "Look for leftovers");
  report("Test data is deleted", left.length === 0);
}

async function main() {
  checkMissingSetting();
  const db = getSupabase();
  // 010 and 011 are not mobile prefixes in use, so this should never be somebody's number.
  const randomDigits = String(Math.floor(Math.random() * 1e8)).padStart(8, "0");
  try {
    await checkDoctors(db);
    await checkLogin(db);
    const patientId = await checkPatients(
      db, `010${randomDigits}`, `check-${randomDigits}@example.com`,
    );
    const prescriptionId = await checkPrescriptions(db, patientId);
    await checkMedicinesAndAdvice(db, prescriptionId);
    await checkSaving(db, `011${randomDigits}`);
    await checkPublicIsLockedOut();
  } finally {
    await cleanUp(db);
  }
}

try {
  await main();
} catch (error) {
  report("The check stopped early", false, error.message);
}
console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) failed.`);
process.exitCode = failures === 0 ? 0 : 1;

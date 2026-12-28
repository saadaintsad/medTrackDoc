// Cleans what was typed, so it matches how the database stores it.
// Both functions return null when the value is not valid.

// "+880 1712-345678", "8801712345678" and "01712 345678" all become "01712345678".
export function cleanPhone(typed: string) {
  const withoutSpacesAndDashes = typed.replace(/[\s-]/g, "");
  // An optional +88 or 88, then 01 and 9 more digits. The brackets keep only the 01 part.
  const match = withoutSpacesAndDashes.match(/^(?:\+?88)?(01[0-9]{9})$/);
  return match ? match[1] : null;
}

export function cleanEmail(typed: string) {
  const email = typed.trim().toLowerCase();
  // Something, then @, then something with a dot in it. No spaces and only one @.
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

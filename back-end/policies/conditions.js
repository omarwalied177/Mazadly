// The condition of an item, in the only grades this marketplace accepts.
//
// A free-text condition is what lets a seller write "excellent" about a camera
// with fungus. These five are what a buyer can compare across listings, and the
// server refuses anything else rather than trusting the form.
const CONDITION_GRADES = ['New', 'Like New', 'Used', 'Refurbished', 'For Parts'];

// Existing listings carry "Like new" and "Used" from the sample data, so the
// match is case- and space-insensitive and the stored value is the canonical
// label.
const normalizeCondition = (value) => {
  if (typeof value !== 'string') return null;
  const key = value.trim().toLowerCase().replace(/[\s_-]+/g, '');
  const found = CONDITION_GRADES.find((grade) => grade.toLowerCase().replace(/[\s_-]+/g, '') === key);
  return found || null;
};

module.exports = { CONDITION_GRADES, normalizeCondition };

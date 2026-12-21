// "Hoodie Noir Édition" -> "hoodie-noir-edition"
const slugify = (text) =>
  String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item';

// Garantit un slug unique dans une collection (ajoute -2, -3...).
const uniqueSlug = async (Model, text, ignoreId) => {
  const base = slugify(text);
  let slug = base, n = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await Model.exists({ slug, ...(ignoreId ? { _id: { $ne: ignoreId } } : {}) })) slug = `${base}-${++n}`;
  return slug;
};

module.exports = { slugify, uniqueSlug };

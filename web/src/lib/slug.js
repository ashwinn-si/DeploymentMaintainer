// App name rules of the agent: lowercase letters, digits and hyphens, at most 40.
export function slugify(input) {
  return (input || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
}
